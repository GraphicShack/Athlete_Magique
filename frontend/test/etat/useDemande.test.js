// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import useDemande from '@/hooks/useDemande.js';

afterEach(cleanup);

test('la demande reste en cours jusqu’à la réponse puis signale sa réussite', async () => {
  const { result } = renderHook(() => useDemande('tour'));
  expect(result.current).toMatchObject({ enCours: false, erreur: null });
  let terminer;
  const demande = vi.fn(() => new Promise((resolve) => { terminer = resolve; }));

  let reponse;
  act(() => { reponse = result.current.faire(demande); });

  expect(demande).toHaveBeenCalledTimes(1);
  expect(result.current.enCours).toBe(true);
  await act(async () => {
    terminer();
    expect(await reponse).toBe(true);
  });
  expect(result.current).toMatchObject({ enCours: false, erreur: null });
});

async function refuser(result) {
  const demande = vi.fn().mockRejectedValueOnce(new Error('Action refusée'));
  await act(async () => { expect(await result.current.faire(demande)).toBe(false); });
  expect(result.current).toMatchObject({ enCours: false, erreur: 'Action refusée' });
}

test('une nouvelle tentative efface le refus précédent', async () => {
  const { result } = renderHook(() => useDemande('tour'));
  await refuser(result);

  await act(async () => { expect(await result.current.faire(async () => {})).toBe(true); });

  expect(result.current).toMatchObject({ enCours: false, erreur: null });
});

test('le refus persiste pour le même état et disparaît au changement de tour', async () => {
  const { result, rerender } = renderHook(useDemande, { initialProps: 1 });
  await refuser(result);
  rerender(1);
  expect(result.current.erreur).toBe('Action refusée');
  rerender(2);
  expect(result.current.erreur).toBeNull();
});

test('une exception immédiate libère aussi la demande', async () => {
  const { result } = renderHook(() => useDemande(null));
  const interrompre = () => { throw new Error('Interruption'); };
  await act(async () => { expect(await result.current.faire(interrompre)).toBe(false); });
  expect(result.current).toMatchObject({ enCours: false, erreur: 'Interruption' });
});
