// Tests : règles du championnat de 3 courses, barème officiel, étoiles, B.O.U.C.H.E., 2 joueurs et bris d'égalité.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BAREME_COURSES,
  calculerClassementGeneral,
  calculerPointsCourse,
  calculerPointsEtoiles,
  determinerTransitionCourse,
  evaluerResultatsCourse,
} from '../src/services/partie/ServiceChampionnat.js';
import { Classement } from '../src/services/partie/Classement.js';

test('barème officiel des 3 courses : (3/1, 4/2, 5/3) et règle B.O.U.C.H.E.', () => {
  assert.deepEqual(BAREME_COURSES[1], { premiere: 3, deuxieme: 1 });
  assert.deepEqual(BAREME_COURSES[2], { premiere: 4, deuxieme: 2 });
  assert.deepEqual(BAREME_COURSES[3], { premiere: 5, deuxieme: 3 });

  assert.equal(calculerPointsCourse(1, 1), 3);
  assert.equal(calculerPointsCourse(1, 2), 1);
  assert.equal(calculerPointsCourse(2, 1), 4);
  assert.equal(calculerPointsCourse(2, 2), 2);
  assert.equal(calculerPointsCourse(3, 1), 5);
  assert.equal(calculerPointsCourse(3, 2), 3);
  assert.equal(calculerPointsCourse(3, null), 0);

  // Règle B.O.U.C.H.E. : aucune 2e place si la course finit par élimination.
  assert.equal(calculerPointsCourse(2, 1, { finParElimination: true }), 4);
  assert.equal(calculerPointsCourse(2, 2, { finParElimination: true }), 0);
});

test('cases Étoile et perte des étoiles en cas d’élimination par B.O.U.C.H.E.', () => {
  assert.equal(calculerPointsEtoiles(2), 2);
  assert.equal(calculerPointsEtoiles(2, { elimine: true }), 0);
});

test('mode 2 joueurs (4 pions) : cumul des points et étoiles des 2 personnages par joueur', () => {
  const proprietaire = (idPion) => idPion.split('-')[0];
  const evalCourse = evaluerResultatsCourse(
    2,
    [
      { idPion: 'j1-1', place: 1, etoiles: 1, etat: null },
      { idPion: 'j1-2', place: null, etoiles: 2, etat: null },
      { idPion: 'j2-1', place: 2, etoiles: 1, etat: null },
      { idPion: 'j2-2', place: null, etoiles: 1, etat: 'elimine' }, // éliminé : perd ses étoiles
    ],
    proprietaire
  );

  assert.equal(evalCourse.parMembre.get('j1').pointsCourse, 4);
  assert.equal(evalCourse.parMembre.get('j1').etoiles, 3);
  assert.equal(evalCourse.parMembre.get('j1').pointsTotal, 7);
  assert.equal(evalCourse.parMembre.get('j1').victoires, 1);

  assert.equal(evalCourse.parMembre.get('j2').pointsCourse, 2);
  assert.equal(evalCourse.parMembre.get('j2').etoiles, 1);
  assert.equal(evalCourse.parMembre.get('j2').pointsTotal, 3);
});

test('classement général : bris d’égalité par 1res places et ex-aequo multiples', () => {
  const classement = calculerClassementGeneral([
    { idMembre: 'j1', totalPoints: 9, firstPlaceCount: 1 },
    { idMembre: 'j2', totalPoints: 9, firstPlaceCount: 2 },
    { idMembre: 'j3', totalPoints: 9, firstPlaceCount: 2 },
    { idMembre: 'j4', totalPoints: 4, firstPlaceCount: 0 },
  ]);

  assert.deepEqual(
    classement.map(({ idMembre, finalRank, isWinner }) => ({ idMembre, finalRank, isWinner })),
    [
      { idMembre: 'j2', finalRank: 1, isWinner: true },
      { idMembre: 'j3', finalRank: 1, isWinner: true },
      { idMembre: 'j1', finalRank: 3, isWinner: false },
      { idMembre: 'j4', finalRank: 4, isWinner: false },
    ]
  );
});

test('transitions de championnat : ProchaineCourse (1, 2) -> PartieTerminee (3)', () => {
  assert.equal(determinerTransitionCourse(1), 'ProchaineCourse');
  assert.equal(determinerTransitionCourse(2), 'ProchaineCourse');
  assert.equal(determinerTransitionCourse(3), 'PartieTerminee');
});

test('ServiceChampionnat reste cohérent avec le Classement d’origine du serveur', () => {
  const classement = new Classement(['j1', 'j2']);
  const pions = [
    { idPion: 'j1', place: 1, pointsCourse: 3, etoiles: 2 },
    { idPion: 'j2', place: 2, pointsCourse: 1, etoiles: 1 },
  ];
  classement.enregistrerCourse(pions, (id) => id);

  const evalCourse = evaluerResultatsCourse(1, pions, (id) => id);
  const general = calculerClassementGeneral(
    [...evalCourse.parMembre.values()].map((m) => ({
      idMembre: m.idMembre,
      totalPoints: m.pointsTotal,
      firstPlaceCount: m.victoires,
    }))
  );

  assert.equal(general[0].idMembre, 'j1');
  assert.equal(general[0].totalPoints, classement.pointsDe('j1'));
  assert.equal(general[0].finalRank, classement.rangDe('j1'));
  assert.equal(general[1].totalPoints, classement.pointsDe('j2'));
  assert.equal(general[1].finalRank, classement.rangDe('j2'));
});
