import { NOMBRE_COURSES } from '../rules/constantes.js';
import { exiger } from '../utils/erreurs.js';
import { Joueur } from '../models/joueur.js';
import { duDernierAuPremier } from '../models/selection.js';

/** Un seul classement par propriétaire, pas un classement par pion. */
export class CalculateurClassement {
  regrouperJoueurs(partie) {
    const groupes = new Map();
    for (const pion of partie.joueurs) {
      if (!groupes.has(pion.idJoueur)) groupes.set(pion.idJoueur, []);
      groupes.get(pion.idJoueur).push(pion);
    }
    return [...groupes.values()].map((pions) => new Joueur(pions).resumer());
  }

  comparer(a, b) { return b.total - a.total || b.victoires - a.victoires; }

  ajouterRangs(joueurs) {
    const tries = [...joueurs].sort((a, b) => this.comparer(a, b));
    return tries.map((j, index) => ({
      ...j, rang: 1 + tries.findIndex((autre) => this.comparer(autre, j) === 0),
    }));
  }

  resultatCourse(partie, { aleatoire = Math.random } = {}) {
    const classes = this.ajouterRangs(this.regrouperJoueurs(partie));
    const ordre = partie.course.numero < NOMBRE_COURSES
      ? duDernierAuPremier(classes, aleatoire) : [];
    return {
      ...partie.course, joueurs: classes,
      ordreChoix: ordre.map((p) => p.nom), ordreChoixIds: ordre.map((p) => p.id),
    };
  }

  classementFinal(partie) {
    exiger(partie.finie && partie.course.numero === NOMBRE_COURSES,
      'Le classement final est disponible uniquement après la troisième course.', 'CLASSEMENT_INDISPONIBLE');
    const joueurs = this.ajouterRangs(this.regrouperJoueurs(partie));
    const gagnants = joueurs.filter((j) => j.rang === 1).map((j) => j.id);
    return { joueurs, gagnants, exAequo: gagnants.length > 1 };
  }

  joueursPourCourseSuivante(partie) {
    exiger(partie.finie && partie.course.numero < NOMBRE_COURSES,
      'Aucune course suivante disponible.', 'COURSE_SUIVANTE_INDISPONIBLE');
    return this.regrouperJoueurs(partie).map((j) => ({
      id: j.id, numero: j.numero, nom: j.nom, bot: j.bot,
      points: j.points, victoires: j.victoires,
    }));
  }
}
