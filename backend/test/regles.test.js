// Tests : pions, sélection, classement.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerPions } from '../src/services/partie/Pion.js';
import { Selection } from '../src/services/partie/Selection.js';
import { Classement } from '../src/services/partie/Classement.js';
import { ErreurJeu } from '../src/services/erreurs/ErreurJeu.js';

const membres = (...noms) => noms.map((nom, rang) => ({ id: `j${rang + 1}`, nom }));

test('à 3 ou 4 joueurs : 1 pion par joueur, avec le même id', () => {
  const pions = creerPions(membres('Félix', 'Angie', 'Alec'));
  assert.deepEqual(
    pions.map(({ id, nom, numero }) => [id, nom, numero]),
    [['j1', 'Félix', 1], ['j2', 'Angie', 2], ['j3', 'Alec', 3]]
  );
});

test('à 2 joueurs : 2 pions par joueur, 4 couleurs différentes', () => {
  const pions = creerPions(membres('Félix', 'Angie'));
  assert.deepEqual(
    pions.map(({ id, idMembre, nom, numero }) => [id, idMembre, nom, numero]),
    [
      ['j1-1', 'j1', 'Félix (1)', 1],
      ['j2-1', 'j2', 'Angie (1)', 2],
      ['j1-2', 'j1', 'Félix (2)', 3],
      ['j2-2', 'j2', 'Angie (2)', 4],
    ]
  );
});

for (const [nombre, attendus] of [[2, 6], [3, 5], [4, 6]]) {
  test(`sélection à ${nombre} joueurs : ${attendus} personnages distincts pour les pions`, () => {
    const joueurs = membres(...['Alec', 'Zoé', 'Max', 'Angie'].slice(0, nombre));
    const pions = creerPions(joueurs);
    const selection = Selection.preparer({
      ordreMembres: joueurs.map(({ id }) => id),
      pionsDe: (id) => pions.filter(({ idMembre }) => idMembre === id),
      tirer: () => 0.5,
    });

    assert.equal(selection.personnagesTires.length, attendus);
    assert.equal(new Set(selection.personnagesTires).size, attendus);
  });
}

test("sélection à 2 joueurs : aller, puis retour dans l'ordre inverse", () => {
  const pions = creerPions(membres('Félix', 'Angie'));
  const pionsDe = (id) => pions.filter(({ idMembre }) => idMembre === id);
  // Angie est moins bien classée : elle choisit en premier.
  const ordre = Selection.ordreDeChoix(['j2', 'j1'], pionsDe).map(({ id }) => id);
  assert.deepEqual(ordre, ['j2-1', 'j1-1', 'j1-2', 'j2-2']);
});

test('sélection : chacun son tour, pis un personnage pris ne peut pas être repris', () => {
  const pions = creerPions(membres('A', 'B', 'C'));
  const selection = new Selection({ ordre: pions, personnagesTires: ['banana', 'lievre', 'centaure', 'bouche', 'magicien'] });

  assert.equal(selection.idChoisit, 'j1');
  selection.choisir('banana');
  assert.equal(selection.idChoisit, 'j2');
  assert.throws(() => selection.choisir('banana'), { code: 'PERSONNAGE_PRIS' });
  assert.throws(() => selection.choisir('duelliste'), { code: 'DONNEES_INVALIDES' }); // pas tiré
  selection.choisir('lievre');
  selection.choisir('centaure');
  assert.equal(selection.estTerminee, true);
  assert.deepEqual(selection.personnagesLibres, ['bouche', 'magicien']);
  assert.throws(() => selection.choisir('bouche'), ErreurJeu);
});

test('classement : les 2 pions d’un joueur rapportent au même total', () => {
  const classement = new Classement(['j1', 'j2']);
  const proprietaire = (idPion) => idPion.split('-')[0];
  classement.enregistrerCourse(
    [
      { idPion: 'j1-1', place: 1, pointsCourse: 3, etoiles: 1 },
      { idPion: 'j1-2', place: null, pointsCourse: 0, etoiles: 1 },
      { idPion: 'j2-1', place: 2, pointsCourse: 1, etoiles: 0 },
      { idPion: 'j2-2', place: null, pointsCourse: 0, etoiles: 0 },
    ],
    proprietaire
  );
  assert.equal(classement.pointsDe('j1'), 5);
  assert.equal(classement.victoiresDe('j1'), 1);
  assert.equal(classement.pointsDe('j2'), 1);
});

test('classement : égalité de points → le plus de 1res places passe devant ; sinon même rang', () => {
  const classement = new Classement(['j1', 'j2', 'j3']);
  const soi = (id) => id;
  classement.enregistrerCourse(
    [
      { idPion: 'j1', place: 1, pointsCourse: 3, etoiles: 0 },
      { idPion: 'j2', place: null, pointsCourse: 0, etoiles: 3 },
      { idPion: 'j3', place: null, pointsCourse: 0, etoiles: 3 },
    ],
    soi
  );
  assert.equal(classement.rangDe('j1'), 1); // 3 points, 1 victoire
  assert.equal(classement.rangDe('j2'), 2); // 3 points, 0 victoire
  assert.equal(classement.rangDe('j3'), 2); // pareil que j2 : même rang
  assert.deepEqual(classement.ordreRang().slice(0, 1), ['j1']);
});

test('classement : le moins de points choisit en premier', () => {
  const classement = new Classement(['j1', 'j2', 'j3']);
  classement.enregistrerCourse(
    [
      { idPion: 'j1', place: 1, pointsCourse: 3, etoiles: 0 },
      { idPion: 'j2', place: 2, pointsCourse: 1, etoiles: 0 },
      { idPion: 'j3', place: null, pointsCourse: 0, etoiles: 0 },
    ],
    (id) => id
  );
  assert.deepEqual(classement.ordrePoints(), ['j3', 'j2', 'j1']);
});

test('le tirage départage les ex æquo sans changer la priorité du dernier au classement', () => {
  function ordreAvec(tirer) {
    const classement = new Classement(['j1', 'j2', 'j3'], { tirer });
    classement.enregistrerCourse([
      { idPion: 'j1', place: 2, pointsCourse: 1, etoiles: 0 },
      { idPion: 'j2', place: null, pointsCourse: 0, etoiles: 1 },
      { idPion: 'j3', place: null, pointsCourse: 0, etoiles: 0 },
    ], (id) => id);
    return classement.ordrePoints();
  }

  const premier = ordreAvec(() => 0);
  const second = ordreAvec(() => 0.99);
  assert.equal(premier[0], 'j3');
  assert.equal(second[0], 'j3');
  assert.deepEqual(premier.slice(1).sort(), ['j1', 'j2']);
  assert.deepEqual(second.slice(1), premier.slice(1).reverse());
});
