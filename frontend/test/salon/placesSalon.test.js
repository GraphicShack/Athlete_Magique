import { expect, test } from 'vitest';
import { nombresImpossibles, placesLibres } from '@/utils/salon/placesSalon.js';

test('les places libres suivent les places déjà occupées', () => {
  expect(placesLibres(2, 4)).toEqual([3, 4]);
});

test('un salon complet ne propose aucune place', () => {
  expect(placesLibres(3, 3)).toEqual([]);
});

test('si la capacité est dépassée, aucune place supplémentaire n’est proposée', () => {
  expect(placesLibres(4, 2)).toEqual([]);
});

test('seules les capacités inférieures au nombre de joueurs sont interdites', () => {
  const capacites = Object.freeze([2, 3, 4]);

  expect(nombresImpossibles(capacites, 3)).toEqual([2]);
  expect(nombresImpossibles(capacites, 4)).toEqual([2, 3]);
});

test('à deux joueurs toutes les capacités restent possibles', () => {
  expect(nombresImpossibles([2, 3, 4], 2)).toEqual([]);
});
