// Comptes en mémoire et service de comptes avec des réponses simulées.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import {
  ServiceAuth,
  ServiceAuthMemoire,
  validerCourriel,
  validerMotDePasse,
  validerPseudoCompte,
} from '../src/services/auth/ServiceAuth.js';
import { decouperInstructionsSql } from '../src/database/executerMigrations.js';

const options = { jwtSecret: 'secret_des_tests_unitaires' };
const compte = { pseudo: 'Clara', courriel: 'clara@example.com', motDePasse: 'MotDePasse99' };
const invalide = { code: 'DONNEES_INVALIDES', statutHttp: 400 };
const conflit = { code: 'CONFLIT', statutHttp: 409 };
const refus = { code: 'IDENTIFIANTS_INVALIDES', statutHttp: 401 };
const nonAuthentifie = { code: 'NON_AUTHENTIFIE', statutHttp: 401 };

async function compteEnMemoire() {
  const auth = new ServiceAuthMemoire(options);
  const inscription = await auth.inscrire(compte);
  return { auth, inscription };
}

// Chaque appel reçoit la prochaine réponse prévue, sans ouvrir de connexion.
function simulerComptes(t, ...reponses) {
  const query = t.mock.fn(async () => {
    assert.ok(reponses.length, 'Requête imprévue');
    const reponse = reponses.shift();
    if (reponse instanceof Error) throw reponse;
    return [reponse];
  });
  return { auth: new ServiceAuth({ query }, options), query };
}

function jetonDeTest(duree = '1h') {
  return jwt.sign({ sub: '17', pseudo: 'Clara', courriel: compte.courriel, jti: 'session-17' },
    options.jwtSecret, { expiresIn: duree });
}

test('pseudo : espaces retirés et longueurs de 2 à 20 caractères', () => {
  assert.equal(validerPseudoCompte('  Zo  '), 'Zo');
  assert.equal(validerPseudoCompte('A'.repeat(20)), 'A'.repeat(20));
  for (const pseudo of [' A ', 'A'.repeat(21), null]) {
    assert.throws(() => validerPseudoCompte(pseudo), invalide);
  }
});

test('courriel : normalisation et rejet des adresses mal formées', () => {
  assert.equal(validerCourriel('  Clara@EXAMPLE.com '), compte.courriel);
  for (const adresse of ['sans-arobase', 'nom @example.com', 'nom@domaine', null]) {
    assert.throws(() => validerCourriel(adresse), invalide);
  }
});

test('mot de passe : les limites de 8 et 128 caractères sont incluses', () => {
  for (const taille of [8, 128]) {
    assert.equal(validerMotDePasse('a'.repeat(taille)), 'a'.repeat(taille));
  }
  for (const valeur of ['a'.repeat(7), 'a'.repeat(129), undefined]) {
    assert.throws(() => validerMotDePasse(valeur), invalide);
  }
});

test('inscription en mémoire : le compte reçoit un jeton et ses données publiques', async () => {
  const { inscription } = await compteEnMemoire();
  assert.ok(inscription.jeton);
  assert.deepEqual(inscription.utilisateur, {
    id: inscription.id, pseudo: 'Clara', courriel: compte.courriel, type: 'compte',
  });
});

test('inscription en mémoire : un courriel en majuscules reste un doublon', async () => {
  const { auth } = await compteEnMemoire();
  await assert.rejects(auth.inscrire({ ...compte, pseudo: 'Zoé', courriel: 'CLARA@example.com' }), conflit);
});

test('inscription en mémoire : un autre courriel ne permet pas de reprendre le même pseudo', async () => {
  const { auth } = await compteEnMemoire();
  await assert.rejects(auth.inscrire({ ...compte, pseudo: 'clara', courriel: 'zoe@example.com' }), conflit);
});

test('connexion en mémoire : le jeton correspond au compte inscrit', async () => {
  const { auth, inscription } = await compteEnMemoire();
  const connexion = await auth.connecter(compte);
  const acteur = await auth.verifierJeton(connexion.jeton);
  assert.equal(acteur.userId, inscription.id);
  assert.equal(acteur.pseudo, compte.pseudo);
});

test('connexion en mémoire : un mot de passe incorrect est refusé', async () => {
  const { auth } = await compteEnMemoire();
  await assert.rejects(auth.connecter({ ...compte, motDePasse: 'Incorrect' }), refus);
});

test('profil en mémoire : le compte conserve son pseudo et son courriel', async () => {
  const { auth, inscription } = await compteEnMemoire();
  const profil = await auth.obtenirProfil(inscription.id);
  assert.equal(profil.pseudo, compte.pseudo);
  assert.equal(profil.courriel, compte.courriel);
});

test('déconnexion en mémoire : seul le jeton de la session fermée est révoqué', async () => {
  const { auth, inscription } = await compteEnMemoire();
  const autre = await auth.connecter(compte);
  await auth.deconnecter(inscription.jeton);

  await assert.rejects(auth.verifierJeton(inscription.jeton), nonAuthentifie);
  assert.equal((await auth.verifierJeton(autre.jeton)).userId, inscription.id);
});

test('ServiceAuth : des données invalides bloquent l’inscription avant toute requête', async (t) => {
  const { auth, query } = simulerComptes(t);
  for (const champ of [{ pseudo: 'A' }, { courriel: 'invalide' }, { motDePasse: 'court' }]) {
    await assert.rejects(auth.inscrire({ ...compte, ...champ }), invalide);
  }
  assert.equal(query.mock.callCount(), 0);
});

