// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import useCible from '@/hooks/cible/useCible.js';
import { consigneCible } from '@/utils/cible/consigneCible.js';

afterEach(cleanup);

const pouvoir = { type: 'HYPNOTISER', ciblesPossibles: ['b:1', 'b:2'] };
const actions = [pouvoir, { type: 'PASSER_POUVOIR' }];

function preparerChoix() {
  const jouer = vi.fn();
  const { result, rerender } = renderHook((liste) => useCible(liste, jouer), { initialProps: actions });
  act(() => result.current.surAction('HYPNOTISER'));
  return { jouer, result, rerender };
}

test('passer le pouvoir envoie immédiatement l’action sans cible', () => {
  const jouer = vi.fn();
  const { result } = renderHook(() => useCible(actions, jouer));

  act(() => result.current.surAction('PASSER_POUVOIR'));

  expect(jouer).toHaveBeenCalledExactlyOnceWith('PASSER_POUVOIR');
  expect(result.current.enAttente).toBeNull();
});

test('le pouvoir attend le choix puis transmet le pion précis', () => {
  const { result, jouer } = preparerChoix();
  expect(result.current.enAttente).toEqual(pouvoir);
  expect(jouer).not.toHaveBeenCalled();

  act(() => result.current.choisir('b:2'));

  expect(jouer).toHaveBeenCalledExactlyOnceWith('HYPNOTISER', 'b:2');
});

test('annuler ferme le choix sans jouer', () => {
  const { result, jouer } = preparerChoix();
  act(() => result.current.annuler());
  expect(result.current.enAttente).toBeNull();
  expect(jouer).not.toHaveBeenCalled();
});

test('les cibles sont actualisées et un pouvoir retiré puis rétabli ne rouvre pas la fenêtre', () => {
  const { result, rerender, jouer } = preparerChoix();
  rerender([{ ...pouvoir, ciblesPossibles: ['b:1'] }]);
  expect(result.current.enAttente.ciblesPossibles).toEqual(['b:1']);
  rerender([]);
  expect(result.current.enAttente).toBeNull();
  rerender(actions);
  expect(result.current.enAttente).toBeNull();
  expect(jouer).not.toHaveBeenCalled();
});

test.each([
  ['HYPNOTISER', 'Qui veux-tu téléporter sur ta case ?'],
  ['ECHANGER', 'Avec qui veux-tu échanger de place ?'],
  ['AUTRE', 'Choisis un personnage.'],
])('la consigne correspond au pouvoir %s', (type, attendu) => {
  expect(consigneCible(type)).toBe(attendu);
});
