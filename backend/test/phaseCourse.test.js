// Une course reçoit les décisions du moteur sans faire avancer de vrais pions.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PhaseCourse } from '../src/services/partie/phases/PhaseCourse.js';
import { PhaseFinCourse } from '../src/services/partie/phases/PhaseFinCourse.js';
import { PAUSE_DUEL, PAUSE_FIN_COURSE } from '../src/services/regles/cadence.js';
import { creerFaussePartie } from './outils/FaussePartie.js';

function preparerCourse(t, genre = 'action') {
  const partie = creerFaussePartie(t);
  const etat = {
    idActif: 'j1', joueurs: [{ id: 'j1' }, { id: 'j2' }, { id: 'j3' }],
    rochers: [6, 13, 19], tour: { numero: 8 }, journal: [{ acteur: 'j1', type: 'AVANCER' }],
  };
  const moteur = {
    attente: () => ({ genre, idPion: genre === 'duel' ? 'j2' : 'j1' }),
    etat: () => etat,
    jouerAction: t.mock.fn(),
    repondreDuel: t.mock.fn(),
    terminerDuel: t.mock.fn(),
  };
  partie.fabriqueMoteur = { creerCourse: t.mock.fn(() => moteur) };
  const choix = ['lievre', 'bouche', 'banana'].map((idPersonnage, i) => ({
    idJoueur: partie.pions[i].id, idPersonnage,
  }));
  const phase = new PhaseCourse(partie, { numeroCourse: 2, choix });
  phase.entrer();
  return { phase, partie, moteur, etat, choix, horloge: partie.horloge };
}

test('la course reçoit les choix, les points et les victoires des membres', (t) => {
  const { partie, phase, choix } = preparerCourse(t);
  phase.signaler();

  assert.equal(partie.observateur.courseChangee.mock.callCount(), 1);
  const creer = partie.fabriqueMoteur.creerCourse.mock;
  assert.equal(creer.callCount(), 1);
  const [demande] = creer.calls[0].arguments;
  assert.equal(demande.numero, 2);
  assert.equal(demande.nombreCourses, 3);
  assert.deepEqual(demande.choix, choix);
  assert.deepEqual(demande.pions.map((p) => [p.id, p.points, p.victoires]), [
    ['j1', 5, 1], ['j2', 2, 0], ['j3', 0, 0],
  ]);
});

test('un humain joue avec sa cible, sans action automatique', (t) => {
  const { partie, phase, moteur, horloge } = preparerCourse(t);
  phase.planifierSuite();
  phase.jouerAction('j1', 'ECHANGER', 'j3');

  assert.equal(horloge.enAttente, false);
  assert.deepEqual(partie.verifierTour.mock.calls[0].arguments.slice(0, 2), ['j1', 'j1']);
  assert.deepEqual(moteur.jouerAction.mock.calls[0].arguments, ['j1', 'ECHANGER', 'j3']);
});

test('une action hors tour ne parvient pas au moteur', (t) => {
  const { partie, phase, moteur } = preparerCourse(t);
  const refus = new Error('Mauvais joueur');
  partie.verifierTour.mock.mockImplementation(() => { throw refus; });

  assert.throws(() => phase.jouerAction('j3', 'AVANCER'), refus);
  assert.deepEqual(partie.verifierTour.mock.calls[0].arguments.slice(0, 2), ['j1', 'j3']);
  assert.equal(moteur.jouerAction.mock.callCount(), 0);
});

test('une action est refusée pendant un duel', (t) => {
  const { phase, moteur } = preparerCourse(t, 'duel');
  assert.throws(() => phase.jouerAction('j1', 'AVANCER'), { code: 'PAS_MAINTENANT' });
  assert.equal(moteur.jouerAction.mock.callCount(), 0);
});

test('une réponse sans duel est refusée', (t) => {
  const { phase, moteur } = preparerCourse(t);
  assert.throws(() => phase.repondreDuel('j1', true), { code: 'PAS_MAINTENANT' });
  assert.equal(moteur.repondreDuel.mock.callCount(), 0);
});

for (const accepter of [true, false]) {
  test(`le duelliste peut ${accepter ? 'accepter' : 'refuser'} pendant le tour d’un autre pion`, (t) => {
    const { partie, phase, moteur } = preparerCourse(t, 'duel');
    const vue = phase.vueCourse('j2');
    phase.repondreDuel('j2', accepter);

    assert.deepEqual(partie.getIdMoi.mock.calls[0].arguments, ['j2', 'j2']);
    assert.equal(vue.idActif, 'j1');
    assert.equal(vue.idMoi, 'j2');
    assert.deepEqual(partie.verifierTour.mock.calls[0].arguments.slice(0, 2), ['j2', 'j2']);
    assert.deepEqual(moteur.repondreDuel.mock.calls[0].arguments, ['j2', accepter]);
  });
}

