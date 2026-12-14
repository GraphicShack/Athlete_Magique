import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PouvoirDuelliste } from '../../src/characters/pouvoirs/pouvoir-duelliste.js';
import { Partie } from '../../src/models/partie.js';
import { piste } from '../../outils-test/piste.js';

const pouvoir = new PouvoirDuelliste();

function preparer(...positions) {
  const p = piste(...positions);
  p.joueurs[0].idPersonnage = 'duelliste';
  return p;
}

function cibles(p, bouges) {
  return pouvoir.duelsPossibles(p, p.joueurs[0], new Set(bouges));
}

for (const [cas, bouges] of [['le Duelliste rejoint la cible', ['a']], ['la cible rejoint le Duelliste', ['b']]]) {
  test(cas, () => {
    assert.deepEqual(cibles(preparer(8, 8, 2), bouges), [{ idDuelliste: 'a', idCible: 'b' }]);
  });
}

test('en rejoignant un groupe le Duelliste peut défier chaque voisin', () => {
  assert.deepEqual(cibles(preparer(8, 8, 8), ['a']), [
    { idDuelliste: 'a', idCible: 'b' }, { idDuelliste: 'a', idCible: 'c' },
  ]);
});

test('aucun duel si le pion a seulement traversé la case', () => {
  assert.deepEqual(cibles(preparer(8, 9, 2), ['b']), []);
});

test('le partage d’une case sans mouvement ne relance pas un duel', () => {
  assert.deepEqual(cibles(preparer(8, 8, 2), []), []);
});

test('seul le nouveau voisin peut être défié si le Duelliste est immobile', () => {
  assert.deepEqual(cibles(preparer(8, 8, 8), ['c']), [{ idDuelliste: 'a', idCible: 'c' }]);
});

test('un pion éliminé ne peut plus être défié', () => {
  const p = preparer(8, 8, 2);
  p.joueurs[1].etat = 'elimine';
  assert.deepEqual(cibles(p, ['a']), []);
});

for (const id of ['a', 'b']) {
  test(`le partage de case après téléportation du pion ${id} autorise un duel`, () => {
    const p = new Partie(preparer(8, 4, 2)).placer(id, id === 'a' ? 4 : 8).toJSON();
    assert.deepEqual(cibles(p, p.bouges), [{ idDuelliste: 'a', idCible: 'b' }]);
  });
}
