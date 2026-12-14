import { expect, test, vi } from 'vitest';
import { lireFinCourse } from '@/utils/finCourse/lireFinCourse.js';

vi.mock('@/services/personnages.js', () => ({
  obtenirPersonnage: (id) => ({ id, image: id + '.png' }),
}));

function fin() {
  return {
    numero: 2, nombreCourses: 3, ordreChoix: ['b', 'a'],
    joueurs: [
      { id: 'a', rang: 1, total: 8, personnages: ['lievre', 'magicien'] },
      { id: 'b', rang: 2, total: 5, personnages: ['banana', 'centaure'] },
    ],
    pions: [
      { id: 'b:2', idPersonnage: 'centaure', place: 1, pointsCourse: 3 },
      { id: 'a:1', idPersonnage: 'lievre', place: 2, pointsCourse: 2 },
      { id: 'a:2', idPersonnage: 'magicien', place: null, pointsCourse: 0 },
      { id: 'b:1', idPersonnage: 'banana', place: null, pointsCourse: 0 },
    ],
  };
}

test('sans résultat reçu, la fin de course reste absente', () => {
  expect(lireFinCourse(null)).toBeNull();
});

test('les propriétaires conservent leur classement et leurs deux personnages dans l’ordre', () => {
  const vue = lireFinCourse(fin());
  expect(vue.joueurs).toEqual([
    { id: 'a', rang: 1, total: 8, personnages: [
      { id: 'lievre', image: 'lievre.png' }, { id: 'magicien', image: 'magicien.png' },
    ] },
    { id: 'b', rang: 2, total: 5, personnages: [
      { id: 'banana', image: 'banana.png' }, { id: 'centaure', image: 'centaure.png' },
    ] },
  ]);
});

test('les résultats individuels restent distincts du classement général, même sans arrivée', () => {
  const resultat = fin();
  const vue = lireFinCourse(resultat);
  expect(vue.pions).toEqual(resultat.pions.map((pion) => ({
    ...pion, personnage: { id: pion.idPersonnage, image: pion.idPersonnage + '.png' },
  })));
});

test('sans liste de pions, chaque joueur fournit son propre personnage', () => {
  const joueur = { id: 'a', idPersonnage: 'lievre', place: 1 };
  const personnage = { id: 'lievre', image: 'lievre.png' };
  const vue = lireFinCourse({ joueurs: [joueur] });
  expect(vue.joueurs).toEqual([{ ...joueur, personnages: [personnage] }]);
  expect(vue.pions).toEqual([{ ...joueur, personnage }]);
});

test('la préparation conserve la progression et l’ordre de choix sans modifier les données reçues', () => {
  const resultat = fin();
  const original = structuredClone(resultat);
  const vue = lireFinCourse(resultat);
  expect(vue).toMatchObject({ numero: 2, nombreCourses: 3, ordreChoix: ['b', 'a'] });
  expect(resultat).toEqual(original);
});
