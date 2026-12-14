// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import useDuel from '@/hooks/duel/useDuel.js';
import { repondreDuel } from '@/services/serveur/partie.js';

vi.mock('@/services/serveur/partie.js', () => ({ repondreDuel: vi.fn() }));

afterEach(() => {
  cleanup();
  repondreDuel.mockReset();
});

const duel = { id: 'd1' };
const tirage = { ...duel, valeurs: { a: 3, b: 5 }, gagnant: 'b' };

test('le duelliste peut accepter la proposition', async () => {
  const { result } = renderHook(() => useDuel(duel, true));
  expect(result.current).toMatchObject({ etape: 'question', ouverte: true });

  await act(async () => { await result.current.accepter(); });

  expect(repondreDuel).toHaveBeenCalledExactlyOnceWith('d1', true);
});

test('fermer la question permet de passer le duel', async () => {
  const { result } = renderHook(() => useDuel(duel, true));
  await act(async () => { await result.current.fermer(); });
  expect(repondreDuel).toHaveBeenCalledExactlyOnceWith('d1', false);
  expect(result.current.ouverte).toBe(false);
});

test('si le serveur refuse de passer, la question revient avec le motif', async () => {
  repondreDuel.mockRejectedValueOnce(new Error('Réponse refusée'));
  const { result } = renderHook(() => useDuel(duel, true));

  await act(async () => { await result.current.fermer(); });

  expect(result.current).toMatchObject({ ouverte: true, erreur: 'Réponse refusée', enCours: false });
});

test('un spectateur voit les dés puis le résultat sans avoir à répondre', async () => {
  const { result, rerender } = renderHook((etat) => useDuel(etat, false), { initialProps: duel });
  expect(result.current.ouverte).toBe(false);

  rerender(tirage);
  expect(result.current).toMatchObject({ etape: 'des', ouverte: true });
  act(() => result.current.surArretDes());
  expect(result.current).toMatchObject({ etape: 'resultat', ouverte: true });
  await act(async () => { await result.current.fermer(); });

  expect(result.current.ouverte).toBe(false);
  expect(repondreDuel).not.toHaveBeenCalled();
});

test('fermer pendant l’acceptation ne transmet pas une seconde réponse', async () => {
  let terminer;
  repondreDuel.mockReturnValueOnce(new Promise((resolve) => { terminer = resolve; }));
  const { result } = renderHook(() => useDuel(duel, true));
  let demande;
  act(() => { demande = result.current.accepter(); });
  expect(result.current.enCours).toBe(true);
  await act(async () => { await result.current.fermer(); });
  await act(async () => { terminer(); await demande; });
  expect(repondreDuel).toHaveBeenCalledExactlyOnceWith('d1', true);
});
