// Heuristiques de décision pour les 10 personnages, avec protection contre les actions illégales et blocages.

const CASE_ARRIVEE = 31;
const CASES_ETOILE = new Set([10, 20]);

function idProprietaire(pionOuId) {
  if (pionOuId && typeof pionOuId === 'object') {
    if (typeof pionOuId.idJoueur === 'string' && pionOuId.idJoueur) return pionOuId.idJoueur;
    if (typeof pionOuId.idMembre === 'string' && pionOuId.idMembre) return pionOuId.idMembre;
    pionOuId = pionOuId.id;
  }
  if (typeof pionOuId !== 'string') return '';
  return pionOuId.split(/[-:]/)[0];
}

export function memeProprietaire(pionOuIdA, pionOuIdB) {
  const a = idProprietaire(pionOuIdA);
  const b = idProprietaire(pionOuIdB);
  return Boolean(a && b && a === b);
}

function trouverPion(etatCourse, idPion) {
  return etatCourse?.joueurs?.find((j) => j.id === idPion) ?? null;
}

function pionsEnCourse(etatCourse) {
  return (etatCourse?.joueurs ?? []).filter((j) => j.etat !== 'elimine' && j.position < CASE_ARRIVEE);
}

function depasseBanana(etatCourse, depart, arrivee, idMoi) {
  if (arrivee <= depart) return false;
  return pionsEnCourse(etatCourse).some(
    (j) => j.id !== idMoi && j.idPersonnage === 'banana' && j.position > depart && j.position < arrivee
  );
}

function flipFlopElimineAllie(etatCourse, moi, cible) {
  if (cible?.idPersonnage !== 'bouche') return false;
  const surMaCase = pionsEnCourse(etatCourse).filter(
    (j) => j.id !== moi.id && j.id !== cible.id && j.position === moi.position
  );
  return surMaCase.length === 1 && memeProprietaire(surMaCase[0], moi);
}

function estCaseRocher(etatCourse, caseCible) {
  return Array.isArray(etatCourse?.rochers) && etatCourse.rochers.includes(caseCible);
}

function estCaseEtoile(caseCible) {
  return CASES_ETOILE.has(caseCible);
}

function adversairesDepuisCibles(etatCourse, ciblesPossibles = [], moiOuId) {
  const candidats = ciblesPossibles
    .map((id) => trouverPion(etatCourse, id))
    .filter(Boolean);

  const adversaires = candidats.filter((c) => !memeProprietaire(c, moiOuId));
  return adversaires.length > 0 ? adversaires : candidats;
}

function bonusDeplacementStatique(moi, etatCourse) {
  if (!moi) return 0;
  if (moi.idPersonnage === 'lievre') return 2;
  if (moi.idPersonnage === 'partyanimal') {
    const voisins = pionsEnCourse(etatCourse).filter((j) => j.id !== moi.id && j.position === moi.position).length;
    return voisins;
  }
  return 0;
}

function evaluerMagicien(etatCourse, moi) {
  const valeurDe = etatCourse.tour?.de?.valeur ?? 0;
  const cases = valeurDe + bonusDeplacementStatique(moi, etatCourse);
  const arrivee = Math.min(moi.position + cases, CASE_ARRIVEE);

  if (arrivee >= CASE_ARRIVEE) return 'GARDER';
  if (estCaseEtoile(arrivee)) return 'GARDER';
  if (estCaseRocher(etatCourse, arrivee)) return valeurDe <= 4 ? 'RELANCER' : 'GARDER';
  if (depasseBanana(etatCourse, moi.position, arrivee, moi.id)) return valeurDe <= 4 ? 'RELANCER' : 'GARDER';
  return valeurDe <= 3 ? 'RELANCER' : 'GARDER';
}

function evaluerScientifique(etatCourse, moi) {
  const valeurDe = etatCourse.tour?.de?.valeur ?? 0;
  const simple = Math.min(moi.position + valeurDe, CASE_ARRIVEE);
  const double = Math.min(moi.position + valeurDe * 2, CASE_ARRIVEE);

  if (simple >= CASE_ARRIVEE) return 'GARDER';
  if (double >= CASE_ARRIVEE) return 'DOUBLER';
  if (estCaseEtoile(double) && valeurDe >= 3) return 'DOUBLER';
  if (
    (estCaseRocher(etatCourse, simple) || depasseBanana(etatCourse, moi.position, simple, moi.id)) &&
    !estCaseRocher(etatCourse, double)
  ) {
    return 'DOUBLER';
  }
  if (estCaseRocher(etatCourse, double) && valeurDe <= 4) return 'GARDER';
  return valeurDe >= 4 ? 'DOUBLER' : 'GARDER';
}

function choisirCibleFlipFlop(etatCourse, moi, ciblesPossibles = []) {
  const candidats = adversairesDepuisCibles(etatCourse, ciblesPossibles, moi)
    .filter((c) => !memeProprietaire(c, moi))
    .filter((c) => !flipFlopElimineAllie(etatCourse, moi, c))
    .sort((a, b) => b.position - a.position);

  if (candidats.length === 0) return null;
  const leader = candidats[0];
  const avance = leader.position - moi.position;

  if (avance >= 5) return leader.id;
  if (leader.position >= 25 && avance >= 3) return leader.id;
  if (moi.position <= 5 && avance >= 4) return leader.id;
  return null;
}

