import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Partie } from '../src/models/partie.js';
import { piste, resolveur } from '../outils-test/piste.js';

for (const [depart, pas] of [[8, 2], [17, 3], [11, -1]]) {
  test(`de ${depart} à ${depart + pas}, l’étoile ajoute un point au total et au compteur d’étoiles`, () => {
    const partie = piste(depart, 3, 4);
    partie.joueurs[0].etoiles = 1;

    const suite = resolveur().deplacer(partie, 'a', pas);

    assert.equal(suite.joueurs[0].points, 5);
    assert.equal(suite.joueurs[0].etoiles, 2);
    assert.equal(suite.joueurs[0].pointsCourse, 0);
    assert.equal(suite.joueurs[1].points, 4);
  });
}

for (const [depart, pas] of [[5, 2], [14, -2]]) {
  test(`de ${depart} à ${depart + pas}, le pion trébuche sur un rocher`, () => {
    const suite = resolveur().deplacer(piste(depart, 3, 4), 'a', pas);
    assert.equal(suite.joueurs[0].etat, 'tombe');
    assert.deepEqual(suite.journal.at(-1).cause, { genre: 'case', id: 'rocher' });
  });
}

for (const [cas, depart, pas] of [
  ['passer sur une étoile', 9, 2], ['passer sur un rocher', 6, 2], ['avancer sur une case ordinaire', 2, 1],
]) {
  test(`${cas} ne rapporte aucun point et ne provoque aucune chute`, () => {
    const suite = resolveur().deplacer(piste(depart, 15, 16), 'a', pas);
    const pion = suite.joueurs[0];
    assert.equal(pion.position, depart + pas);
    assert.deepEqual([pion.points, pion.etoiles, pion.etat], [4, 0, null]);
  });
}

for (const position of [7, 10]) {
  test(`une téléportation à la case ${position} déclenche uniquement le pouvoir d’arrêt`, (t) => {
    const apresArret = t.mock.fn((p) => p);
    const moteur = resolveur({ apresArret, apresDeplacement: () => assert.fail('Déplacement inattendu') });
    const partie = new Partie(piste(2, 4, 5)).placer('a', position).toJSON();

    const suite = moteur.sArreter(partie, 'a');

    const pion = suite.joueurs[0];
    assert.equal(pion.position, position);
    assert.equal(pion.teleportations, 1);
    assert.deepEqual([pion.points, pion.etoiles, pion.etat], [4, 0, null]);
    assert.equal(apresArret.mock.callCount(), 1);
    assert.equal(apresArret.mock.calls[0].arguments[1].id, 'a');
  });
}
