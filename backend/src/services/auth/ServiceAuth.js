// Service de gestion des comptes utilisateurs (inscription, connexion, JWT, profil, déconnexion).

import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { CODES_API as CODES, ErreurApi as ErreurJeu, refuserApi as refuser } from '../erreurs/erreursAuthBd.js';

const COUT_BCRYPT = 10;
const REGEX_COURRIEL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validerPseudoCompte(pseudo) {
  if (typeof pseudo !== 'string') refuser(CODES.DONNEES_INVALIDES, 'Pseudo invalide.');
  const nettoye = pseudo.trim();
  if (nettoye.length < 2 || nettoye.length > 20) {
    refuser(CODES.DONNEES_INVALIDES, 'Le pseudo doit contenir entre 2 et 20 caractères.');
  }
  return nettoye;
}

export function validerCourriel(courriel) {
  if (typeof courriel !== 'string') refuser(CODES.DONNEES_INVALIDES, 'Courriel invalide.');
  const normalise = courriel.trim().toLowerCase();
  if (normalise.length === 0 || normalise.length > 255 || !REGEX_COURRIEL.test(normalise)) {
    refuser(CODES.DONNEES_INVALIDES, 'Adresse courriel invalide.');
  }
  return normalise;
}

export function validerMotDePasse(motDePasse) {
  if (typeof motDePasse !== 'string' || motDePasse.length < 8 || motDePasse.length > 128) {
    refuser(CODES.DONNEES_INVALIDES, 'Le mot de passe doit contenir entre 8 et 128 caractères.');
  }
  return motDePasse;
}

function construireReponseUtilisateur({ id, username, email }, jeton) {
  const utilisateur = {
    id: Number(id),
    pseudo: username,
    courriel: email,
    type: 'compte',
  };
  return {
    jeton,
    id: utilisateur.id,
    pseudo: utilisateur.pseudo,
    utilisateur,
  };
}

function genererJeton(utilisateur, { jwtSecret, jwtExpiresIn }) {
  const jti = randomUUID();
  return jwt.sign(
    {
      sub: String(utilisateur.id),
      pseudo: utilisateur.username,
      courriel: utilisateur.email,
      type: 'compte',
      jti,
    },
    jwtSecret,
    { expiresIn: jwtExpiresIn ?? '7d' }
  );
}

/**
 * Implémentation MySQL de l'authentification des comptes utilisateurs.
 */
export class ServiceAuth {
  #pool;
  #jwtSecret;
  #jwtExpiresIn;

  constructor(pool, { jwtSecret, jwtExpiresIn = '7d' }) {
    this.#pool = pool;
    this.#jwtSecret = jwtSecret;
    this.#jwtExpiresIn = jwtExpiresIn;
  }

  async inscrire({ pseudo, courriel, motDePasse }) {
    const username = validerPseudoCompte(pseudo);
    const email = validerCourriel(courriel);
    const secret = validerMotDePasse(motDePasse);

    const [existants] = await this.#pool.query(
      'SELECT id, username, email FROM users WHERE LOWER(username) = LOWER(?) OR email = ? LIMIT 1',
      [username, email]
    );
    if (existants.length > 0) {
      const conflit = existants[0];
      if (conflit.email === email) {
        refuser(CODES.CONFLIT, 'Ce courriel est déjà utilisé par un compte.');
      }
      refuser(CODES.CONFLIT, 'Ce pseudo est déjà utilisé par un compte.');
    }

    const passwordHash = await bcrypt.hash(secret, COUT_BCRYPT);

    try {
      const [resultat] = await this.#pool.query(
        'INSERT INTO users (username, email, password_hash, last_login_at) VALUES (?, ?, ?, NOW())',
        [username, email, passwordHash]
      );
      const utilisateur = { id: Number(resultat.insertId), username, email };
      const jeton = genererJeton(utilisateur, { jwtSecret: this.#jwtSecret, jwtExpiresIn: this.#jwtExpiresIn });
      return construireReponseUtilisateur(utilisateur, jeton);
    } catch (erreur) {
      if (erreur?.code === 'ER_DUP_ENTRY') {
        refuser(CODES.CONFLIT, 'Un compte utilise déjà ce pseudo ou ce courriel.');
      }
      throw erreur;
    }
  }

