// Coordination des phases, contrôle des pions et fin du championnat.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Partie } from '../src/services/partie/Partie.js';
import { PhaseSelection } from '../src/services/partie/phases/PhaseSelection.js';
import { lireTransitionSelection } from './outils/FaussePartie.js';
import { HorlogeManuelle } from './outils/HorlogeManuelle.js';

function preparerPartie(t) {
  const membres = [
    { id: 'j1', nom: 'Alec', hote: true, bot: false, estAuto: false, deconnecte: false, type: 'compte', userId: 8 },
    { id: 'j2', nom: 'Zoé', bot: false, estAuto: false, deconnecte: false, guestSessionId: 'invite-zoe' },
  ];
  const horloge = new HorlogeManuelle();
  const observateur = {
    statutChange: t.mock.fn(),
    resultatFinal: t.mock.fn(),
    retourAuSalon: t.mock.fn(),
  };
  const partie = new Partie({ membres, horloge, observateur, tirer: () => 0 });
  return { partie, horloge, observateur, membres };
}

function faussePhase(t) {
  return {
    statut: 'course',
    entrer: t.mock.fn(),
    signaler: t.mock.fn(),
    planifierSuite: t.mock.fn(),
    jouerAction: t.mock.fn(),
  };
}

test('démarrer demande la phase de sélection de la première course', (t) => {
  const { partie } = preparerPartie(t);
  const changer = t.mock.method(partie, 'changerPhase', () => {});

  partie.demarrer();

  assert.equal(changer.mock.callCount(), 1);
  const [phase] = changer.mock.calls[0].arguments;
  assert.ok(phase instanceof PhaseSelection);
  assert.equal(phase.partie, partie);
  const { numero, ordre } = lireTransitionSelection(t, phase);
  assert.equal(numero, 1);
  assert.deepEqual([...ordre].sort(), ['j1', 'j2']);
});

test('chaque membre retrouve ses deux pions et leur propriétaire', (t) => {
  const { partie } = preparerPartie(t);
  const pions = partie.pionsDe('j2');

  assert.deepEqual(pions.map((pion) => pion.id), ['j2-1', 'j2-2']);
  assert.equal(partie.pion('j2-2'), pions[1]);
  assert.equal(partie.pion('inconnu'), undefined);
  assert.deepEqual(partie.vuePion(pions[1]), {
    id: 'j2-2', idJoueur: 'j2', numero: 4, nom: 'Zoé (2)', bot: false, deconnecte: false,
  });
});

test('les deux pions du membre sont autorisés, ceux de l’autre membre sont refusés', (t) => {
  const { partie } = preparerPartie(t);
  for (const id of ['j1-1', 'j1-2']) {
    assert.doesNotThrow(() => partie.verifierTour(id, 'j1'));
  }
  for (const id of ['j2-1', 'inconnu', null]) {
    assert.throws(() => partie.verifierTour(id, 'j1', 'Tour refusé'), { code: 'PAS_TON_TOUR' });
  }
});

test('idMoi privilégie mon pion actif, sinon mon premier pion', (t) => {
  const { partie } = preparerPartie(t);
  assert.equal(partie.getIdMoi('j1', 'j1-2'), 'j1-2');
  assert.equal(partie.getIdMoi('j2', 'j1-2'), 'j2-1');
  assert.equal(partie.getIdMoi('inconnu', 'j1-2'), null);
});

test('la phase envoie ses données avant le changement de statut, puis planifie la suite', (t) => {
  const { partie, observateur } = preparerPartie(t);
  const appels = [];
  observateur.statutChange = () => appels.push(partie.statut);
  partie.changerPhase({
    statut: 'selection',
    entrer: () => appels.push('entrée'),
    signaler: () => appels.push('données'),
    planifierSuite: () => appels.push('suite'),
  });

  assert.deepEqual(appels, ['entrée', 'données', 'selection', 'suite']);
});

test('une action est transmise à la phase active puis la vue est actualisée', (t) => {
  const { partie } = preparerPartie(t);
  const phase = faussePhase(t);
  partie.changerPhase(phase);

  partie.jouerAction('j1', 'ECHANGER', 'j2-1');

  assert.deepEqual(phase.jouerAction.mock.calls[0].arguments, ['j1', 'ECHANGER', 'j2-1']);
  assert.equal(phase.signaler.mock.callCount(), 2);
  assert.equal(phase.planifierSuite.mock.callCount(), 2);
});

