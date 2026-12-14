import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PouvoirLievre } from '../../src/characters/pouvoirs/pouvoir-lievre.js';
import { piste } from '../../outils-test/piste.js';
import { autresEnCourse } from '../../src/models/etat.js';

test('le Lièvre peut encore avancer quand il reste seul en course', () => {
  const lievre = { id: 'j1', position: 25 };
  const pouvoir = new PouvoirLievre();

  const saute = pouvoir.sauteTour({ joueurs: [lievre] }, lievre, { autresEnCourse: () => [] });

  assert.equal(saute, false);
});

test('le Lièvre ajoute deux cases au déplacement principal', () => {
  assert.equal(new PouvoirLievre().bonusDeplacement(), 2);
});

for (const [cas, positions, attendu] of [
  ['seul en tête', [8, 5, 6], true],
  ['à égalité en tête', [8, 8, 6], false],
  ['derrière un adversaire', [8, 9, 6], false],
  ['devant le seul adversaire encore en course', [8, 31, 6], true],
]) {
  test(`Lièvre ${cas} — ${attendu ? 'saute' : 'joue'} son déplacement`, () => {
    const partie = piste(...positions);
    const lievre = partie.joueurs[0];
    lievre.idPersonnage = 'lievre';
    assert.equal(new PouvoirLievre().sauteTour(partie, lievre, { autresEnCourse }), attendu);
  });
}

test('un pion éliminé devant le Lièvre ne compte plus pour la tête de course', () => {
  const partie = piste(8, 9, 6);
  partie.joueurs[0].idPersonnage = 'lievre';
  partie.joueurs[1].etat = 'elimine';
  assert.equal(new PouvoirLievre().sauteTour(partie, partie.joueurs[0], { autresEnCourse }), true);
});
