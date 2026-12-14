import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PouvoirMagicien } from '../../src/characters/pouvoirs/pouvoir-magicien.js';
import { gestionnaire, partieTour } from '../../outils-test/tour.js';

const pouvoir = new PouvoirMagicien();

test('aucune relance avant le premier lancer', () => {
  assert.equal(pouvoir.actionsLancer({ de: { lancers: 0 } }), null);
});

for (const lancers of [1, 2]) {
  test(`après ${lancers} lancer(s), le Magicien peut garder ou relancer le dé`, () => {
    assert.deepEqual(pouvoir.actionsLancer({ de: { lancers } }), [
      { type: 'RELANCER', relance: lancers, relancesMax: 2 }, { type: 'GARDER' },
    ]);
  });

  test(`garder le résultat après ${lancers} lancer(s) fixe les cases sans nouveau tirage`, () => {
    const p = partieTour('lancer', 'magicien');
    p.tour.de = { lancers, valeur: 3 };
    const suite = gestionnaire().garder(p);
    assert.deepEqual(suite.tour.de, p.tour.de);
    assert.equal(suite.tour.cases, 3);
    assert.equal(suite.tour.etape, 'deplacement');
  });
}

test('la première relance remplace même un résultat supérieur', () => {
  const p = partieTour('lancer', 'magicien');
  p.tour.de = { lancers: 1, valeur: 6 };
  const suite = gestionnaire().lancer(p, () => 0);
  assert.deepEqual(suite.tour.de, { lancers: 2, valeur: 1 });
  assert.equal(suite.tour.cases, null);
});

test('la seconde relance impose le dernier résultat et interdit toute autre relance', () => {
  const p = partieTour('lancer', 'magicien');
  p.tour.de = { lancers: 2, valeur: 5 };
  const g = gestionnaire();
  const suite = g.completer(g.lancer(p, () => 0.2));

  assert.deepEqual(suite.tour.de, { lancers: 3, valeur: 2 });
  assert.equal(suite.tour.cases, 2);
  assert.deepEqual(suite.tour.actions, [{ type: 'AVANCER' }]);
  assert.throws(() => g.jouerAction(suite, 'RELANCER'), { code: 'ACTION_INTERDITE' });
});
