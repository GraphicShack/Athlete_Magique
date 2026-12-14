import { beforeEach, expect, test, vi } from 'vitest';
import { obtenirHistorique, obtenirDetailPartie, enregistrerScoreInvite } from '@/services/serveur/auth.js';
import { demander } from '@/services/serveur/serveur.js';

vi.mock('@/services/serveur/serveur.js', () => ({ demander: vi.fn() }));

beforeEach(() => { demander.mockReset(); });

test.each([
  [[], 20, 0],
  [[10], 10, 0],
  [[25, 100], 25, 100],
])('la demande d’historique respecte la pagination %j', async (parametres, limite, decalage) => {
  const page = { total: 101, parties: [{ id: 42 }] };
  demander.mockResolvedValueOnce(page);

  const resultat = await obtenirHistorique(...parametres);

  expect(demander).toHaveBeenCalledExactlyOnceWith(`/api/historique?limite=${limite}&decalage=${decalage}`);
  expect(resultat).toEqual(page);
});

test('la demande de détail cible la partie sélectionnée', async () => {
  const partie = { id: 42, statut: 'finished' };
  demander.mockResolvedValueOnce(partie);

  const resultat = await obtenirDetailPartie(42);

  expect(demander).toHaveBeenCalledExactlyOnceWith('/api/historique/42');
  expect(resultat).toEqual(partie);
});

test.each([
  [['Zoé'], null],
  [['Zoé', 42], 42],
])('le score invité est envoyé avec les paramètres %j', async (parametres, gameId) => {
  demander.mockResolvedValueOnce({ points: 8 });

  const resultat = await enregistrerScoreInvite(...parametres);

  expect(demander).toHaveBeenCalledExactlyOnceWith('/api/honneur/invite', {
    method: 'POST', body: { pseudo: 'Zoé', gameId },
  });
  expect(resultat).toEqual({ points: 8 });
});

test.each([
  ['historique', () => obtenirHistorique()],
  ['détail', () => obtenirDetailPartie(42)],
  ['score invité', () => enregistrerScoreInvite('Zoé', 42)],
])('une erreur de la demande est transmise à l’appelant (%s)', async (_, action) => {
  const erreur = new Error('Demande refusée');
  demander.mockRejectedValueOnce(erreur);
  await expect(action()).rejects.toBe(erreur);
  expect(demander).toHaveBeenCalledTimes(1);
});