  async connecter({ courriel, motDePasse }) {
    const email = validerCourriel(courriel);
    if (typeof motDePasse !== 'string' || motDePasse.length === 0) {
      refuser(CODES.DONNEES_INVALIDES, 'Mot de passe manquant.');
    }

    const [lignes] = await this.#pool.query(
      'SELECT id, username, email, password_hash FROM users WHERE email = ? LIMIT 1',
      [email]
    );
    if (lignes.length === 0) {
      refuser(CODES.IDENTIFIANTS_INVALIDES, 'Courriel ou mot de passe incorrect.');
    }

    const compte = lignes[0];
    const valide = await bcrypt.compare(motDePasse, compte.password_hash);
    if (!valide) {
      refuser(CODES.IDENTIFIANTS_INVALIDES, 'Courriel ou mot de passe incorrect.');
    }

    await this.#pool.query('UPDATE users SET last_login_at = NOW() WHERE id = ?', [compte.id]);
    const jeton = genererJeton(compte, { jwtSecret: this.#jwtSecret, jwtExpiresIn: this.#jwtExpiresIn });
    return construireReponseUtilisateur(compte, jeton);
  }

  async verifierJeton(jeton) {
    if (typeof jeton !== 'string' || jeton.trim().length === 0) {
      refuser(CODES.NON_AUTHENTIFIE, 'Jeton d’authentification manquant.');
    }

    let payload;
    try {
      payload = jwt.verify(jeton.trim(), this.#jwtSecret);
    } catch {
      refuser(CODES.NON_AUTHENTIFIE, 'Jeton invalide ou expiré.');
    }

    const jti = payload?.jti;
    if (jti) {
      const [revoques] = await this.#pool.query('SELECT jti FROM revoked_tokens WHERE jti = ? LIMIT 1', [jti]);
      if (revoques.length > 0) {
        refuser(CODES.NON_AUTHENTIFIE, 'Cette session a été déconnectée.');
      }
    }

    const userId = Number(payload.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      refuser(CODES.NON_AUTHENTIFIE, 'Jeton utilisateur invalide.');
    }

    return {
      type: 'account',
      apiType: 'compte',
      userId,
      pseudo: payload.pseudo,
      courriel: payload.courriel,
      jti: jti ?? null,
      exp: payload.exp ?? null,
    };
  }

  async obtenirProfil(userId) {
    const [lignes] = await this.#pool.query(
      'SELECT id, username, email, created_at, last_login_at FROM users WHERE id = ? LIMIT 1',
      [userId]
    );
    if (lignes.length === 0) {
      refuser(CODES.NON_AUTHENTIFIE, 'Compte introuvable.');
    }
    const compte = lignes[0];
    return {
      id: Number(compte.id),
      pseudo: compte.username,
      courriel: compte.email,
      type: 'compte',
      creeLe: compte.created_at instanceof Date ? compte.created_at.toISOString() : new Date(compte.created_at).toISOString(),
      derniereConnexionLe: compte.last_login_at
        ? new Date(compte.last_login_at).toISOString()
        : null,
    };
  }

  async deconnecter(jeton) {
    if (!jeton) return { ok: true };
    let payload;
    try {
      payload = jwt.verify(jeton.trim(), this.#jwtSecret);
    } catch (erreur) {
      if (erreur instanceof ErreurJeu) throw erreur;
      return { ok: true };
    }

    if (payload?.jti) {
      const expiration = payload.exp ? new Date(payload.exp * 1000) : new Date(Date.now() + 7 * 86400 * 1000);
      const userId = Number.isInteger(Number(payload.sub)) ? Number(payload.sub) : null;
      await this.#pool.query(
        `INSERT INTO revoked_tokens (jti, user_id, expires_at)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE revoked_at = CURRENT_TIMESTAMP`,
        [payload.jti, userId, expiration]
      );
      await this.#pool.query('DELETE FROM revoked_tokens WHERE expires_at < NOW()');
    }
    return { ok: true };
  }
}

/**
 * Variante en mémoire pour les tests sans MySQL.
 */
export class ServiceAuthMemoire {
  #comptes = [];
  #revoques = new Set();
  #jwtSecret;
  #jwtExpiresIn;

