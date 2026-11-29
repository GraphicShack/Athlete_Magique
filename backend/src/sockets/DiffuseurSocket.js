// Observe les salons et envoie à chaque joueur sa version de l'état.

import { ObservateurSalon } from '../services/salons/ObservateurSalon.js';

export const MESSAGES = Object.freeze({
  JETON: 'session:jeton',
  SALON: 'salon:etat',
  SELECTION: 'selection:etat',
  COURSE: 'partie:etat',
  FIN_COURSE: 'course:fin',
  AVIS: 'salon:avis',
});

export class DiffuseurSocket extends ObservateurSalon {
  #sessions;

  constructor(sessions) {
    super();
    this.#sessions = sessions;
  }

  salonChange(salon) {
    this.#aChacun(salon, (idMembre) => [MESSAGES.SALON, salon.vueSalon(idMembre)]);
  }

  selectionChangee(salon) {
    this.#aChacun(salon, (idMembre) => [MESSAGES.SELECTION, salon.vueSelection(idMembre)]);
  }

  courseChangee(salon) {
    this.#aChacun(salon, (idMembre) => [MESSAGES.COURSE, salon.vueCourse(idMembre)]);
  }

  courseFinie(salon, resultat) {
    this.#aChacun(salon, () => [MESSAGES.FIN_COURSE, resultat]);
  }

  avis(salon, avis) {
    this.#aChacun(salon, () => [MESSAGES.AVIS, avis]);
  }

  // salon:etat null = plus dans aucun salon.
  membreRetire(salon, idMembre, avis) {
    const session = this.#sessions.trouver(salon.code, idMembre);
    if (!session) return;
    if (avis) session.socket?.emit(MESSAGES.AVIS, avis);
    session.socket?.emit(MESSAGES.SALON, null);
    this.#sessions.delier(session);
  }

  salonFerme(salon, avis) {
    salon.membres.forEach(({ id }) => this.membreRetire(salon, id, avis));
  }

  // Les données de la page d'abord, salon:etat (qui change de page) en dernier.
  envoyerTout(salon, idMembre) {
    const socket = this.#sessions.trouver(salon.code, idMembre)?.socket;
    if (!socket) return;
    if (salon.statut === 'selection') socket.emit(MESSAGES.SELECTION, salon.vueSelection(idMembre));
    if (salon.statut === 'course') socket.emit(MESSAGES.COURSE, salon.vueCourse(idMembre));
    if (salon.statut === 'fin') socket.emit(MESSAGES.FIN_COURSE, salon.resultatCourse());
    socket.emit(MESSAGES.SALON, salon.vueSalon(idMembre));
  }

  #aChacun(salon, fabriquer) {
    salon.membres
      .filter(({ bot }) => !bot)
      .forEach(({ id }) => {
        const socket = this.#sessions.trouver(salon.code, id)?.socket;
        if (socket) socket.emit(...fabriquer(id));
      });
  }
}
