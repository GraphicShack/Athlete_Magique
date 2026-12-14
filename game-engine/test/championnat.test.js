import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CalculateurClassement } from '../src/engine/calculateur-classement.js';
import { bilan, deuxProprietaires } from '../outils-test/classement.js';
import { sequence } from '../outils-test/preparer.js';

const calcul = new CalculateurClassement();

for (const numero of [1, 2]) {
  test(`après la course ${numero}, seuls l’identité et le bilan cumulé passent à la suivante`, () => {
    const p = bilan(numero);
    const avant = structuredClone(p);

    const joueurs = calcul.joueursPourCourseSuivante(p);

    assert.deepEqual(joueurs, [
      { id: 'a', numero: 1, nom: 'Alice', bot: false, points: 9, victoires: 1 },
      { id: 'b', numero: 2, nom: 'Bob', bot: true, points: 6, victoires: 0 },
      { id: 'c', numero: 3, nom: 'Camille', bot: false, points: 7, victoires: 0 },
    ]);
    assert.deepEqual(p, avant);
  });

  test(`après la course ${numero}, le joueur ayant le moins de points choisit en premier`, () => {
    const resultat = calcul.resultatCourse(bilan(numero), { aleatoire: sequence(0, 0) });
    assert.deepEqual(resultat.ordreChoixIds, ['b', 'c', 'a']);
    assert.deepEqual(resultat.ordreChoix, ['Bob', 'Camille', 'Alice']);
    assert.deepEqual(resultat.joueurs.map((j) => j.id), ['a', 'c', 'b']);
  });

  test(`le classement final reste inaccessible après la course ${numero}`, () => {
    assert.throws(() => calcul.classementFinal(bilan(numero)), /classement final/i);
  });
}

test('un seul bilan par propriétaire passe à la troisième course', () => {
  const joueurs = calcul.joueursPourCourseSuivante(deuxProprietaires());
  assert.deepEqual(joueurs.map((j) => [j.id, j.points, j.victoires]), [['A', 12, 1], ['B', 7, 1]]);
});

test('le tirage peut inverser deux joueurs à égalité sans déplacer le premier du classement', () => {
  const p = bilan(2);
  p.joueurs[1].points = 7;
  const ordre = (valeur) => calcul.resultatCourse(p, { aleatoire: () => valeur }).ordreChoixIds;
  assert.deepEqual(ordre(0.99), ['b', 'c', 'a']);
  assert.deepEqual(ordre(0.5), ['c', 'b', 'a']);
});

test('la dernière course ne prépare aucun ordre de sélection et ne fait aucun tirage', () => {
  const resultat = calcul.resultatCourse(bilan(3), { aleatoire: sequence() });
  assert.deepEqual(resultat.ordreChoixIds, []);
  assert.deepEqual(resultat.ordreChoix, []);
});

test('la course suivante reste inaccessible pendant la course actuelle', () => {
  const p = { ...bilan(2), finie: false };
  assert.throws(() => calcul.joueursPourCourseSuivante(p), /course suivante/i);
});

test('une quatrième course est interdite', () => {
  assert.throws(() => calcul.joueursPourCourseSuivante(bilan(3)), /course suivante/i);
});

test('la troisième course doit être terminée pour proclamer le gagnant', () => {
  const p = { ...bilan(3), finie: false };
  assert.throws(() => calcul.classementFinal(p), /classement final/i);
});
