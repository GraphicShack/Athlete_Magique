import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Selection } from '../src/models/selection.js';
import { PERSONNAGES } from '../src/characters/personnages.js';
import { RegleInvalide } from '../src/utils/erreurs.js';
import { joueurs } from '../outils-test/preparer.js';

function creer(participants = joueurs(0, 0, 0), options = {}) {
  return Selection.creer(2, participants, 'j1', { aleatoire: () => 0.99, ...options });
}

function erreur(code) {
  return (e) => e instanceof RegleInvalide && e.code === code;
}

for (const [nombre, taille] of [[2, 6], [3, 5], [4, 6]]) {
  test(`à ${nombre} joueurs, le tirage contient ${taille} personnages distincts du catalogue`, () => {
    const participants = joueurs(...Array(nombre).fill(0));

    const { personnagesTires } = creer(participants).toJSON();

    assert.equal(personnagesTires.length, taille);
    assert.equal(new Set(personnagesTires).size, taille);
    assert.ok(personnagesTires.every((id) => PERSONNAGES.includes(id)));
  });
}

test('la sélection commence sans choix et conserve la course et le joueur local', () => {
  const selection = creer(joueurs(3, 1, 2)).toJSON();
  assert.deepEqual(selection.choix, []);
  assert.equal(selection.idMoi, 'j1');
  assert.equal(selection.idChoisit, 'j2');
  assert.deepEqual(selection.course, { numero: 2, nombreCourses: 3 });
});

test('seules les courses 1 à 3 sont permises', () => {
  const creerCourse = (n) => Selection.creer(n, joueurs(0, 0), null, { aleatoire: () => 0 });
  for (const n of [1, 2, 3]) assert.equal(creerCourse(n).toJSON().course.numero, n);
  for (const n of [0, 4, 1.5, '1']) assert.throws(() => creerCourse(n), erreur('COURSE_INVALIDE'));
});

test('la sélection exige de deux à quatre joueurs', () => {
  for (const liste of [null, [], joueurs(0), joueurs(0, 0, 0, 0, 0)]) {
    assert.throws(() => creer(liste), erreur('JOUEURS_INVALIDES'));
  }
});

test('chaque joueur doit avoir un identifiant texte non vide', () => {
  for (const joueur of [{}, { id: '' }, { id: 2 }]) {
    assert.throws(() => creer([{ id: 'j1' }, joueur]), erreur('JOUEURS_INVALIDES'));
  }
});

test('deux joueurs ne peuvent pas avoir le même identifiant', () => {
  assert.throws(() => creer([{ id: 'A' }, { id: 'A' }]), erreur('JOUEURS_INVALIDES'));
});

test('le joueur ayant le moins de points choisit en premier sans réordonner la liste fournie', () => {
  const liste = joueurs(7, 0, 4, 2);
  const avant = structuredClone(liste);

  const selection = creer(liste).toJSON();

  assert.deepEqual(selection.ordreChoix, ['j2', 'j4', 'j3', 'j1']);
  assert.deepEqual(liste, avant);
});

test('à deux joueurs le second tour de sélection inverse le premier', () => {
  assert.deepEqual(creer(joueurs(5, 2)).toJSON().ordreChoix, ['j2', 'j1', 'j1', 'j2']);
});

test('le hasard départage les égalités sans modifier la priorité des autres joueurs', () => {
  const liste = joueurs(2, 2, 6);
  const ordre = (valeur) => creer(liste, { aleatoire: () => valeur }).toJSON().ordreChoix;

  assert.deepEqual(ordre(0.99), ['j1', 'j2', 'j3']);
  assert.deepEqual(ordre(0), ['j2', 'j1', 'j3']);
});

test('à la première course le tirage peut changer le premier joueur et les personnages proposés', () => {
  const tirer = (valeur) => Selection.creer(1, joueurs(0, 0, 0), null, { aleatoire: () => valeur }).toJSON();
  const a = tirer(0);
  const b = tirer(0.99);

  assert.notEqual(a.idChoisit, b.idChoisit);
  assert.notDeepEqual([...a.personnagesTires].sort(), [...b.personnagesTires].sort());
});

test('un ordre fourni peut départager les joueurs à égalité', () => {
  const ordreJoueurs = ['j2', 'j1', 'j3'];
  assert.deepEqual(creer(joueurs(2, 2, 5), { ordreJoueurs }).toJSON().ordreChoix, ordreJoueurs);
});

test('un ordre fourni doit inclure chaque joueur exactement une fois', () => {
  for (const ordreJoueurs of [['j1', 'j2'], ['j1', 'j1', 'j3'], ['j1', 'j2', 'j4']]) {
    assert.throws(() => creer(joueurs(0, 0, 0), { ordreJoueurs }), erreur('ORDRE_INVALIDE'));
  }
});

test('un ordre fourni ne peut pas contredire le classement', () => {
  const ordreJoueurs = ['j1', 'j3', 'j2'];
  assert.throws(() => creer(joueurs(0, 1, 2), { ordreJoueurs }), erreur('ORDRE_INVALIDE'));
});

test('le choix est attribué au joueur attendu et le tour passe au suivant', () => {
  const selection = creer();
  const avant = structuredClone(selection.toJSON());
  const personnage = avant.personnagesTires[0];

  const suite = selection.choisir(personnage).toJSON();

  assert.deepEqual(suite.choix, [{ idJoueur: 'j1', idPersonnage: personnage }]);
  assert.equal(suite.idChoisit, 'j2');
  assert.deepEqual(selection.toJSON(), avant);
});

test('un joueur ne peut pas choisir à la place du joueur attendu', () => {
  const selection = creer();
  const [id] = selection.toJSON().personnagesTires;
  assert.throws(() => selection.choisir(id, 'j2'), erreur('MAUVAIS_JOUEUR'));
});

test('un personnage inconnu est refusé', () => {
  assert.throws(() => creer().choisir('inconnu'), erreur('PERSONNAGE_INVALIDE'));
});

test('un personnage du catalogue absent du tirage est refusé', () => {
  const selection = creer();
  const absent = PERSONNAGES.find((id) => !selection.toJSON().personnagesTires.includes(id));
  assert.ok(absent);
  assert.throws(() => selection.choisir(absent), erreur('PERSONNAGE_INVALIDE'));
});

test('un personnage déjà pris ne peut plus être choisi', () => {
  const selection = creer();
  const [id] = selection.toJSON().personnagesTires;
  const suite = selection.choisir(id);
  assert.throws(() => suite.choisir(id), erreur('PERSONNAGE_PRIS'));
});

test('à deux joueurs la sélection se termine après les quatre choix et refuse tout choix supplémentaire', () => {
  let selection = creer(joueurs(0, 1));
  const tirage = selection.toJSON().personnagesTires;
  const ordre = ['j1', 'j2', 'j2', 'j1'];

  for (const [i, joueur] of ordre.entries()) selection = selection.choisir(tirage[i], joueur);

  assert.equal(selection.toJSON().idChoisit, null);
  assert.deepEqual(selection.toJSON().choix.map((c) => c.idJoueur), ordre);
  assert.throws(() => selection.choisir(tirage[4]), erreur('SELECTION_TERMINEE'));
});
