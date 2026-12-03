// Règles officielles du championnat de 3 courses : barème, cases Étoile, B.O.U.C.H.E., 2 pions/joueur et bris d'égalité.

export const BAREME_COURSES = Object.freeze({
  1: Object.freeze({ premiere: 3, deuxieme: 1 }),
  2: Object.freeze({ premiere: 4, deuxieme: 2 }),
  3: Object.freeze({ premiere: 5, deuxieme: 3 }),
});

export const CASES_ETOILE = Object.freeze([10, 20]);
export const POINTS_PAR_ETOILE = 1;

/**
 * Retourne les points de classement d'un pion pour une course donnée.
 * Règle B.O.U.C.H.E. : si la course s'est terminée par élimination, aucune 2e place n'accorde de point.
 */
export function calculerPointsCourse(numeroCourse, place, { finParElimination = false } = {}) {
  const bareme = BAREME_COURSES[numeroCourse];
  if (!bareme) {
    throw new RangeError(`Numéro de course invalide (${numeroCourse}). Attendu : 1, 2 ou 3.`);
  }
  if (place === 1) return bareme.premiere;
  if (place === 2) return finParElimination ? 0 : bareme.deuxieme;
  return 0;
}

/**
 * Retourne les points d'étoiles d'un pion (0 s'il a été éliminé par B.O.U.C.H.E.).
 */
export function calculerPointsEtoiles(etoiles, { elimine = false } = {}) {
  if (elimine) return 0;
  return Math.max(0, Number(etoiles) || 0) * POINTS_PAR_ETOILE;
}

/**
 * Agrège les résultats des pions d'une course par propriétaire (1 pion à 3-4 joueurs, 2 pions à 2 joueurs).
 */
export function evaluerResultatsCourse(
  numeroCourse,
  resultatsPions,
  proprietaireDe,
  { finParElimination = false } = {}
) {
  const parMembre = new Map();
  const pionsNormalises = [];

  for (const pion of resultatsPions) {
    const idMembre = proprietaireDe(pion.idPion);
    const elimine = Boolean(pion.elimine || pion.etat === 'elimine' || pion.pawnStatus === 'eliminated');
    const place = finParElimination && pion.place === 2 ? null : (pion.place ?? null);
    const pointsCourse =
      typeof pion.pointsCourse === 'number'
        ? (finParElimination && pion.place === 2 ? 0 : pion.pointsCourse)
        : calculerPointsCourse(numeroCourse, place, { finParElimination });
    const etoiles = calculerPointsEtoiles(pion.etoiles ?? 0, { elimine });

    pionsNormalises.push({
      ...pion,
      idMembre,
      place,
      elimine,
      pointsCourse,
      etoiles,
      totalPion: pointsCourse + etoiles,
    });

    const cumul = parMembre.get(idMembre) ?? {
      idMembre,
      pointsCourse: 0,
      etoiles: 0,
      pointsTotal: 0,
      victoires: 0,
    };
    cumul.pointsCourse += pointsCourse;
    cumul.etoiles += etoiles;
    cumul.pointsTotal += pointsCourse + etoiles;
    if (place === 1) cumul.victoires += 1;
    parMembre.set(idMembre, cumul);
  }

  return {
    numeroCourse,
    finParElimination,
    pions: pionsNormalises,
    parMembre,
  };
}

/**
 * Calcule le classement général avec bris d'égalité (total_points DESC, first_place_count DESC)
 * et gestion des ex-aequo (même rang, isWinner = true pour tous les co-gagnants).
 */
export function calculerClassementGeneral(scoresParMembre) {
  const liste = [...scoresParMembre].map((item) => ({
    idMembre: item.idMembre,
    totalPoints: Number(item.totalPoints ?? item.points ?? 0),
    firstPlaceCount: Number(item.firstPlaceCount ?? item.victoires ?? 0),
    starPointsTotal: Number(item.starPointsTotal ?? item.etoilesTotal ?? 0),
  }));

  const comparer = (a, b) => b.totalPoints - a.totalPoints || b.firstPlaceCount - a.firstPlaceCount;
  const tries = [...liste].sort(comparer);

  return tries.map((joueur) => {
    const meilleurs = tries.filter((autre) => comparer(autre, joueur) < 0).length;
    const finalRank = meilleurs + 1;
    return {
      ...joueur,
      finalRank,
      isWinner: finalRank === 1,
    };
  });
}

/**
 * Indique la transition après une course (1-2 -> ProchaineCourse, 3 -> PartieTerminee).
 */
export function determinerTransitionCourse(numeroCourse, nombreCourses = 3) {
  return numeroCourse < nombreCourses ? 'ProchaineCourse' : 'PartieTerminee';
}
