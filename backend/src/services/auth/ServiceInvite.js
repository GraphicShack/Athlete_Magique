// Service de gestion des sessions invités temporaires (sans création de compte dans users).

import { randomUUID } from 'node:crypto';
import { CODES_API as CODES, refuserApi as refuser } from '../erreurs/erreursAuthBd.js';

const MAX_PSEUDO = 20;

export function nettoyerPseudoInvite(pseudo) {
  if (pseudo !== undefined && pseudo !== null && typeof pseudo !== 'string') {
    refuser(CODES.DONNEES_INVALIDES, 'Pseudo invité invalide.');
  }
  return (pseudo ?? '').trim().slice(0, MAX_PSEUDO) || 'Invité';
}

export function nettoyerIdSessionInvite(guestSessionId) {
  if (typeof guestSessionId !== 'string') return null;
  const propre = guestSessionId.trim();
  if (propre.length < 8 || propre.length > 64) return null;
  return propre;
}

/**
 * Implémentation MySQL : persiste les sessions temporaires dans `guest_sessions` (jamais dans `users`).
 */
export class ServiceInvite {
  #pool;
  #ttlJours;

  constructor(pool, { ttlJours = 30 } = {}) {
    this.#pool = pool;
    this.#ttlJours = ttlJours;
  }

  async creerOuMajSession({ guestSessionId, pseudo } = {}) {
    const id = nettoyerIdSessionInvite(guestSessionId) ?? randomUUID();
    const displayName = nettoyerPseudoInvite(pseudo);

    await this.#pool.query(
      `INSERT INTO guest_sessions (id, display_name, expires_at)
       VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? DAY))
       ON DUPLICATE KEY UPDATE
         display_name = VALUES(display_name),
         last_seen_at = CURRENT_TIMESTAMP,
         expires_at = VALUES(expires_at)`,
      [id, displayName, this.#ttlJours]
    );

    return {
      guestSessionId: id,
      pseudo: displayName,
      type: 'invite',
    };
  }

  async trouverSession(guestSessionId) {
    const id = nettoyerIdSessionInvite(guestSessionId);
    if (!id) return null;

    const [lignes] = await this.#pool.query(
      `SELECT id, display_name, expires_at
       FROM guest_sessions
       WHERE id = ? AND expires_at > NOW()
       LIMIT 1`,
      [id]
    );
    if (lignes.length === 0) return null;

    return {
      type: 'guest',
      apiType: 'invite',
      guestSessionId: lignes[0].id,
      pseudo: lignes[0].display_name,
    };
  }
}

/**
 * Variante en mémoire pour les tests unitaires sans BD.
 */
export class ServiceInviteMemoire {
  #sessions = new Map();

  async creerOuMajSession({ guestSessionId, pseudo } = {}) {
    const id = nettoyerIdSessionInvite(guestSessionId) ?? randomUUID();
    const displayName = nettoyerPseudoInvite(pseudo);
    this.#sessions.set(id, { id, displayName, updatedAt: Date.now() });
    return {
      guestSessionId: id,
      pseudo: displayName,
      type: 'invite',
    };
  }

  async trouverSession(guestSessionId) {
    const id = nettoyerIdSessionInvite(guestSessionId);
    if (!id) return null;
    const trouve = this.#sessions.get(id);
    if (!trouve) return null;
    return {
      type: 'guest',
      apiType: 'invite',
      guestSessionId: trouve.id,
      pseudo: trouve.displayName,
    };
  }
}
