import { NOMBRE_CASES, CASE_ARRIVEE } from '../rules/constantes.js';
import { exiger } from '../utils/erreurs.js';

/** Pour une course à deux joueurs, id désigne le pion et idJoueur son propriétaire. */
export function trouver(partie, id) {
  const personnage = partie.joueurs.find((p) => p.id === id);
  exiger(!!personnage, `Personnage inconnu : ${id}`, 'PERSONNAGE_INCONNU');
  return personnage;
}

export const actif = (partie) => trouver(partie, partie.idActif);
export const enCourse = (p) => !!p && p.etat !== 'elimine' && p.position <= NOMBRE_CASES;
export const autresEnCourse = (partie, id) => partie.joueurs.filter((p) => p.id !== id && enCourse(p));

export function voisins(partie, id) {
  const { position } = trouver(partie, id);
  return autresEnCourse(partie, id).filter((p) => p.position === position);
}

/** Priorité : actif, puis les autres pions dans l'ordre du tour. */
export function ordreDepuisActif(partie) {
  const rang = partie.joueurs.findIndex((p) => p.id === partie.idActif);
  return [...partie.joueurs.slice(rang), ...partie.joueurs.slice(0, rang)];
}

export const changerTour = (partie, changements) => ({
  ...partie, tour: { ...partie.tour, ...changements },
});

export const changerJoueur = (partie, id, changements) => ({
  ...partie,
  joueurs: partie.joueurs.map((p) => p.id === id ? { ...p, ...changements } : p),
});

export function changerProprietaire(partie, idPion, changements) {
  const { idJoueur } = trouver(partie, idPion);
  return {
    ...partie,
    joueurs: partie.joueurs.map((p) => p.idJoueur === idJoueur ? { ...p, ...changements } : p),
  };
}

/** Les points sont attachés au propriétaire, même s'il contrôle deux pions. */
export function modifierPoints(partie, idPion, variation) {
  const { points } = trouver(partie, idPion);
  return changerProprietaire(partie, idPion, { points: points + variation });
}

/** Place sans passer par les cases intermédiaires. N'active pas étoiles ni rochers. */
export function placer(partie, id, position) {
  exiger(Number.isInteger(position) && position >= 0 && position <= CASE_ARRIVEE,
    'Position de téléportation invalide.', 'POSITION_INVALIDE');
  const cible = trouver(partie, id);
  if (!enCourse(cible) || cible.position === position) return partie;
  return {
    ...changerJoueur(partie, id, {
      position, teleportations: cible.teleportations + 1,
    }),
    bouges: [...partie.bouges, id],
  };
}

export const parPouvoir = (id) => ({ genre: 'pouvoir', id });
export const parCase = (id) => ({ genre: 'case', id });

export function noter(partie, type, {
  acteur = partie.idActif, cible = null, cause = null, details = {},
} = {}) {
  return {
    ...partie,
    journal: [...partie.journal, {
      id: `e${partie.journal.length + 1}`,
      course: partie.course.numero,
      tour: partie.tour.numero,
      etape: partie.tour.etape,
      type, acteur, cible, cause, details,
    }],
  };
}
