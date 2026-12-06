import { NOMBRE_COURSES } from './constantes.js';
import { duDernierAuPremier } from '../models/selection.js';

/** Un seul classement par propriétaire, pas un classement par pion. */
export function regrouperJoueurs(partie) {
  const groupes = new Map();
  for (const p of partie.joueurs) {
    let j = groupes.get(p.idJoueur);
    if (!j) {
      j = {
        id: p.idJoueur, numero: p.numero, nom: p.nom, bot: p.bot,
        points: p.points, victoires: p.victoires, total: p.points,
        pointsCourse: 0, etoiles: 0, place: null,
        personnages: [], places: [],
      };
      groupes.set(p.idJoueur, j);
    }
    j.personnages.push(p.idPersonnage);
    j.pointsCourse += p.pointsCourse;
    j.etoiles += p.etoiles;
    if (p.place !== null) j.places.push(p.place);
  }
  return [...groupes.values()].map((j) => ({
    ...j,
    place: j.places.length ? Math.min(...j.places) : null,
    idPersonnage: j.personnages.length === 1 ? j.personnages[0] : null,
  }));
}

const comparer = (a, b) => b.total - a.total || b.victoires - a.victoires;

function ajouterRangs(joueurs) {
  const tries = [...joueurs].sort(comparer);
  return tries.map((j, index) => ({
    ...j,
    rang: 1 + tries.findIndex((autre) => comparer(autre, j) === 0),
  }));
}

export function resultatCourse(partie, { aleatoire = Math.random } = {}) {
  const classes = ajouterRangs(regrouperJoueurs(partie));
  const ordre = partie.course.numero < NOMBRE_COURSES
    ? duDernierAuPremier(classes, aleatoire) : [];
  return {
    ...partie.course,
    joueurs: classes,
    ordreChoix: ordre.map((p) => p.nom),
    ordreChoixIds: ordre.map((p) => p.id),
  };
}

export function classementFinal(partie) {
  if (!partie.finie || partie.course.numero !== NOMBRE_COURSES) {
    throw new Error('Le classement final est disponible uniquement après la troisième course.');
  }
  const joueurs = ajouterRangs(regrouperJoueurs(partie));
  const gagnants = joueurs.filter((j) => j.rang === 1).map((j) => j.id);
  return { joueurs, gagnants, exAequo: gagnants.length > 1 };
}

export function joueursPourCourseSuivante(partie) {
  if (!partie.finie || partie.course.numero >= NOMBRE_COURSES) {
    throw new Error('Aucune course suivante disponible.');
  }
  return regrouperJoueurs(partie).map((j) => ({
    id: j.id, numero: j.numero, nom: j.nom, bot: j.bot,
    points: j.points, victoires: j.victoires,
  }));
}
