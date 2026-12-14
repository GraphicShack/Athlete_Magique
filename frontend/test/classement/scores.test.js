import { afterEach, expect, test, vi } from 'vitest';
import { obtenirScores } from '@/services/serveur/scores.js';
import { demander } from '@/services/serveur/serveur.js';

vi.mock('@/services/serveur/serveur.js', () => ({ demander: vi.fn() }));

afterEach(() => demander.mockReset());

test.each(['tous', 'comptes', 'invites'])('le filtre %s est transmis et l’ordre reçu est conservé', async (filtre) => {
  const scores = [{ nom: 'Zoé', points: 8 }, { nom: 'Max', points: 6 }];
  demander.mockResolvedValueOnce(scores);

  const resultat = await obtenirScores(filtre);

  expect(demander).toHaveBeenCalledExactlyOnceWith(`/api/honneur?filtre=${filtre}`);
  expect(resultat).toEqual([{ nom: 'Zoé', points: 8 }, { nom: 'Max', points: 6 }]);
});

test('une liste vide est une réponse valide', async () => {
  demander.mockResolvedValueOnce([]);
  await expect(obtenirScores('tous')).resolves.toEqual([]);
});

test.each([null, { scores: [] }, 'indisponible'])('une réponse mal formée est rejetée (%j)', async (reponse) => {
  demander.mockResolvedValueOnce(reponse);
  await expect(obtenirScores('tous')).rejects.toThrow('Les scores reçus ne sont pas une liste.');
});

test('une erreur de communication est transmise à l’appelant', async () => {
  const erreur = new Error('Connexion perdue');
  demander.mockRejectedValueOnce(erreur);
  await expect(obtenirScores('tous')).rejects.toBe(erreur);
});
