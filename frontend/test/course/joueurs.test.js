import { expect, test } from 'vitest';
import { trouverPion, proprietaire, estMonPion, estMonTour } from '@/utils/course/joueurs.js';

function partie(idActif) {
  return {
    idMoi: 'a', idActif,
    joueurs: [
      { id: 'a:1', idJoueur: 'a' }, { id: 'b:1', idJoueur: 'b' },
      { id: 'a:2', idJoueur: 'a' }, { id: 'b:2', idJoueur: 'b' },
    ],
  };
}

test('la recherche distingue les deux pions du même joueur', () => {
  const p = partie('a:1');
  expect(trouverPion(p, 'a:2')).toEqual({ id: 'a:2', idJoueur: 'a' });
  expect(trouverPion(p, 'a')).toBeUndefined();
});

test('un pion inconnu ne donne ni propriétaire ni droit de jouer', () => {
  const p = partie('absent');
  expect(proprietaire(p, 'absent')).toBeUndefined();
  expect(estMonTour(p)).toBe(false);
});

test.each(['a:1', 'a:2'])('le pion %s me donne la main', (id) => {
  const p = partie(id);
  expect(proprietaire(p, id)).toBe('a');
  expect(estMonTour(p)).toBe(true);
});

test('le deuxième pion adverse ne me donne pas la main', () => {
  const p = partie('b:2');
  expect(proprietaire(p, 'b:2')).toBe('b');
  expect(estMonPion(p.joueurs[3], p.idMoi)).toBe(false);
  expect(estMonTour(p)).toBe(false);
});

test.each([3, 4])('à %i joueurs un pion peut porter directement l’identifiant du propriétaire', (nombre) => {
  const joueurs = ['a', 'b', 'c', 'd'].slice(0, nombre).map((id) => ({ id }));
  const p = { joueurs, idMoi: 'c', idActif: 'c' };
  expect(proprietaire(p, 'c')).toBe('c');
  expect(estMonTour(p)).toBe(true);
  expect(estMonTour({ ...p, idActif: 'b' })).toBe(false);
});