function choisirCibleHypnotiste(etatCourse, moi, ciblesPossibles = []) {
  const dejaSurMaCase = pionsEnCourse(etatCourse).filter((j) => j.id !== moi.id && j.position === moi.position);

  const candidats = adversairesDepuisCibles(etatCourse, ciblesPossibles, moi)
    .filter((c) => !memeProprietaire(c, moi))
    .filter((c) => {
      // Interdit de téléporter B.O.U.C.H.E. sur notre case si nous y sommes seul !
      if (c.idPersonnage === 'bouche' && dejaSurMaCase.length === 0) return false;
      return true;
    })
    .sort((a, b) => b.position - a.position);

  if (candidats.length === 0) return null;
  const leader = candidats[0];
  const avance = leader.position - moi.position;

  if (avance >= 3) return leader.id;
  if (leader.position >= 24 && avance >= 2) return leader.id;
  return null;
}

function actionEstValide(actions, choix) {
  if (!choix || !choix.type) return false;
  const permise = actions.find((a) => a.type === choix.type);
  if (!permise) return false;
  if (Array.isArray(permise.ciblesPossibles)) {
    return permise.ciblesPossibles.includes(choix.cible);
  }
  return true;
}

function actionRepli(actions, etatCourse, moiOuId) {
  const priorite = ['AVANCER', 'LANCER', 'GARDER', 'COMMENCER', 'RASSEMBLER', 'PASSER_POUVOIR', 'FINIR_TOUR'];
  const choisie = priorite.map((type) => actions.find((a) => a.type === type)).find(Boolean) ?? actions[0];
  if (!choisie) return { type: 'FINIR_TOUR', cible: undefined };

  if (Array.isArray(choisie.ciblesPossibles) && choisie.ciblesPossibles.length > 0) {
    const candidats = adversairesDepuisCibles(etatCourse, choisie.ciblesPossibles, moiOuId).sort(
      (a, b) => b.position - a.position
    );
    return { type: choisie.type, cible: (candidats[0]?.id ?? choisie.ciblesPossibles[0]) };
  }
  return { type: choisie.type, cible: undefined };
}

/**
 * Décide de l'action d'un bot pendant son tour en couvrant les 10 pouvoirs et en garantissant la légalité.
 */
export function choisirActionTactique(etatCourse, idPion) {
  const actions = etatCourse?.tour?.actions ?? [];
  if (actions.length === 0) {
    throw new Error('Aucune action disponible pour le bot.');
  }

  const moiId = idPion ?? etatCourse.idActif;
  const moi = trouverPion(etatCourse, moiId);
  if (!moi) {
    return actionRepli(actions, etatCourse, moiId);
  }

  let proposition = null;
  const actionParType = (type) => actions.find((a) => a.type === type);

  // 1. Magicien (étape lancer après 1er lancer)
  if (actionParType('RELANCER') && actionParType('GARDER')) {
    const decision = evaluerMagicien(etatCourse, moi);
    proposition = { type: decision, cible: undefined };
  }

  // 2. Scientifique Fusé (étape lancer après lancer final)
  if (!proposition && actionParType('DOUBLER') && actionParType('GARDER')) {
    const decision = evaluerScientifique(etatCourse, moi);
    proposition = { type: decision, cible: undefined };
  }

  // 3. Flip Flop (étape lancer avant premier lancer)
  if (!proposition && actionParType('ECHANGER') && actionParType('LANCER')) {
    const cible = choisirCibleFlipFlop(etatCourse, moi, actionParType('ECHANGER').ciblesPossibles);
    proposition = cible ? { type: 'ECHANGER', cible } : { type: 'LANCER', cible: undefined };
  }

  // 4. Hypnotiste (étape début)
  if (!proposition && actionParType('HYPNOTISER')) {
    const cible = choisirCibleHypnotiste(etatCourse, moi, actionParType('HYPNOTISER').ciblesPossibles);
    if (cible) {
      proposition = { type: 'HYPNOTISER', cible };
    } else if (actionParType('PASSER_POUVOIR')) {
      proposition = { type: 'PASSER_POUVOIR', cible: undefined };
    }
  }

  // 5. Party Animal (étape début : RASSEMBLER)
  if (!proposition && actionParType('RASSEMBLER')) {
    proposition = { type: 'RASSEMBLER', cible: undefined };
  }

  if (actionEstValide(actions, proposition)) {
    return proposition;
  }

  return actionRepli(actions, etatCourse, moi);
}

/**
 * Décide si le Duelliste accepte ou refuse un duel proposé.
 */
export function evaluerDuelTactique(etatCourse, idPion) {
  const duel = etatCourse?.duel;
  if (!duel) return true;

  const moiId = idPion ?? duel.idDuelliste;
  const moi = trouverPion(etatCourse, moiId);
  const cible = trouverPion(etatCourse, duel.idCible);
  if (!moi || !cible) return true;

  const caseApresVictoire = Math.min(moi.position + 2, CASE_ARRIVEE);

  // Éviter de gagner un duel pour tomber immédiatement sur un rocher ou dépasser Banana (sauf si arrivée ou étoile).
  if (caseApresVictoire < CASE_ARRIVEE && !estCaseEtoile(caseApresVictoire)) {
    if (estCaseRocher(etatCourse, caseApresVictoire)) return false;
    if (depasseBanana(etatCourse, moi.position, caseApresVictoire, moi.id)) return false;
  }

  // Contre un pion allié (mode 2 joueurs) : accepter si ça aide à avancer vers une case sûre/arrivée.
  if (memeProprietaire(moi, cible)) {
    return caseApresVictoire >= CASE_ARRIVEE || estCaseEtoile(caseApresVictoire) || !estCaseRocher(etatCourse, caseApresVictoire);
  }

  // Le Duelliste gagne les égalités (58.3 % de chances de victoire), avantage statistique naturel.
  return true;
}
