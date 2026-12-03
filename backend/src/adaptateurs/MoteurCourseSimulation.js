// TEMPORAIRE : adapte le moteur de la simulation au contrat MoteurCourse.

import { FabriqueMoteurCourse, MoteurCourse } from '../contrats/MoteurCourse.js';
import { CODES, ErreurJeu, refuser } from '../services/erreurs/ErreurJeu.js';
import { nouvelleCourse } from './moteurTemporaire/course.js';
import { jouerAction, jouerFinDuel, jouerReponseDuel } from './moteurTemporaire/tour.js';

export class MoteurCourseSimulation extends MoteurCourse {
  #partie;

  constructor({ numero, pions, choix }) {
    super();
    this.#partie = nouvelleCourse(numero, pions, choix, null);
  }

  etat() {
    const { idActif, course, rochers, joueurs, tour, duel, journal } = this.#partie;
    return structuredClone({ idActif, course, rochers, joueurs, tour, duel, journal });
  }

  attente() {
    const { finie, duel, idActif } = this.#partie;
    if (finie) return { genre: 'fin' };
    if (duel?.valeurs) return { genre: 'finDuel' };
    if (duel) return { genre: 'duel', idPion: duel.idDuelliste };
    return { genre: 'action', idPion: idActif };
  }

  jouerAction(idPion, type, cible) {
    this.#exiger('action', idPion);
    this.#changer(() => jouerAction(this.#partie, type, cible));
  }

  repondreDuel(idPion, accepter) {
    this.#exiger('duel', idPion);
    this.#changer(() => jouerReponseDuel(this.#partie, accepter));
  }

  terminerDuel() {
    this.#exiger('finDuel');
    this.#changer(() => jouerFinDuel(this.#partie));
  }

  resultats() {
    return this.#partie.joueurs.map(({ id, idPersonnage, place, pointsCourse, etoiles }) => ({
      idPion: id,
      idPersonnage,
      place,
      pointsCourse,
      etoiles,
    }));
  }

  #exiger(genre, idPion) {
    const attente = this.attente();
    const bonPion = idPion === undefined || attente.idPion === idPion;
    if (attente.genre !== genre || !bonPion) refuser(CODES.PAS_MAINTENANT, 'Tu ne peux pas faire ça maintenant.');
  }

  // Le moteur temporaire lance des Error simples.
  #changer(calculer) {
    try {
      this.#partie = calculer();
    } catch (erreur) {
      if (erreur instanceof ErreurJeu) throw erreur;
      throw new ErreurJeu(CODES.ACTION_REFUSEE, erreur.message);
    }
  }
}

export class FabriqueMoteurSimulation extends FabriqueMoteurCourse {
  creerCourse({ numero, pions, choix }) {
    return new MoteurCourseSimulation({ numero, pions, choix });
  }
}
