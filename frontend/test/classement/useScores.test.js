// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import useScores from '@/hooks/classement/useScores.js';
import { obtenirScores } from '@/services/serveur/scores.js';

vi.mock('@/services/serveur/scores.js', () => ({ obtenirScores: vi.fn() }));

afterEach(() => {
  cleanup();
  obtenirScores.mockReset();
  vi.restoreAllMocks();
});

test('les scores sont en chargement puis prêts à afficher', async () => {
  const scores = [{ nom: 'Zoé', points: 8 }];
  obtenirScores.mockResolvedValueOnce(scores);
  const { result } = renderHook(() => useScores('tous'));

  expect(result.current).toMatchObject({ etat: 'chargement', scores: [] });
  await waitFor(() => expect(result.current.etat).toBe('pret'));
  expect(result.current.scores).toEqual(scores);
  expect(obtenirScores).toHaveBeenCalledExactlyOnceWith('tous');
});

test('après un échec, réessayer recharge le même filtre et accepte une liste vide', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  obtenirScores.mockRejectedValueOnce(new Error('Indisponible')).mockResolvedValueOnce([]);
  const { result } = renderHook(() => useScores('invites'));
  await waitFor(() => expect(result.current.etat).toBe('erreur'));

  act(() => result.current.reessayer());

  expect(result.current.etat).toBe('chargement');
  await waitFor(() => expect(result.current.etat).toBe('pret'));
  expect(result.current.scores).toEqual([]);
  expect(obtenirScores.mock.calls).toEqual([['invites'], ['invites']]);
});

test.each(['succès', 'échec'])('un ancien filtre terminé en retard est ignoré (%s)', async (issue) => {
  let terminer;
  const ancienne = new Promise((resolve, reject) => {
    terminer = () => issue === 'succès' ? resolve([{ nom: 'Max' }]) : reject(new Error('Trop tard'));
  });
  obtenirScores.mockReturnValueOnce(ancienne).mockResolvedValueOnce([{ nom: 'Zoé' }]);
  const { result, rerender } = renderHook(useScores, { initialProps: 'tous' });

  rerender('comptes');
  await waitFor(() => expect(result.current.etat).toBe('pret'));
  expect(obtenirScores.mock.calls).toEqual([['tous'], ['comptes']]);
  await act(async () => { terminer(); });

  expect(result.current).toMatchObject({ etat: 'pret', scores: [{ nom: 'Zoé' }] });
});
