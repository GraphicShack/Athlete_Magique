import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CalculateurClassement } from '../src/engine/calculateur-classement.js';
import { bilan, deuxProprietaires } from '../outils-test/classement.js';

const calcul = new CalculateurClassement();

test('le classement trie les totaux décroissants sans réordonner les pions de la partie', () => {
  const p = bilan();
  const avant = structuredClone(p);
  const resultat = calcul.classementFinal(p);
  assert.deepEqual(resultat.joueurs.map((j) => [j.id, j.total, j.rang]), [
    ['a', 9, 1], ['c', 7, 2], ['b', 6, 3],
  ]);
  assert.deepEqual(p, avant);
});

test('les points priment sur le nombre de victoires', () => {
  const p = bilan();
  p.joueurs[2].victoires = 2;
  const resultat = calcul.classementFinal(p);
  assert.deepEqual(resultat.gagnants, ['a']);
  assert.equal(resultat.exAequo, false);
});

test('à points égaux les victoires départagent les joueurs', () => {
  const p = bilan();
  Object.assign(p.joueurs[2], { points: 9, victoires: 2 });
  const resultat = calcul.classementFinal(p);
  assert.deepEqual(resultat.gagnants, ['c']);
  assert.equal(resultat.exAequo, false);
  assert.deepEqual(resultat.joueurs.map((j) => j.rang), [1, 2, 3]);
});

test('deux gagnants à égalité parfaite partagent le premier rang et le suivant est troisième', () => {
  const p = bilan();
  Object.assign(p.joueurs[2], { points: 9, victoires: 1 });
  const resultat = calcul.classementFinal(p);
  assert.equal(resultat.exAequo, true);
  assert.deepEqual(resultat.gagnants.sort(), ['a', 'c']);
  assert.deepEqual(resultat.joueurs.map((j) => j.rang), [1, 1, 3]);
});

test('une égalité au deuxième rang ne crée pas de gagnant supplémentaire', () => {
  const p = bilan();
  p.joueurs[1].points = 7;
  const resultat = calcul.classementFinal(p);
  assert.deepEqual(resultat.joueurs.map((j) => j.rang), [1, 2, 2]);
  assert.deepEqual(resultat.gagnants, ['a']);
  assert.equal(resultat.exAequo, false);
});

test('un pion seul conserve son personnage et ses étoiles sans les ajouter une seconde fois', () => {
  const joueur = calcul.regrouperJoueurs(bilan()).find((j) => j.id === 'c');
  assert.equal(joueur.idPersonnage, 'banana');
  assert.equal(joueur.etoiles, 1);
  assert.equal(joueur.total, 7);
  assert.equal(joueur.place, null);
});

test('les quatre pions donnent deux totaux et deux nombres de victoires non doublés', () => {
  const joueurs = calcul.regrouperJoueurs(deuxProprietaires());
  assert.deepEqual(joueurs.map((j) => [j.id, j.points, j.total, j.victoires]), [
    ['A', 12, 12, 1], ['B', 7, 7, 1],
  ]);
});

test('le bilan additionne les primes et étoiles des pions et conserve les deux places', () => {
  const [a, b] = calcul.regrouperJoueurs(deuxProprietaires());
  assert.deepEqual(a.personnages, ['centaure', 'banana']);
  assert.equal(a.idPersonnage, null);
  assert.deepEqual(a.places, [1, 2]);
  assert.equal(a.place, 1);
  assert.equal(a.pointsCourse, 6);
  assert.equal(a.etoiles, 3);
  assert.deepEqual(b.places, []);
});
