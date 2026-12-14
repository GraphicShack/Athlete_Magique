import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gestionnaireDuel, paire, situation, enAttente } from '../outils-test/duel.js';

test('le premier duel identifie les adversaires et attend leur résultat', () => {
  const partie = situation();
  const avant = structuredClone(partie);

  const suite = gestionnaireDuel().proposerDuels(partie);

  assert.deepEqual(suite.duel, { id: 'd1', ...paire('b'), valeurs: null, gagnant: null });
  assert.equal(suite.nombreDuels, 1);
  assert.deepEqual(suite.bouges, []);
  assert.deepEqual(partie, avant);
});

test('le Duelliste rejoint deux adversaires et le second attend son tour', () => {
  const p = situation(8, 8);
  p.bouges = ['a'];
  const suite = gestionnaireDuel().proposerDuels(p);
  assert.equal(suite.duel.idCible, 'b');
  assert.deepEqual(suite.duelsEnAttente, [paire('c')]);
});

test('une paire déjà en attente conserve sa priorité sans doublon', () => {
  const p = situation(8, 8);
  p.bouges = ['a'];
  p.duelsEnAttente = [paire('c')];

  const suite = gestionnaireDuel().proposerDuels(p);

  assert.equal(suite.duel.idCible, 'c');
  assert.deepEqual(suite.duelsEnAttente, [paire('b')]);
});

for (const [cas, changement] of [
  ['éloignée', { position: 9 }], ['éliminée', { etat: 'elimine' }], ['arrivée', { position: 31 }],
]) {
  test(`la file ignore une cible ${cas} sans consommer un numéro de duel`, () => {
    const p = situation(8, 8);
    Object.assign(p.joueurs[1], changement);
    p.duelsEnAttente = [paire('b'), paire('c')];
    p.nombreDuels = 3;

    const suite = gestionnaireDuel().ouvrirProchain(p);

    assert.equal(suite.duel.id, 'd4');
    assert.equal(suite.duel.idCible, 'c');
    assert.deepEqual(suite.duelsEnAttente, []);
  });
}

test('un Duelliste éliminé ne peut plus ouvrir de duel en attente', () => {
  const p = situation();
  p.joueurs[0].etat = 'elimine';
  p.duelsEnAttente = [paire('b')];
  const suite = gestionnaireDuel().ouvrirProchain(p);
  assert.equal(suite.duel, null);
  assert.deepEqual(suite.duelsEnAttente, []);
});

test('une nouvelle proposition ne remplace pas un duel actif', () => {
  const p = enAttente(8, 8);
  p.bouges = ['c'];
  const avant = structuredClone(p);
  assert.deepEqual(gestionnaireDuel().proposerDuels(p), avant);
});

test('la fin de course annule le duel et vide la file', () => {
  const p = enAttente(8, 8);
  p.finie = true;
  p.duelsEnAttente = [paire('c')];
  const suite = gestionnaireDuel().ouvrirProchain(p);
  assert.equal(suite.duel, null);
  assert.deepEqual(suite.duelsEnAttente, []);
});
