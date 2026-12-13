// Adaptation entre l’API du moteur et les demandes du serveur.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RegleInvalide } from '@athlete-magique/game-engine';
import { MoteurCourseJeu } from '../src/adaptateurs/MoteurCourseJeu.js';

function preparerAdaptateur(t, changements = {}) {
  const pions = ['j1-1', 'j2-1', 'j1-2', 'j2-2'].map((id) => ({ id, idJoueur: id.split('-')[0] }));
  const choix = ['banana', 'lievre', 'duelliste', 'magicien'].map((idPersonnage, i) => ({
    idJoueur: pions[i].id, idPersonnage,
  }));
  const etat = {
    idActif: 'j2-1', tour: { numero: 1 }, journal: [],
    joueurs: pions.map(({ id }, i) => ({ id, idPersonnage: choix[i].idPersonnage, position: 0 })),
    ...changements,
  };
  const moteur = {
    creerCourse: t.mock.fn(() => etat),
    jouerAction: t.mock.fn((avant) => ({ ...avant, idActif: 'j1-2' })),
    jouerReponseDuel: t.mock.fn((avant) => ({ ...avant, duel: null })),
    jouerFinDuel: t.mock.fn((avant) => ({ ...avant, duel: null })),
  };
  const adaptateur = new MoteurCourseJeu({ numero: 2, pions, choix }, moteur);
  return { adaptateur, moteur, pions, choix };
}

test('le moteur reçoit le numéro, les pions et les personnages choisis', (t) => {
  const { moteur, pions, choix } = preparerAdaptateur(t);
  assert.equal(moteur.creerCourse.mock.callCount(), 1);
  assert.deepEqual(moteur.creerCourse.mock.calls[0].arguments, [2, pions, choix]);
});

test('les quatre pions retrouvent leurs deux propriétaires', (t) => {
  const { adaptateur } = preparerAdaptateur(t);
  assert.deepEqual(adaptateur.etat().joueurs.map((j) => [j.id, j.idJoueur]), [
    ['j1-1', 'j1'], ['j2-1', 'j2'], ['j1-2', 'j1'], ['j2-2', 'j2'],
  ]);
});

const duel = { idDuelliste: 'j1-2' };
const duelResolu = { ...duel, valeurs: [3, 5] };
for (const [etat, attente] of [
  [{}, { genre: 'action', idPion: 'j2-1' }],
  [{ duel }, { genre: 'duel', idPion: 'j1-2' }],
  [{ duel: duelResolu }, { genre: 'finDuel' }],
  [{ finie: true, duel: duelResolu }, { genre: 'fin' }],
]) {
  test(`attente du serveur : ${attente.genre}`, (t) => {
    const { adaptateur } = preparerAdaptateur(t, etat);
    assert.deepEqual(adaptateur.attente(), attente);
  });
}

test('un autre pion ne peut pas agir à la place du pion actif', (t) => {
  const { adaptateur, moteur } = preparerAdaptateur(t);
  assert.throws(() => adaptateur.jouerAction('j2-2', 'AVANCER'), { code: 'PAS_MAINTENANT' });
  assert.equal(moteur.jouerAction.mock.callCount(), 0);
});

test('une action transmet la cible et remplace l’état de la course', (t) => {
  const { adaptateur, moteur } = preparerAdaptateur(t);
  adaptateur.jouerAction('j2-1', 'ECHANGER', 'j1-1');

  const [avant, type, cible] = moteur.jouerAction.mock.calls[0].arguments;
  assert.equal(avant.idActif, 'j2-1');
  assert.equal(type, 'ECHANGER');
  assert.equal(cible, 'j1-1');
  assert.equal(adaptateur.etat().idActif, 'j1-2');
});

test('seul le duelliste peut répondre, même pendant le tour d’un autre pion', (t) => {
  const { adaptateur, moteur } = preparerAdaptateur(t, { duel });
  assert.throws(() => adaptateur.repondreDuel('j2-1', true), { code: 'PAS_MAINTENANT' });
  adaptateur.repondreDuel('j1-2', false);

  assert.equal(moteur.jouerReponseDuel.mock.callCount(), 1);
  assert.equal(moteur.jouerReponseDuel.mock.calls[0].arguments[1], false);
  assert.deepEqual(adaptateur.attente(), { genre: 'action', idPion: 'j2-1' });
});

test('un duel résolu ne peut être clôturé qu’une fois', (t) => {
  const { adaptateur, moteur } = preparerAdaptateur(t, { duel: duelResolu });
  adaptateur.terminerDuel();

  assert.equal(adaptateur.etat().duel, null);
  assert.throws(() => adaptateur.terminerDuel(), { code: 'PAS_MAINTENANT' });
  assert.equal(moteur.jouerFinDuel.mock.callCount(), 1);
});

test('une règle invalide devient ACTION_REFUSEE et laisse le tour intact', (t) => {
  const { adaptateur, moteur } = preparerAdaptateur(t);
  moteur.jouerAction = () => { throw new RegleInvalide('Cible invalide'); };
  const avant = adaptateur.etat();

  assert.throws(() => adaptateur.jouerAction('j2-1', 'ECHANGER'), {
    code: 'ACTION_REFUSEE', message: 'Cible invalide',
  });
  assert.deepEqual(adaptateur.etat(), avant);
});

test('une erreur inattendue du moteur est propagée telle quelle', (t) => {
  const { adaptateur, moteur } = preparerAdaptateur(t);
  const erreur = new Error('Erreur du moteur');
  moteur.jouerAction = () => { throw erreur; };
  assert.throws(() => adaptateur.jouerAction('j2-1', 'AVANCER'), (cause) => cause === erreur);
});

test('modifier la vue reçue ne modifie ni les pions ni le journal du moteur', (t) => {
  const { adaptateur } = preparerAdaptateur(t);
  const vue = adaptateur.etat();
  vue.joueurs[0].position = 20;
  vue.journal.push('Événement inventé');

  assert.equal(adaptateur.etat().joueurs[0].position, 0);
  assert.deepEqual(adaptateur.etat().journal, []);
});

test('les résultats conservent les points et les étoiles de chaque pion', (t) => {
  const { adaptateur } = preparerAdaptateur(t, {
    finie: true,
    joueurs: [
      { id: 'j1-1', idPersonnage: 'banana', place: 1, pointsCourse: 4, etoiles: 2, position: 30 },
      { id: 'j1-2', idPersonnage: 'duelliste', place: null, pointsCourse: 0, etoiles: 1, position: 12 },
    ],
  });
  assert.deepEqual(adaptateur.resultats(), [
    { idPion: 'j1-1', idPersonnage: 'banana', place: 1, pointsCourse: 4, etoiles: 2 },
    { idPion: 'j1-2', idPersonnage: 'duelliste', place: null, pointsCourse: 0, etoiles: 1 },
  ]);
});
