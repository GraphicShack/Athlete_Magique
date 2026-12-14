import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tirerIndice, lancerUnDe, melanger } from '../src/utils/aleatoire.js';
import { sequence } from '../outils-test/preparer.js';

test('le tirage inclut le premier et le dernier indice', () => {
  const tirer = sequence(0, 1 - Number.EPSILON);
  assert.equal(tirerIndice(5, tirer), 0);
  assert.equal(tirerIndice(5, tirer), 4);
});

test('le dé donne les six faces dans leurs intervalles respectifs', () => {
  const tirer = sequence(0, 0.2, 0.4, 0.5, 0.7, 0.999);
  assert.deepEqual(Array.from({ length: 6 }, () => lancerUnDe(tirer)), [1, 2, 3, 4, 5, 6]);
});

test('le tirage exige une taille entière strictement positive', () => {
  for (const taille of [0, -1, 1.5, NaN, Infinity]) {
    assert.throws(() => tirerIndice(taille, () => 0), RangeError);
  }
});

test('la source aléatoire doit retourner un nombre fini entre 0 inclus et 1 exclu', () => {
  for (const valeur of [-0.1, 1, 1.1, Infinity, -Infinity, NaN, '0']) {
    assert.throws(() => tirerIndice(3, () => valeur), RangeError);
  }
});

test('le mélange conserve les éléments et laisse la liste originale intacte', () => {
  const liste = Object.freeze(['A', 'B', 'B', 'C']);
  const resultat = melanger(liste, sequence(0, 0.5, 0));
  assert.notDeepEqual(resultat, liste);
  assert.deepEqual([...resultat].sort(), liste);
});

test('les mêmes tirages reproduisent le même mélange', () => {
  const liste = [1, 2, 3, 4];
  const melange = () => melanger(liste, sequence(0.5, 0, 0.75));
  assert.deepEqual(melange(), melange());
});

test('une liste vide ou à un seul élément ne nécessite aucun tirage', () => {
  assert.deepEqual(melanger([], sequence()), []);
  assert.deepEqual(melanger([1], sequence()), [1]);
});
