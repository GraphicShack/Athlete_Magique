import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FabriqueCourse } from '../src/factories/fabrique-course.js';
import { RegleInvalide } from '../src/utils/erreurs.js';

const choix = [
  { idJoueur: 'A', idPersonnage: 'banana' },
  { idJoueur: 'B', idPersonnage: 'magicien' },
  { idJoueur: 'C', idPersonnage: 'lievre' },
];

for (const [cas, joueur] of [
  ['en double', { id: 'A' }],
  ['absent', {}],
  ['vide', { id: '' }],
  ['numérique', { id: 2 }],
]) {
  test(`la course refuse un identifiant ${cas} avant de répartir les personnages`, () => {
    const joueurs = [{ id: 'A' }, joueur, { id: 'C' }];
    const fabrique = new FabriqueCourse();

    assert.throws(() => fabrique.creer(1, joueurs, choix, null, { aleatoire: () => 0 }),
      (e) => e instanceof RegleInvalide && e.code === 'JOUEURS_INVALIDES');
  });
}