test('ServiceAuth : l’inscription conserve le mot de passe haché et renvoie le nouvel identifiant', async (t) => {
  const { auth, query } = simulerComptes(t, [], { insertId: 17 });
  const resultat = await auth.inscrire({ ...compte, pseudo: ' Clara ', courriel: 'CLARA@example.com' });

  const [pseudo, courriel, empreinte] = query.mock.calls[1].arguments[1];
  assert.deepEqual([pseudo, courriel], ['Clara', compte.courriel]);
  assert.notEqual(empreinte, compte.motDePasse);
  assert.ok(await bcrypt.compare(compte.motDePasse, empreinte));
  assert.deepEqual(resultat.utilisateur, { id: 17, pseudo, courriel, type: 'compte' });
  assert.equal(jwt.verify(resultat.jeton, options.jwtSecret).sub, '17');
});

for (const [champ, existant] of [
  ['courriel', { email: compte.courriel, username: 'Autre' }],
  ['pseudo', { email: 'autre@example.com', username: compte.pseudo }],
]) {
  test(`ServiceAuth : un ${champ} déjà utilisé empêche la création du compte`, async (t) => {
    const { auth, query } = simulerComptes(t, [existant]);
    await assert.rejects(auth.inscrire(compte), conflit);
    assert.equal(query.mock.callCount(), 1);
  });
}

test('ServiceAuth : un doublon détecté seulement à l’enregistrement donne aussi un conflit', async (t) => {
  const doublon = Object.assign(new Error('Doublon'), { code: 'ER_DUP_ENTRY' });
  const { auth } = simulerComptes(t, [], doublon);
  await assert.rejects(auth.inscrire(compte), conflit);
});

test('ServiceAuth : un compte absent ne peut pas se connecter', async (t) => {
  const { auth } = simulerComptes(t, []);
  await assert.rejects(auth.connecter(compte), refus);
});

test('ServiceAuth : un mauvais mot de passe ne met pas à jour la dernière connexion', async (t) => {
  const { auth, query } = simulerComptes(t, [{ id: 17, password_hash: await bcrypt.hash('AutreSecret', 4) }]);
  await assert.rejects(auth.connecter(compte), refus);
  assert.equal(query.mock.callCount(), 1);
});

test('ServiceAuth : la connexion met à jour le bon compte et retourne son jeton', async (t) => {
  const utilisateur = {
    id: 17, username: 'Clara', email: compte.courriel, password_hash: await bcrypt.hash(compte.motDePasse, 4),
  };
  const { auth, query } = simulerComptes(t, [utilisateur], { affectedRows: 1 });
  const connexion = await auth.connecter(compte);

  assert.deepEqual(query.mock.calls[1].arguments[1], [17]);
  assert.equal(jwt.verify(connexion.jeton, options.jwtSecret).sub, '17');
  assert.equal(connexion.utilisateur.pseudo, 'Clara');
});

for (const [cas, jeton] of [['absent', ' '], ['invalide', 'invalide'], ['expiré', jetonDeTest(-60)]]) {
  test(`ServiceAuth : un jeton ${cas} est refusé avant la recherche de révocation`, async (t) => {
    const { auth, query } = simulerComptes(t);
    await assert.rejects(auth.verifierJeton(jeton), nonAuthentifie);
    assert.equal(query.mock.callCount(), 0);
  });
}

test('ServiceAuth : un jeton valide identifie le compte après vérification de la révocation', async (t) => {
  const { auth, query } = simulerComptes(t, []);
  const acteur = await auth.verifierJeton(jetonDeTest());
  assert.deepEqual(query.mock.calls[0].arguments[1], ['session-17']);
  assert.equal(acteur.type, 'account');
  assert.equal(acteur.userId, 17);
});

test('ServiceAuth : un jeton révoqué est refusé même si sa signature est valide', async (t) => {
  const { auth } = simulerComptes(t, [{ jti: 'session-17' }]);
  await assert.rejects(auth.verifierJeton(jetonDeTest()), nonAuthentifie);
});

test('ServiceAuth : la déconnexion transmet la session et son expiration pour révocation', async (t) => {
  const { auth, query } = simulerComptes(t, {}, {});
  const jeton = jetonDeTest();
  const expiration = new Date(jwt.verify(jeton, options.jwtSecret).exp * 1000);
  assert.deepEqual(await auth.deconnecter(jeton), { ok: true });
  assert.deepEqual(query.mock.calls[0].arguments[1], ['session-17', 17, expiration]);
});

test('ServiceAuth : le profil convertit la date et accepte une première connexion absente', async (t) => {
  const date = new Date('2026-12-01T12:00:00Z');
  const { auth } = simulerComptes(t, [{
    id: '17', username: 'Clara', email: compte.courriel, created_at: date, last_login_at: null,
  }]);
  assert.deepEqual(await auth.obtenirProfil(17), {
    id: 17, pseudo: 'Clara', courriel: compte.courriel, type: 'compte',
    creeLe: date.toISOString(), derniereConnexionLe: null,
  });
});

test('ServiceAuth : le profil d’un compte disparu est refusé', async (t) => {
  const { auth } = simulerComptes(t, []);
  await assert.rejects(auth.obtenirProfil(17), nonAuthentifie);
});

test('decouperInstructionsSql : ignore commentaires et préserve les points-virgules dans les chaînes', () => {
  const sql = `
    -- Commentaire avec ; à ignorer
    CREATE TABLE t (a VARCHAR(50));
    INSERT INTO t (a) VALUES ('bonjour; le monde');
    INSERT INTO t (a) VALUES ('l''athlète ; magique');
  `;
  const instructions = decouperInstructionsSql(sql);
  assert.equal(instructions.length, 3);
  assert.match(instructions[1], /'bonjour; le monde'/);
  assert.match(instructions[2], /'l''athlète ; magique'/);
});