test('le résultat du duel reste visible avant sa clôture', (t) => {
  const { phase, moteur, horloge } = preparerCourse(t, 'finDuel');
  phase.planifierSuite();
  horloge.avancer(PAUSE_DUEL - 1);
  assert.equal(moteur.terminerDuel.mock.callCount(), 0);
  horloge.avancer(1);
  assert.equal(moteur.terminerDuel.mock.callCount(), 1);
});

test('le bot transmet son action et sa cible après sa pause', (t) => {
  const { partie, phase, moteur, etat, horloge } = preparerCourse(t);
  partie.estAuto = (id) => id === 'j1';
  const choisir = t.mock.fn(() => ({ type: 'ECHANGER', cible: 'j3' }));
  partie.strategieBot = { choisirAction: choisir };

  phase.planifierSuite();
  horloge.avancer(partie.pauseBots() - 1);
  assert.equal(choisir.mock.callCount(), 0);
  horloge.avancer(1);

  assert.deepEqual(choisir.mock.calls[0].arguments, [etat, 'j1']);
  assert.deepEqual(moteur.jouerAction.mock.calls[0].arguments, ['j1', 'ECHANGER', 'j3']);
});

test('le bot duelliste répond à la place du pion concerné', (t) => {
  const { partie, phase, moteur, horloge } = preparerCourse(t, 'duel');
  partie.estAuto = (id) => id === 'j2';
  partie.strategieBot = { repondreDuel: () => false };
  phase.planifierSuite();
  horloge.avancer(partie.pauseBots());

  assert.deepEqual(moteur.repondreDuel.mock.calls[0].arguments, ['j2', false]);
  assert.equal(moteur.jouerAction.mock.callCount(), 0);
});

for (const elimination of [true, false]) {
  const cas = elimination ? 'un seul arrivé et deux éliminés' : 'deux arrivés et un éliminé';
  test(`B.O.U.C.H.E. : ${cas} — fin par élimination = ${elimination}`, (t) => {
    const { partie, phase, etat, moteur, horloge, choix } = preparerCourse(t, 'fin');
    etat.joueurs[1].etat = elimination ? 'elimine' : null;
    etat.joueurs[2].etat = 'elimine';
    // Le classement retire les étoiles des pions éliminés et ajoute les points de la course.
    moteur.resultats = () => choix.map(({ idJoueur, idPersonnage }, i) => ({
      idPion: idJoueur, idPersonnage, place: [1, elimination ? null : 2, null][i], etoiles: [2, 1, 1][i],
    }));
    const enregistrer = partie.classement.enregistrerCourse;
    enregistrer.mock.mockImplementation((pions) => ({
      pions: pions.map((pion) => ({
        ...pion,
        pointsCourse: pion.place === 1 ? 4 : pion.place === 2 ? 2 : 0,
        etoiles: pion.etat === 'elimine' ? 0 : pion.etoiles,
      })),
    }));

    phase.planifierSuite();
    horloge.avancer(PAUSE_FIN_COURSE - 1);
    assert.equal(enregistrer.mock.callCount(), 0);
    assert.equal(partie.changerPhase.mock.callCount(), 0);
    horloge.avancer(1);

    assert.equal(enregistrer.mock.callCount(), 1);
    const [resultats, proprietaire, options] = enregistrer.mock.calls[0].arguments;
    assert.deepEqual(options, { numeroCourse: 2, finParElimination: elimination });
    assert.equal(proprietaire('j2'), 'j2');
    assert.equal(resultats[2].etat, 'elimine');
    const detail = partie.observateur.courseTermineeDetail.mock.calls[0].arguments[0];
    assert.equal(detail.endedByElimination, elimination);
    assert.equal(detail.pionsFinaux[1].pointsCourse, elimination ? 0 : 2);
    assert.deepEqual(detail.journal, etat.journal);
    assert.deepEqual(detail.rockTiles, etat.rochers);
    assert.equal(detail.totalTurns, 8);
    assert.equal(partie.changerPhase.mock.callCount(), 1);
    const [fin] = partie.changerPhase.mock.calls[0].arguments;
    assert.ok(fin instanceof PhaseFinCourse);

    fin.entrer();
    const resultat = fin.resultatCourse();
    assert.equal(resultat.numero, 2);
    assert.deepEqual(resultat.joueurs.map((j) => [j.id, j.idPersonnage, j.place, j.pointsCourse, j.etoiles]), [
      ['j1', 'lievre', 1, 4, 2],
      ['j2', 'bouche', elimination ? null : 2, elimination ? 0 : 2, elimination ? 0 : 1],
      ['j3', 'banana', null, 0, 0],
    ]);
  });
}
