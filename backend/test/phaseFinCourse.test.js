// Résultats de la manche et choix entre la sélection suivante et le retour au salon.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PhaseFinCourse } from '../src/services/partie/phases/PhaseFinCourse.js';
import { PhaseSelection } from '../src/services/partie/phases/PhaseSelection.js';
import { creerFaussePartie, lireTransitionSelection } from './outils/FaussePartie.js';

function preparerFin(t, numeroCourse) {
  const partie = creerFaussePartie(t);
  const premiere = [0, 3, 4, 5][numeroCourse];
  const resultats = [
    { idPion: 'j2', idPersonnage: 'lievre', place: 1, pointsCourse: premiere, etoiles: 0 },
    { idPion: 'j3', idPersonnage: 'banana', place: null, pointsCourse: 0, etoiles: 0 },
    { idPion: 'j1', idPersonnage: 'magicien', place: 2, pointsCourse: premiere - 2, etoiles: 1 },
  ];
  partie.classement.pointsDe = (id) => ({ j1: 8, j2: 6, j3: 0 })[id];
  partie.classement.victoiresDe = (id) => id === 'j3' ? 0 : 1;
  const phase = new PhaseFinCourse(partie, { numeroCourse, resultats });
  phase.entrer();
  return { partie, phase };
}

test('le classement général prime sur la place dans la dernière course jouée', (t) => {
  const { partie, phase } = preparerFin(t, 2);
  phase.signaler();
  const resultat = phase.resultatCourse();

  assert.deepEqual(partie.observateur.courseFinie.mock.calls[0].arguments, [resultat]);
  assert.equal(resultat.numero, 2);
  assert.equal(resultat.nombreCourses, 3);
  assert.deepEqual(resultat.joueurs.map((j) => [j.id, j.rang, j.place, j.pointsCourse, j.etoiles, j.total]), [
    ['j1', 1, 2, 2, 1, 8], ['j2', 2, 1, 4, 0, 6], ['j3', 3, null, 0, 0, 0],
  ]);
});

for (const numero of [1, 2]) {
  test(`après la course ${numero}, la sélection ${numero + 1} reprend l’ordre annoncé sans nouveau tirage`, (t) => {
    const { partie, phase } = preparerFin(t, numero);
    assert.deepEqual(phase.resultatCourse().ordreChoix, ['Max', 'Zoé', 'Alec']);
    phase.courseSuivante();

    assert.equal(partie.annoncerFin.mock.callCount(), 0);
    assert.equal(partie.retourSalon.mock.callCount(), 0);
    assert.equal(partie.changerPhase.mock.callCount(), 1);
    const [selection] = partie.changerPhase.mock.calls[0].arguments;
    assert.ok(selection instanceof PhaseSelection);
    assert.deepEqual(lireTransitionSelection(t, selection), { numero: numero + 1, ordre: ['j3', 'j2', 'j1'] });
    assert.equal(partie.classement.ordrePoints.mock.callCount(), 1);
  });
}

test('après trois courses, un seul classement final et aucune quatrième course', (t) => {
  const { partie, phase } = preparerFin(t, 3);
  phase.signaler();
  phase.courseSuivante();

  assert.deepEqual(phase.resultatCourse().ordreChoix, []);
  assert.equal(partie.classement.ordrePoints.mock.callCount(), 0);
  assert.equal(partie.annoncerFin.mock.callCount(), 1);
  assert.equal(partie.retourSalon.mock.callCount(), 1);
  assert.equal(partie.changerPhase.mock.callCount(), 0);
});
