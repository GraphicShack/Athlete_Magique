// Étape : la course (passe les demandes au moteur, fait jouer les bots).

import { Phase } from './Phase.js';
import { PhaseFinCourse } from './PhaseFinCourse.js';
import { CODES, refuser } from '../../erreurs/ErreurJeu.js';
import { NOMBRE_COURSES } from '../../regles/reglesPartie.js';
import { PAUSE_DUEL, PAUSE_FIN_COURSE } from '../../regles/cadence.js';

export class PhaseCourse extends Phase {
  #numero;
  #choix;
  #personnagesTires;
  #dateDebut = null;
  #moteur = null;

  constructor(partie, { numeroCourse, choix, personnagesTires = null }) {
    super(partie);
    this.#numero = numeroCourse;
    this.#choix = choix;
    this.#personnagesTires = personnagesTires;
  }

  get statut() {
    return 'course';
  }

  entrer() {
    const { partie } = this;
    this.#dateDebut = new Date().toISOString();
    this.#moteur = partie.fabriqueMoteur.creerCourse({
      numero: this.#numero,
      nombreCourses: NOMBRE_COURSES,
      pions: partie.pions.map((pion) => ({
        ...partie.vuePion(pion),
        points: partie.classement.pointsDe(pion.idMembre),
        victoires: partie.classement.victoiresDe(pion.idMembre),
      })),
      choix: this.#choix,
    });
  }

  signaler() {
    this.partie.observateur.courseChangee();
  }

  jouerAction(idMembre, type, cible) {
    const attente = this.#moteur.attente();
    if (attente.genre !== 'action') refuser(CODES.PAS_MAINTENANT, 'Attends la fin du duel.');
    this.partie.verifierTour(attente.idPion, idMembre, "Ce n'est pas ton tour.");
    this.#moteur.jouerAction(attente.idPion, type, cible);
  }

  repondreDuel(idMembre, accepter) {
    const attente = this.#moteur.attente();
    if (attente.genre !== 'duel') refuser(CODES.PAS_MAINTENANT, "Il n'y a pas de duel à décider.");
    this.partie.verifierTour(attente.idPion, idMembre, "Ce n'est pas à toi de décider ce duel.");
    this.#moteur.repondreDuel(attente.idPion, accepter);
  }

  planifierSuite() {
    const attente = this.#moteur.attente();
    const { partie } = this;

    if (attente.genre === 'fin') {
      partie.planifier(PAUSE_FIN_COURSE, () => this.#terminer());
    } else if (attente.genre === 'finDuel') {
      partie.planifier(PAUSE_DUEL, () => this.#moteur.terminerDuel());
    } else if (partie.estAuto(attente.idPion)) {
      partie.planifier(partie.pauseBots(), () => this.#jouerBot(attente));
    }
    // Sinon : un humain, on attend son clic.
  }

  vueCourse(idMembre) {
    const etat = this.#moteur.etat();
    const quiDoitAgir = this.#moteur.attente().idPion ?? etat.idActif;
    return {
      ...etat,
      idMoi: this.partie.getIdMoi(idMembre, quiDoitAgir),
      joueurs: etat.joueurs.map((joueur) => ({ ...joueur, ...this.partie.vuePion(this.partie.pion(joueur.id)) })),
    };
  }

  #jouerBot({ genre, idPion }) {
    const { strategieBot } = this.partie;
    const etat = this.#moteur.etat();
    if (genre === 'duel') {
      this.#moteur.repondreDuel(idPion, strategieBot.repondreDuel(etat, idPion));
    } else {
      const { type, cible } = strategieBot.choisirAction(etat, idPion);
      this.#moteur.jouerAction(idPion, type, cible);
    }
  }

  #terminer() {
    const etatFinal = this.#moteur.etat();
    const resultatsBruts = this.#moteur.resultats();
    const parId = new Map((etatFinal.joueurs ?? []).map((j) => [j.id, j]));
    const resultatsEnrichis = resultatsBruts.map((r) => ({
      ...r,
      etat: r.etat ?? parId.get(r.idPion)?.etat ?? null,
    }));

    const nbArrivees = resultatsEnrichis.filter((r) => r.place === 1 || r.place === 2).length;
    const finParElimination =
      nbArrivees < 2 && (etatFinal.joueurs ?? []).some((j) => j.etat === 'elimine');

    const evaluation = this.partie.classement.enregistrerCourse(
      resultatsEnrichis,
      (idPion) => this.partie.pion(idPion).idMembre,
      { numeroCourse: this.#numero, finParElimination }
    );

    const pionsNormalises = evaluation?.pions ?? resultatsEnrichis;

    const pionsFinaux = (etatFinal.joueurs ?? []).map((j) => {
      const res = pionsNormalises.find((r) => r.idPion === j.id) ?? {};
      const pion = this.partie.pion(j.id);
      return {
        id: j.id,
        idMembre: pion?.idMembre ?? j.idJoueur ?? j.id.split(/[-:]/)[0],
        numero: j.numero ?? pion?.numero,
        idPersonnage: j.idPersonnage ?? res.idPersonnage,
        position: j.position ?? 0,
        etat: j.etat ?? null,
        place: res.place ?? null,
        pointsCourse: res.pointsCourse ?? j.pointsCourse ?? 0,
        etoiles: res.etoiles ?? j.etoiles ?? 0,
      };
    });

    const classementsMembres = this.partie.classement.ordreRang().map((idMembre) => ({
      idMembre,
      total: this.partie.classement.pointsDe(idMembre),
      victoires: this.partie.classement.victoiresDe(idMembre),
      etoilesTotal: this.partie.classement.etoilesDe(idMembre),
    }));

    this.partie.observateur.courseTermineeDetail?.({
      numero: this.#numero,
      rockTiles: etatFinal.rochers ?? [],
      drawnCharacters: this.#personnagesTires ?? null,
      totalTurns: etatFinal.tour?.numero ?? 0,
      endedByElimination: finParElimination,
      choix: this.#choix,
      pionsFinaux,
      journal: etatFinal.journal ?? [],
      classementsMembres,
      dateDebut: this.#dateDebut,
      dateFin: new Date().toISOString(),
    });

    this.partie.changerPhase(new PhaseFinCourse(this.partie, { numeroCourse: this.#numero, resultats: pionsNormalises }));
  }
}
