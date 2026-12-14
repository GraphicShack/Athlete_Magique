import { beforeEach, expect, test, vi } from 'vitest';
import { preparerSessionInvite } from '@/services/serveur/auth.js';
import {
  demander, getGuestSessionIdClient, setGuestSessionIdClient, rafraichirAuthentificationSocket,
} from '@/services/serveur/serveur.js';

vi.mock('@/services/serveur/serveur.js', () => ({
  demander: vi.fn(),
  getGuestSessionIdClient: vi.fn(),
  setGuestSessionIdClient: vi.fn(),
  rafraichirAuthentificationSocket: vi.fn(),
}));

beforeEach(() => { vi.resetAllMocks(); });

test.each([
  ['création', null, 'session-1'],
  ['reprise', 'session-1', 'session-1'],
  ['remplacement', 'session-1', 'session-2'],
])('%s de la session invitée avec l’identifiant reçu', async (_, ancien, nouveau) => {
  const session = { guestSessionId: nouveau, pseudo: 'Zoé', type: 'invite' };
  getGuestSessionIdClient.mockResolvedValueOnce(ancien);
  demander.mockResolvedValueOnce(session);

  const resultat = await preparerSessionInvite('Zoé');

  expect(demander).toHaveBeenCalledExactlyOnceWith('/api/invites/session', {
    method: 'POST', body: { guestSessionId: ancien, pseudo: 'Zoé' },
  });
  expect(resultat).toEqual(session);
  expect(setGuestSessionIdClient).toHaveBeenCalledExactlyOnceWith(nouveau);
  expect(rafraichirAuthentificationSocket).toHaveBeenCalledTimes(1);
  expect(setGuestSessionIdClient).toHaveBeenCalledBefore(rafraichirAuthentificationSocket);
});

test('une réponse sans identifiant ne remplace pas la session locale', async () => {
  getGuestSessionIdClient.mockResolvedValueOnce('session-1');
  demander.mockResolvedValueOnce({ pseudo: 'Zoé' });

  const resultat = await preparerSessionInvite('Zoé');

  expect(resultat).toEqual({ pseudo: 'Zoé' });
  expect(setGuestSessionIdClient).not.toHaveBeenCalled();
  expect(rafraichirAuthentificationSocket).not.toHaveBeenCalled();
});
