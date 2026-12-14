// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import useTour from '@/hooks/tour/useTour.js';
import { faireAction } from '@/services/serveur/partie.js';

vi.mock('@/services/serveur/partie.js', () => ({ faireAction: vi.fn() }));

afterEach(() => {
  cleanup();
  faireAction.mockReset();
});

const tour = {
  etape: 'lancer', de: { valeur: 4 },
  actions: [{ type: 'GARDER' }, { type: 'RELANCER', relance: 1, relancesMax: 2 }],
};
const options = { tour, joueur: { nom: 'Zoé' }, roule: false, bloque: false };

test('les choix gardent leur ordre et seul le premier est principal', () => {
  const { result } = renderHook(() => useTour(options));
  expect(result.current).toMatchObject({
    etape: 2, titreEtape: 'Lancer du dé',
    actions: [
      { id: 'GARDER', libelle: 'Garder le 4', principal: true, inactif: false },
      { id: 'RELANCER', libelle: 'Relancer le dé (1 sur 2)', principal: false, inactif: false },
    ],
  });
});

test('une animation désactive les deux actions', () => {
  const { result } = renderHook(() => useTour({ ...options, bloque: true }));
  expect(result.current.actions.map((a) => a.inactif)).toEqual([true, true]);
});

test('le pouvoir et sa cible sont envoyés une fois et les boutons attendent la réponse', async () => {
  let terminer;
  faireAction.mockReturnValueOnce(new Promise((resolve) => { terminer = resolve; }));
  const debut = { etape: 'debut', actions: [{ type: 'HYPNOTISER' }, { type: 'PASSER_POUVOIR' }] };
  const { result } = renderHook(() => useTour({ ...options, tour: debut }));

  let demande;
  act(() => { demande = result.current.jouer('HYPNOTISER', 'b:2'); });

  expect(faireAction).toHaveBeenCalledExactlyOnceWith('HYPNOTISER', 'b:2');
  expect(result.current.actions.map((a) => a.inactif)).toEqual([true, true]);
  await act(async () => { terminer(); await demande; });
  expect(result.current.actions.map((a) => a.inactif)).toEqual([false, false]);
});

test('le refus reste visible jusqu’au prochain lancer puis le résultat le remplace', async () => {
  faireAction.mockRejectedValueOnce(new Error('Relance refusée'));
  const { result, rerender } = renderHook(useTour, { initialProps: options });

  await act(async () => { await result.current.jouer('RELANCER'); });
  expect(result.current.message).toBe('Relance refusée');
  expect(result.current.enCours).toBe(false);

  rerender({ ...options, roule: true });
  expect(result.current.message).toBe('Le dé roule…');
  rerender({ ...options, tour: { ...tour, de: { valeur: 6 } } });
  expect(result.current.message).toBe('Zoé a obtenu 6. À toi de choisir.');
});