test('une transition pendant une action ne relance pas l’ancienne phase', (t) => {
  const { partie } = preparerPartie(t);
  const avant = faussePhase(t);
  const apres = faussePhase(t);
  avant.jouerAction = () => partie.changerPhase(apres);
  partie.changerPhase(avant);

  partie.jouerAction('j1', 'AVANCER');

  for (const phase of [avant, apres]) {
    assert.equal(phase.signaler.mock.callCount(), 1);
    assert.equal(phase.planifierSuite.mock.callCount(), 1);
  }
});

test('une reprise de contrôle annule le coup du bot et replanifie le tour', (t) => {
  const { partie, horloge } = preparerPartie(t);
  const phase = faussePhase(t);
  partie.changerPhase(phase);
  const coup = t.mock.fn();
  partie.planifier(1000, coup);

  partie.controleChange();
  horloge.avancer(1000);

  assert.equal(coup.mock.callCount(), 0);
  assert.equal(phase.planifierSuite.mock.callCount(), 2);
});

test('arrêter annule les tâches et interdit les nouvelles actions', (t) => {
  const { partie, horloge } = preparerPartie(t);
  const phase = faussePhase(t);
  partie.changerPhase(phase);
  partie.planifier(1000, phase.jouerAction);

  partie.arreter();
  horloge.avancer(1000);

  assert.equal(horloge.enAttente, false);
  assert.throws(() => partie.jouerAction('j1', 'AVANCER'), { code: 'PAS_MAINTENANT' });
  assert.equal(phase.jouerAction.mock.callCount(), 0);
});

test('le résultat final regroupe les pions par membre et conserve les identités', (t) => {
  const { partie, observateur } = preparerPartie(t);
  partie.classement = {
    ordreRang: () => ['j2', 'j1'],
    pointsDe: (id) => id === 'j2' ? 12 : 5,
    victoiresDe: (id) => id === 'j2' ? 2 : 1,
    etoilesDe: (id) => id === 'j2' ? 3 : 0,
    rangDe: (id) => id === 'j2' ? 1 : 2,
  };

  partie.annoncerFin();

  assert.equal(partie.estTerminee, true);
  assert.equal(observateur.resultatFinal.mock.callCount(), 1);
  const [{ joueurs }] = observateur.resultatFinal.mock.calls[0].arguments;
  assert.deepEqual(joueurs, [
    { idMembre: 'j2', nom: 'Zoé', hote: false, type: 'invite', bot: false, userId: null,
      guestSessionId: 'invite-zoe', replacedByBot: false, total: 12, victoires: 2, etoilesTotal: 3, rang: 1 },
    { idMembre: 'j1', nom: 'Alec', hote: true, type: 'compte', bot: false, userId: 8,
      guestSessionId: null, replacedByBot: false, total: 5, victoires: 1, etoilesTotal: 0, rang: 2 },
  ]);
});

test('retour au salon : la partie s’arrête et prévient son observateur', (t) => {
  const { partie, observateur } = preparerPartie(t);
  partie.retourSalon();
  assert.equal(observateur.retourAuSalon.mock.callCount(), 1);
  assert.throws(() => partie.courseSuivante(), { code: 'PAS_MAINTENANT' });
});

test('les deux pions du bot sont automatiques, ceux du joueur connecté restent manuels', (t) => {
  const { partie, membres } = preparerPartie(t);
  Object.assign(membres[1], { bot: true, estAuto: true });

  assert.equal(partie.estAuto('j1-1'), false);
  assert.equal(partie.estAuto('j1-2'), false);
  assert.equal(partie.estAuto('j2-1'), true);
  assert.equal(partie.estAuto('j2-2'), true);
});

test('le contrôle des deux pions suit la déconnexion puis le retour du propriétaire', (t) => {
  const { partie, membres } = preparerPartie(t);
  const alec = membres[0];
  Object.assign(alec, { deconnecte: true, estAuto: true });
  assert.equal(partie.estAuto('j1-1'), true);
  assert.equal(partie.estAuto('j1-2'), true);
  assert.equal(partie.estAuto('j2-1'), false);

  Object.assign(alec, { deconnecte: false, estAuto: false });
  assert.equal(partie.estAuto('j1-1'), false);
  assert.equal(partie.estAuto('j1-2'), false);
});
