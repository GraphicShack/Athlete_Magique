// Contrat du moteur de jeu (personne 1) : le serveur ne connaît aucune règle d'une course.

import { aImplementer, interdireInstance } from './aImplementer.js';

export class MoteurCourse {
  constructor() {
    interdireInstance(this, MoteurCourse);
  }

  // Format de partie:etat (frontend/README.md), sans idMoi.
  etat() {
    aImplementer(this, 'etat');
  }

  // { genre: 'action' | 'duel', idPion } | { genre: 'finDuel' } | { genre: 'fin' }
  attente() {
    aImplementer(this, 'attente');
  }

  // Lance une ErreurJeu si ce n'est pas permis.
  jouerAction(idPion, type, cible) {
    aImplementer(this, 'jouerAction');
  }

  repondreDuel(idPion, accepter) {
    aImplementer(this, 'repondreDuel');
  }

  // Après la pause du duel.
  terminerDuel() {
    aImplementer(this, 'terminerDuel');
  }

  // [{ idPion, idPersonnage, place, pointsCourse, etoiles }]
  resultats() {
    aImplementer(this, 'resultats');
  }
}

export class FabriqueMoteurCourse {
  constructor() {
    interdireInstance(this, FabriqueMoteurCourse);
  }

  // pions : [{ id, numero, nom, bot, points, victoires }], choix : [{ idJoueur, idPersonnage }]
  creerCourse({ numero, nombreCourses, pions, choix }) {
    aImplementer(this, 'creerCourse');
  }
}
