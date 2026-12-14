import { expect, test } from 'vitest';
import {
  positionSurPiste, positionCase, estRepere, indiceCouleur, sautEntre, RANG_DEPART, RANG_ARRIVEE,
} from '@/utils/piste/dispositionPiste.js';

test('le départ et l’arrivée occupent les deux extrémités de la première colonne', () => {
  expect(RANG_DEPART).toBe(0);
  expect(RANG_ARRIVEE).toBe(31);
  expect(positionSurPiste(RANG_DEPART)).toEqual({ colonne: 1, rangee: 1 });
  expect(positionSurPiste(RANG_ARRIVEE)).toEqual({ colonne: 1, rangee: 4 });
});

test('les 30 cases et les deux extrémités occupent 32 positions distinctes et adjacentes', () => {
  const positions = Array.from({ length: 32 }, (_, i) => positionSurPiste(i));
  const vues = new Set();
  for (const [i, { colonne, rangee }] of positions.entries()) {
    expect(colonne).toBeGreaterThanOrEqual(1);
    expect(colonne).toBeLessThanOrEqual(8);
    expect(rangee).toBeGreaterThanOrEqual(1);
    expect(rangee).toBeLessThanOrEqual(4);
    vues.add([colonne, rangee].join(','));
    if (i === 0) continue;
    const avant = positions[i - 1];
    expect(Math.abs(avant.colonne - colonne) + Math.abs(avant.rangee - rangee)).toBe(1);
  }
  expect(vues.size).toBe(32);
});

test.each([[7, 8, 1], [15, 1, 2], [23, 8, 3]])(
  'après la case %i la piste descend puis inverse le sens de lecture',
  (numero, colonne, rangee) => {
    expect(positionCase(numero)).toEqual({ colonne, rangee });
    expect(positionCase(numero + 1)).toEqual({ colonne, rangee: rangee + 1 });
    expect(positionCase(numero + 2).colonne).toBe(colonne === 8 ? 7 : 2);
  },
);

test('les six repères numérotés correspondent à la fin de chaque cycle de couleurs', () => {
  const cases = Array.from({ length: 30 }, (_, i) => i + 1);
  expect(cases.filter(estRepere)).toEqual([5, 10, 15, 20, 25, 30]);
  expect(cases.map(indiceCouleur)).toEqual(Array(6).fill([0, 1, 2, 3, 4]).flat());
});

test.each([
  [1, 3, -2, 0], [8, 10, 2, 0], [8, 7, 0, 1], [6, 10, 1, -1], [30, 35, 1, 0],
])('le saut de %i à %i indique le décalage vers la position précédente', (depuis, vers, dx, dy) => {
  expect(sautEntre(depuis, vers)).toEqual({ dx, dy });
});
