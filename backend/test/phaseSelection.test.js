// Choix des personnages et passage à la course.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PhaseSelection } from '../src/services/partie/phases/PhaseSelection.js';
import { PhaseCourse } from '../src/services/partie/phases/PhaseCourse.js';
import { PAUSES_BOTS, PAUSE_AVANT_COURSE, PAUSE_FIN_COURSE } from '../src/services/regles/cadence.js';
import { creerFaussePartie } from './outils/FaussePartie.js';

function preparerSelection(t) {
  const partie = creerFaussePartie(t);
  const phase = new PhaseSelection(partie, { numeroCourse: 2, ordreMembres: ['j3', 'j2', 'j1'] });
  phase.entrer();
  return { partie, phase, personnages: phase.vueSelection('j3').personnagesTires };
}

test('la sélection présente la course, les personnages et l’ordre des pions à deux joueurs', (t) => {
  const partie = creerFaussePartie(t, [
    { id: 'j1-1', idMembre: 'j1' }, { id: 'j2-1', idMembre: 'j2' },
    { id: 'j1-2', idMembre: 'j1' }, { id: 'j2-2', idMembre: 'j2' },
  ]);
  partie.getIdMoi.mock.mockImplementation(() => 'j2-1');
  const phase = new PhaseSelection(partie, { numeroCourse: 1, ordreMembres: ['j2', 'j1'] });
  phase.entrer();
  phase.signaler();

  const vue = phase.vueSelection('j2');
  assert.equal(partie.observateur.selectionChangee.mock.callCount(), 1);
  assert.deepEqual(vue.course, { numero: 1, nombreCourses: 3 });
  assert.equal(vue.personnagesTires.length, 6);
  assert.deepEqual(vue.ordreChoix, ['j2-1', 'j1-1', 'j1-2', 'j2-2']);
  assert.deepEqual(vue.joueurs.map((j) => j.idJoueur), ['j2', 'j1', 'j1', 'j2']);
  assert.equal(vue.idChoisit, 'j2-1');
  assert.equal(vue.idMoi, 'j2-1');
  assert.deepEqual(partie.getIdMoi.mock.calls[0].arguments, ['j2', 'j2-1']);
});

test('un choix humain passe au pion suivant sans jouer à sa place', (t) => {
  const { partie, phase, personnages } = preparerSelection(t);
  phase.choisirPersonnage('j3', personnages[0]);
  phase.planifierSuite();

  const vue = phase.vueSelection('j3');
  assert.deepEqual(vue.choix, [{ idJoueur: 'j3', idPersonnage: personnages[0] }]);
  assert.equal(vue.idChoisit, 'j2');
  assert.equal(partie.horloge.enAttente, false);
});

test('une demande hors tour laisse la sélection intacte', (t) => {
  const { partie, phase, personnages } = preparerSelection(t);
  const refus = new Error('Pas ton tour');
  partie.verifierTour.mock.mockImplementation(() => { throw refus; });

  assert.throws(() => phase.choisirPersonnage('j1', personnages[0]), refus);
  assert.deepEqual(partie.verifierTour.mock.calls[0].arguments.slice(0, 2), ['j3', 'j1']);
  assert.deepEqual(phase.vueSelection('j1').choix, []);
});

for (const [vitesse, delai] of Object.entries(PAUSES_BOTS)) {
  test(`le bot attend la pause ${vitesse} et choisit parmi les personnages restants`, (t) => {
    const { partie, phase, personnages } = preparerSelection(t);
    partie.estAuto = (id) => id === 'j2';
    partie.pauseBots = () => delai;
    const choisir = t.mock.fn(() => personnages[1]);
    partie.strategieBot = { choisirPersonnage: choisir };
    phase.choisirPersonnage('j3', personnages[0]);

    phase.planifierSuite();
    partie.horloge.avancer(delai - 1);
    assert.equal(choisir.mock.callCount(), 0);
    partie.horloge.avancer(1);

    assert.equal(choisir.mock.callCount(), 1);
    assert.deepEqual(choisir.mock.calls[0].arguments[0], {
      idPion: 'j2', numeroCourse: 2, personnagesLibres: personnages.slice(1),
      choixActuels: [{ idJoueur: 'j3', idPersonnage: personnages[0] }],
    });
    assert.deepEqual(phase.vueSelection('j2').choix[1], { idJoueur: 'j2', idPersonnage: personnages[1] });
  });
}

test('le dernier choix déclenche la course après la pause prévue', (t) => {
  const { partie, phase, personnages } = preparerSelection(t);
  ['j3', 'j2', 'j1'].forEach((id, i) => phase.choisirPersonnage(id, personnages[i]));

  phase.planifierSuite();
  partie.horloge.avancer(PAUSE_AVANT_COURSE - 1);
  assert.equal(partie.changerPhase.mock.callCount(), 0);
  partie.horloge.avancer(1);

  assert.equal(partie.changerPhase.mock.callCount(), 1);
  assert.ok(partie.changerPhase.mock.calls[0].arguments[0] instanceof PhaseCourse);
});

test('jouer une action de course pendant la sélection est refusé', (t) => {
  const { phase } = preparerSelection(t);
  assert.throws(() => phase.jouerAction('j3', 'AVANCER'), { code: 'PAS_MAINTENANT' });
});

test('la course reçoit les choix par pion et conserve le tirage complet pour le journal', (t) => {
  const { partie, phase, personnages } = preparerSelection(t);
  const choix = [
    { idJoueur: 'j3', idPersonnage: personnages[4] },
    { idJoueur: 'j2', idPersonnage: personnages[0] },
    { idJoueur: 'j1', idPersonnage: personnages[2] },
  ];
  // Le moteur simulé annonce directement la fin, sans jouer de tour.
  const creerCourse = t.mock.fn(() => ({
    attente: () => ({ genre: 'fin' }),
    etat: () => ({ joueurs: [] }),
    resultats: () => [],
  }));
  partie.fabriqueMoteur = { creerCourse };

  for (const { idJoueur, idPersonnage } of choix) {
    phase.choisirPersonnage(idJoueur, idPersonnage);
  }
  phase.planifierSuite();
  partie.horloge.avancer(PAUSE_AVANT_COURSE);
  const [course] = partie.changerPhase.mock.calls[0].arguments;
  course.entrer();

  const [demande] = creerCourse.mock.calls[0].arguments;
  assert.equal(demande.numero, 2);
  assert.deepEqual(demande.choix, choix);

  course.planifierSuite();
  partie.horloge.avancer(PAUSE_FIN_COURSE);
  const [detail] = partie.observateur.courseTermineeDetail.mock.calls[0].arguments;
  assert.deepEqual(detail.drawnCharacters, personnages);
  assert.deepEqual(detail.choix, choix);
});
