import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FabriqueCourse, tirerRochers, validerRochers } from '../src/factories/fabrique-course.js';
import { joueurs } from '../outils-test/preparer.js';

test('les tirages placent trois rochers distincts entre 5 et 25 en évitant les étoiles', () => {
  const positions = new Set();
  for (let i = 0; i < 19; i++) {
    const rochers = tirerRochers(() => i / 19);
    assert.equal(rochers.length, 3);
    assert.equal(new Set(rochers).size, 3);
    for (const n of rochers) {
      assert.ok(Number.isInteger(n) && n >= 5 && n <= 25);
      assert.ok(n !== 10 && n !== 20);
      positions.add(n);
    }
  }
  assert.ok(positions.size > 3);
});

test('les positions limites 5 et 25 sont acceptées', () => {
  assert.doesNotThrow(() => validerRochers([25, 5, 15]));
});

for (const [cas, rochers] of [
  ['un nombre insuffisant', [5, 6]], ['un rocher de trop', [5, 6, 7, 8]],
  ['une position répétée', [6, 6, 7]], ['une position avant 5', [4, 6, 7]],
  ['une position après 25', [6, 7, 26]], ['la première étoile', [6, 7, 10]],
  ['la deuxième étoile', [6, 7, 20]], ['une position fractionnaire', [6, 7, 8.5]],
]) {
  test(`le placement des rochers refuse ${cas}`, () => {
    assert.throws(() => validerRochers(rochers), { code: 'ROCHERS_INVALIDES' });
  });
}

test('la course copie les positions imposées sans modifier le tableau fourni', () => {
  const rochers = Object.freeze([5, 11, 25]);
  const choix = ['banana', 'lievre', 'magicien'].map((idPersonnage, i) => ({
    idJoueur: `j${i + 1}`, idPersonnage,
  }));

  const partie = new FabriqueCourse().creer(1, joueurs(0, 0, 0), choix, null,
    { rochers, aleatoire: () => 0 });

  assert.deepEqual(partie.rochers, rochers);
  assert.notEqual(partie.rochers, rochers);
});
