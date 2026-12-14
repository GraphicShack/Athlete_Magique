// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { demander, URL_SERVEUR, setGuestSessionId, setJwt } from '@/services/serveur/serveurEnLigne.js';

vi.mock('socket.io-client', () => ({ io: vi.fn() }));

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn());
  setGuestSessionId('invite-test');
});

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

test('la lecture par défaut transmet la session invitée sans jeton de compte', async () => {
  fetch.mockResolvedValueOnce({ ok: true, json: async () => [{ points: 5 }] });

  const resultat = await demander('/api/honneur');

  expect(fetch).toHaveBeenCalledExactlyOnceWith(URL_SERVEUR + '/api/honneur', {
    method: 'GET', headers: { 'X-Guest-Session': 'invite-test' }, body: undefined,
  });
  expect(resultat).toEqual([{ points: 5 }]);
});

test('une requête de compte encode les données et préserve les en-têtes fournis', async () => {
  setJwt('jeton-test');
  const headers = Object.freeze({ Accept: 'application/json' });
  fetch.mockResolvedValueOnce({ ok: true, json: async () => ({ points: 3 }) });

  await demander('/api/honneur/invite', { method: 'POST', body: { pseudo: 'Zoé' }, headers });

  expect(fetch).toHaveBeenCalledExactlyOnceWith(URL_SERVEUR + '/api/honneur/invite', {
    method: 'POST', body: '{"pseudo":"Zoé"}',
    headers: {
      Accept: 'application/json', Authorization: 'Bearer jeton-test',
      'X-Guest-Session': 'invite-test', 'Content-Type': 'application/json',
    },
  });
});

test('un type de contenu explicite est conservé', async () => {
  fetch.mockResolvedValueOnce({ ok: true, json: async () => ({}) });
  await demander('/test', { method: 'POST', body: {}, headers: { 'Content-Type': 'application/vnd.test+json' } });
  expect(fetch.mock.calls[0][1].headers['Content-Type']).toBe('application/vnd.test+json');
});

test('le motif de refus fourni par le serveur est transmis', async () => {
  fetch.mockResolvedValueOnce({ ok: false, status: 403, json: async () => ({ erreur: { message: 'Accès refusé' } }) });
  await expect(demander('/api/profil')).rejects.toThrow('Accès refusé');
});

test('une erreur sans contenu JSON conserve le statut HTTP', async () => {
  fetch.mockResolvedValueOnce({ ok: false, status: 503, json: vi.fn().mockRejectedValue(new SyntaxError()) });
  await expect(demander('/api/profil')).rejects.toThrow('Erreur 503');
});

test('une panne réseau est signalée à l’appelant', async () => {
  const erreur = new TypeError('Hors ligne');
  fetch.mockRejectedValueOnce(erreur);
  await expect(demander('/api/profil')).rejects.toBe(erreur);
});
