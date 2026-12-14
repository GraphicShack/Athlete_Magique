import { PERSONNAGES, personnageValide } from '../characters/personnages.js';
import { NOMBRE_COURSES } from '../rules/constantes.js';
import { melanger } from '../utils/aleatoire.js';
import { exiger } from '../utils/erreurs.js';

export function nombreDePersonnages(joueurs) {
  exiger(Array.isArray(joueurs) && joueurs.length >= 2 && joueurs.length <= 4,
    'Il faut 2 à 4 joueurs (compléter à l’aide de bots si un seul humain participe).', 'JOUEURS_INVALIDES');
  return joueurs.length === 2 ? 4 : joueurs.length;
}

export function validerIdentifiants(joueurs) {
  const ids = joueurs.map((j) => j?.id);
  exiger(ids.every((id) => typeof id === 'string' && id.length > 0) && new Set(ids).size === ids.length,
    'Les identifiants des joueurs doivent être uniques.', 'JOUEURS_INVALIDES');
  return ids;
}

export function duDernierAuPremier(joueurs, aleatoire = Math.random) {
  return melanger(joueurs, aleatoire).sort((a, b) => (a.points ?? 0) - (b.points ?? 0));
}

/** À deux joueurs : choix en serpent (dernier, premier, premier, dernier). */
export function ordreDeSelection(joueurs, aleatoire = Math.random) {
  const ordre = duDernierAuPremier(joueurs, aleatoire);
  return ordre.length === 2 ? [...ordre, ...[...ordre].reverse()] : ordre;
}

/** La sélection encapsule l'ordre de choix et retourne un état sans mutation. */
export class Selection {
  constructor(donnees) { this.donnees = donnees; }

  static creer(numero, joueurs, idMoi = null, {
    aleatoire = Math.random, ordreJoueurs = null,
  } = {}) {
    exiger(Number.isInteger(numero) && numero >= 1 && numero <= NOMBRE_COURSES,
      'Numéro de course invalide.', 'COURSE_INVALIDE');
    const n = nombreDePersonnages(joueurs);
    const ids = validerIdentifiants(joueurs);
    if (ordreJoueurs !== null) {
      exiger(Array.isArray(ordreJoueurs) && ordreJoueurs.length === joueurs.length &&
        new Set(ordreJoueurs).size === joueurs.length &&
        ordreJoueurs.every((id) => ids.includes(id)),
      'Ordre de sélection invalide.', 'ORDRE_INVALIDE');
    }
    const classement = ordreJoueurs
      ? ordreJoueurs.map((id) => joueurs.find((j) => j.id === id))
      : duDernierAuPremier(joueurs, aleatoire);
    exiger(classement.every((j, i) => i === 0 || (classement[i - 1].points ?? 0) <= (j.points ?? 0)),
      'Ordre de sélection contraire au classement.', 'ORDRE_INVALIDE');
    const ordreChoix = classement.length === 2
      ? [...classement, ...[...classement].reverse()].map((p) => p.id)
      : classement.map((p) => p.id);
    return new Selection({
      idMoi, idChoisit: ordreChoix[0],
      course: { numero, nombreCourses: NOMBRE_COURSES },
      joueurs: classement,
      personnagesTires: melanger(PERSONNAGES, aleatoire).slice(0, n + 2),
      ordreChoix, choix: [],
    });
  }

  choisir(idPersonnage, idJoueur = this.donnees.idChoisit) {
    const selection = this.donnees;
    exiger(selection.idChoisit !== null, 'La sélection est terminée.', 'SELECTION_TERMINEE');
    exiger(idJoueur === selection.idChoisit, "Ce n'est pas à ce joueur de choisir.", 'MAUVAIS_JOUEUR');
    exiger(personnageValide(idPersonnage) && selection.personnagesTires.includes(idPersonnage),
      'Ce personnage ne fait pas partie du tirage.', 'PERSONNAGE_INVALIDE');
    exiger(!selection.choix.some((choix) => choix.idPersonnage === idPersonnage),
      'Ce personnage est déjà pris.', 'PERSONNAGE_PRIS');
    const choix = [...selection.choix, { idJoueur, idPersonnage }];
    return new Selection({
      ...selection, choix, idChoisit: selection.ordreChoix[choix.length] ?? null,
    });
  }

  toJSON() { return this.donnees; }
}
