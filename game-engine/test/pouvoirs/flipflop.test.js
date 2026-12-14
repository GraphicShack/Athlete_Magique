import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PouvoirFlipflop } from '../../src/characters/pouvoirs/pouvoir-flipflop.js';
import { piste } from '../../outils-test/piste.js';
import { gestionnaire, partieTour } from '../../outils-test/tour.js';

const pouvoir = new PouvoirFlipflop();

test('Flip Flop peut lancer le dé ou échanger avec une cible autorisée', () => {
  assert.deepEqual(pouvoir.actionsLancer({ de: { lancers: 0 }, cibles: ['b'] }), [
    { type: 'LANCER' }, { type: 'ECHANGER', ciblesPossibles: ['b'] },
  ]);
});

test('sans cible seul le lancer reste disponible', () => {
  assert.deepEqual(pouvoir.actionsLancer({ de: { lancers: 0 }, cibles: [] }), [{ type: 'LANCER' }]);
});

test('le lancer exclut tout échange ultérieur', () => {
  assert.equal(pouvoir.actionsLancer({ de: { lancers: 1 }, cibles: ['c'] }), null);
});

test('les pions arrivés ou éliminés ne peuvent pas être échangés', () => {
  const p = partieTour('lancer', 'flipflop');
  p.joueurs[1].position = 31;
  p.joueurs[2].etat = 'elimine';
  assert.deepEqual(gestionnaire().completer(p).tour.actions, [{ type: 'LANCER' }]);
});

function echanger(t) {
  const p = piste(7, 10, 8);
  p.joueurs[0].idPersonnage = 'flipflop';
  p.tour.etape = 'lancer';
  const avant = structuredClone(p);
  const sArreter = t.mock.fn((suite) => suite);
  const suite = pouvoir.echanger(p, 'b', { deplacement: { sArreter } });
  assert.deepEqual(p, avant);
  return { suite, sArreter };
}

test('Flip Flop téléporte les deux pions sans activer le rocher, l’étoile ni Banana', (t) => {
  const { suite } = echanger(t);
  assert.deepEqual(suite.joueurs.map((j) => j.position), [10, 7, 8]);
  assert.deepEqual(suite.joueurs.map((j) => j.teleportations), [1, 1, 0]);
  assert.deepEqual(suite.joueurs.map((j) => j.etat), [null, null, null]);
  assert.equal(suite.joueurs[0].points, 4);
  assert.equal(suite.tour.etape, 'fin');
});

test('l’arrêt de la cible est résolu une seule fois après les deux téléportations', (t) => {
  const { sArreter } = echanger(t);
  assert.equal(sArreter.mock.callCount(), 1);
  const [p, id] = sArreter.mock.calls[0].arguments;
  assert.equal(id, 'b');
  assert.deepEqual(p.joueurs.map((j) => j.position), [10, 7, 8]);
});