  constructor({ jwtSecret = 'test_secret_memoire', jwtExpiresIn = '7d' } = {}) {
    this.#jwtSecret = jwtSecret;
    this.#jwtExpiresIn = jwtExpiresIn;
  }

  async inscrire({ pseudo, courriel, motDePasse }) {
    const username = validerPseudoCompte(pseudo);
    const email = validerCourriel(courriel);
    const secret = validerMotDePasse(motDePasse);

    if (this.#comptes.some((c) => c.email === email)) {
      refuser(CODES.CONFLIT, 'Ce courriel est déjà utilisé par un compte.');
    }
    if (this.#comptes.some((c) => c.username.toLowerCase() === username.toLowerCase())) {
      refuser(CODES.CONFLIT, 'Ce pseudo est déjà utilisé par un compte.');
    }

    const passwordHash = await bcrypt.hash(secret, 4);
    const compte = {
      id: this.#comptes.length + 1,
      username,
      email,
      passwordHash,
      createdAt: new Date(),
      lastLoginAt: new Date(),
    };
    this.#comptes.push(compte);
    const jeton = genererJeton(compte, { jwtSecret: this.#jwtSecret, jwtExpiresIn: this.#jwtExpiresIn });
    return construireReponseUtilisateur(compte, jeton);
  }

  async connecter({ courriel, motDePasse }) {
    const email = validerCourriel(courriel);
    if (typeof motDePasse !== 'string' || motDePasse.length === 0) {
      refuser(CODES.DONNEES_INVALIDES, 'Mot de passe manquant.');
    }
    const compte = this.#comptes.find((c) => c.email === email);
    if (!compte || !(await bcrypt.compare(motDePasse, compte.passwordHash))) {
      refuser(CODES.IDENTIFIANTS_INVALIDES, 'Courriel ou mot de passe incorrect.');
    }
    compte.lastLoginAt = new Date();
    const jeton = genererJeton(compte, { jwtSecret: this.#jwtSecret, jwtExpiresIn: this.#jwtExpiresIn });
    return construireReponseUtilisateur(compte, jeton);
  }

  async verifierJeton(jeton) {
    if (typeof jeton !== 'string' || !jeton.trim()) {
      refuser(CODES.NON_AUTHENTIFIE, 'Jeton d’authentification manquant.');
    }
    let payload;
    try {
      payload = jwt.verify(jeton.trim(), this.#jwtSecret);
    } catch {
      refuser(CODES.NON_AUTHENTIFIE, 'Jeton invalide ou expiré.');
    }
    if (payload.jti && this.#revoques.has(payload.jti)) {
      refuser(CODES.NON_AUTHENTIFIE, 'Cette session a été déconnectée.');
    }
    return {
      type: 'account',
      apiType: 'compte',
      userId: Number(payload.sub),
      pseudo: payload.pseudo,
      courriel: payload.courriel,
      jti: payload.jti ?? null,
      exp: payload.exp ?? null,
    };
  }

  async obtenirProfil(userId) {
    const compte = this.#comptes.find((c) => c.id === Number(userId));
    if (!compte) refuser(CODES.NON_AUTHENTIFIE, 'Compte introuvable.');
    return {
      id: compte.id,
      pseudo: compte.username,
      courriel: compte.email,
      type: 'compte',
      creeLe: compte.createdAt.toISOString(),
      derniereConnexionLe: compte.lastLoginAt.toISOString(),
    };
  }

  async deconnecter(jeton) {
    if (!jeton) return { ok: true };
    try {
      const payload = jwt.verify(jeton.trim(), this.#jwtSecret);
      if (payload?.jti) this.#revoques.add(payload.jti);
    } catch {
      // ignore jeton expiré
    }
    return { ok: true };
  }
}
