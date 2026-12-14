import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PouvoirBanana } from '../../src/characters/pouvoirs/pouvoir-banana.js';
import { Partie } from '../../src/models/partie.js';
import { piste, resolveur } from '../../outils-test/piste.js';

const pouvoir = new PouvoirBanana();

test('Banana fait trébucher le pion qui vient de le dépasser à sa position finale', (t) => {
  const partie = piste(11, 3, 8);
  const trebucher = t.mock.fn((p) => ({ ...p, chute: true }));

  const suite = pouvoir.apresDeplacement(partie, partie.joueurs[2],
    { id: 'a', depasses: ['b', 'c'] }, { deplacement: { trebucher } });

  assert.equal(trebucher.mock.callCount(), 1);
  assert.deepEqual(trebucher.mock.calls[0].arguments, [partie, 'a', { genre: 'pouvoir', id: 'banana' }]);
  assert.equal(suite.chute, true);
});

for (const [cas, depart, pas] of [
  ['rejoindre Banana', 5, 3], ['partir de sa case', 8, 3],
  ['reculer derrière Banana', 9, -3], ['rester derrière Banana', 4, 2],
]) {
  test(`${cas} ne provoque pas de chute`, () => {
    const partie = piste(depart, 1, 8);
    const suite = moteurBanana().deplacer(partie, 'a', pas);
    assert.equal(suite.joueurs[0].position, depart + pas);
    assert.equal(suite.joueurs[0].etat, null);
  });
}

test('le déplacement de Banana ne fait pas trébucher les pions qu’il dépasse', () => {
  const suite = moteurBanana().deplacer(piste(5, 6, 4), 'c', 5);
  assert.deepEqual(suite.joueurs.map((p) => p.etat), [null, null, null]);
});

test('une téléportation au-delà de Banana ne déclenche pas son pouvoir', () => {
  const partie = new Partie(piste(3, 2, 8)).placer('a', 11).toJSON();
  const suite = moteurBanana().sArreter(partie, 'a');
  assert.equal(suite.joueurs[0].etat, null);
});

function moteurBanana() {
  return resolveur({
    apresDeplacement: (p, pion, mouvement, services) => pion.idPersonnage === 'banana'
      ? pouvoir.apresDeplacement(p, pion, mouvement, services) : p,
  });
}
