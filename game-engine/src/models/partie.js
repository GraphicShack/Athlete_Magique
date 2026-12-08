import { CASE_ARRIVEE } from '../rules/constantes.js';
import { exiger } from '../utils/erreurs.js';
import { Pion } from './pion.js';
import { Tour } from './tour.js';

/** Objet du domaine : les modifications retournent toujours une nouvelle partie. */
export class Partie {
  constructor(donnees) {
    this.donnees = donnees;
  }

  static depuisJSON(donnees) { return new Partie(donnees); }
  toJSON() { return this.donnees; }

  avec(changements) { return new Partie({ ...this.donnees, ...changements }); }

  trouver(id) {
    const pion = this.donnees.joueurs.find((p) => p.id === id);
    exiger(!!pion, `Personnage inconnu : ${id}`, 'PERSONNAGE_INCONNU');
    return pion;
  }

  actif() { return this.trouver(this.donnees.idActif); }

  autresEnCourse(id) {
    return this.donnees.joueurs.filter((p) => p.id !== id && new Pion(p).estEnCourse());
  }

  voisins(id) {
    const { position } = this.trouver(id);
    return this.autresEnCourse(id).filter((p) => p.position === position);
  }

  /** Priorité : actif, puis les autres pions dans l'ordre du tour. */
  ordreDepuisActif() {
    const rang = this.donnees.joueurs.findIndex((p) => p.id === this.donnees.idActif);
    return [...this.donnees.joueurs.slice(rang), ...this.donnees.joueurs.slice(0, rang)];
  }

  changerTour(changements) {
    return this.avec({ tour: new Tour(this.donnees.tour).avec(changements).toJSON() });
  }

  changerJoueur(id, changements) {
    return this.avec({
      joueurs: this.donnees.joueurs.map((p) => p.id === id ? new Pion(p).avec(changements).toJSON() : p),
    });
  }

  changerProprietaire(idPion, changements) {
    const { idJoueur } = this.trouver(idPion);
    return this.avec({
      joueurs: this.donnees.joueurs.map((p) => p.idJoueur === idJoueur
        ? new Pion(p).avec(changements).toJSON() : p),
    });
  }

  modifierPoints(idPion, variation) {
    const { points } = this.trouver(idPion);
    return this.changerProprietaire(idPion, { points: points + variation });
  }

  /** Une téléportation ignore les cases intermédiaires et les rochers. */
  placer(id, position) {
    exiger(Number.isInteger(position) && position >= 0 && position <= CASE_ARRIVEE,
      'Position de téléportation invalide.', 'POSITION_INVALIDE');
    const cible = this.trouver(id);
    if (!new Pion(cible).estEnCourse() || cible.position === position) return this;
    return this.changerJoueur(id, {
      position, teleportations: cible.teleportations + 1,
    }).avec({ bouges: [...this.donnees.bouges, id] });
  }

  noter(type, {
    acteur = this.donnees.idActif, cible = null, cause = null, details = {},
  } = {}) {
    const partie = this.donnees;
    return this.avec({
      journal: [...partie.journal, {
        id: `e${partie.journal.length + 1}`,
        course: partie.course.numero, tour: partie.tour.numero, etape: partie.tour.etape,
        type, acteur, cible, cause, details,
      }],
    });
  }
}
