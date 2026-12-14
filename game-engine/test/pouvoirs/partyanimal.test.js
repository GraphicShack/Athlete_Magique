import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PouvoirPartyanimal } from '../../src/characters/pouvoirs/pouvoir-partyanimal.js';
import { piste, resolveur } from '../../outils-test/piste.js';
import { gestionnaire, partieTour } from '../../outils-test/tour.js';

const pouvoir = new PouvoirPartyanimal();

function preparer(...positions) {
  const p = piste(...positions);
  p.joueurs[0].idPersonnage = 'partyanimal';
  p.tour = partieTour('debut').tour;
  return p;
}

function rassembler(p, deplacement = resolveur()) {
  return pouvoir.rassembler(p, { gestionnaireTour: gestionnaire(), deplacement });
}

test('le rassemblement est obligatoire en début de tour', () => {
  assert.deepEqual(pouvoir.actionsDebut(), [{ type: 'RASSEMBLER' }]);
});

test('les pions devant et derrière se rapprochent et le voisin reste sur sa case', () => {
  const suite = rassembler(preparer(8, 13, 4, 8));
  assert.deepEqual(suite.joueurs.map((j) => j.position), [8, 12, 5, 8]);
  assert.deepEqual(suite.bouges, ['b', 'c']);
});

test('les pions éliminés et arrivés sont exclus du rassemblement', () => {
  const p = preparer(8, 31, 4, 8);
  p.joueurs[2].etat = 'elimine';
  assert.deepEqual(rassembler(p).joueurs.map((j) => j.position), [8, 31, 4, 8]);
});

test('le rassemblement interdit le franchissement de la ligne pour chaque déplacement', (t) => {
  const deplacer = t.mock.fn((p) => p);
  rassembler(preparer(30, 29, 27), { deplacer });
  assert.equal(deplacer.mock.callCount(), 2);
  for (const appel of deplacer.mock.calls) assert.equal(appel.arguments[3].autoriserArrivee, false);
});

test('le bonus inclut les pions qui viennent de rejoindre la case', () => {
  const suite = rassembler(preparer(8, 9, 7, 8));
  assert.equal(pouvoir.bonusDeplacement(suite, suite.joueurs[0]), 3);
});

test('aucun bonus pour les pions éloignés ou éliminés', () => {
  const p = preparer(8, 8, 11);
  p.joueurs[1].etat = 'elimine';
  assert.equal(pouvoir.bonusDeplacement(p, p.joueurs[0]), 0);
});

test('un Party Animal tombé rassemble les autres sans lancer son dé', () => {
  const p = preparer(8, 9, 7);
  p.joueurs[0].etat = 'tombe';
  const suite = rassembler(p);
  assert.deepEqual(suite.joueurs.map((j) => j.position), [8, 8, 8]);
  assert.equal(suite.joueurs[0].etat, null);
  assert.equal(suite.tour.etape, 'fin');
});

test('les déplacements secondaires activent les étoiles et les rochers', () => {
  const suite = rassembler(preparer(11, 9, 13));
  assert.equal(suite.joueurs[1].etoiles, 1);
  assert.equal(suite.joueurs[2].etat, 'tombe');
});
