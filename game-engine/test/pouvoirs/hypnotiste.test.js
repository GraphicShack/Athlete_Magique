import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PouvoirHypnotiste } from '../../src/characters/pouvoirs/pouvoir-hypnotiste.js';
import { piste } from '../../outils-test/piste.js';
import { gestionnaire, partieTour } from '../../outils-test/tour.js';

const pouvoir = new PouvoirHypnotiste();

test('avec une cible le joueur peut hypnotiser ou passer', () => {
  assert.deepEqual(pouvoir.actionsDebut({ cibles: ['b'] }), [
    { type: 'HYPNOTISER', ciblesPossibles: ['b'] }, { type: 'PASSER_POUVOIR' },
  ]);
});

test('sans cible le tour commence normalement', () => {
  assert.deepEqual(pouvoir.actionsDebut({ cibles: [] }), [{ type: 'COMMENCER' }]);
});

function hypnotiser(t, etat = null) {
  const p = piste(10, 6, 8);
  Object.assign(p.joueurs[0], { idPersonnage: 'hypnotiste', etat });
  p.tour = partieTour('debut').tour;
  const sArreter = t.mock.fn((suite) => suite);
  const suite = pouvoir.hypnotiser(p, 'b', { gestionnaireTour: gestionnaire(), deplacement: { sArreter } });
  return { suite, sArreter };
}

test('la cible rejoint l’Hypnotiste sans gagner l’étoile ni trébucher en passant Banana', (t) => {
  const { suite } = hypnotiser(t);
  assert.deepEqual(suite.joueurs.map((j) => j.position), [10, 10, 8]);
  assert.deepEqual(suite.joueurs.map((j) => j.teleportations), [0, 1, 0]);
  assert.equal(suite.joueurs[1].points, 4);
  assert.equal(suite.joueurs[1].etat, null);
});

test('l’hypnose déclenche le pouvoir d’arrêt de la cible sur sa nouvelle case', (t) => {
  const { sArreter } = hypnotiser(t);
  assert.equal(sArreter.mock.callCount(), 1);
  const [p, id] = sArreter.mock.calls[0].arguments;
  assert.equal(id, 'b');
  assert.equal(p.joueurs[1].position, 10);
});

test('après l’hypnose seul le lancer est permis', (t) => {
  const { suite } = hypnotiser(t);
  assert.deepEqual(gestionnaire().completer(suite).tour.actions, [{ type: 'LANCER' }]);
});

test('un Hypnotiste tombé téléporte sa cible puis saute son lancer', (t) => {
  const { suite } = hypnotiser(t, 'tombe');
  assert.equal(suite.joueurs[0].etat, null);
  assert.equal(suite.joueurs[1].position, 10);
  assert.equal(suite.tour.etape, 'fin');
});

test('renoncer à l’hypnose conserve les positions et le lancer', () => {
  const p = partieTour('debut', 'hypnotiste');
  const suite = gestionnaire().passerPouvoir(p);
  assert.deepEqual(suite.joueurs, p.joueurs);
  assert.equal(suite.tour.etape, 'lancer');
});
