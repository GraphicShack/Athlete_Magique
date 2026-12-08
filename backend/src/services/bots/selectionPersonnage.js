// Sélection tactique des personnages pour les bots (1 pion ou 2 pions complémentaires en mode 2 joueurs).

import { unAuHasard } from '../outils/hasard.js';

const SCORES_BASE = Object.freeze({
  lievre: 95,
  magicien: 90,
  scientifique: 85,
  duelliste: 82,
  centaure: 80,
  hypnotiste: 76,
  flipflop: 72,
  partyanimal: 68,
  bouche: 64,
  banana: 58,
});

const SYNERGIES_PAIRE = Object.freeze({
  bouche: new Set(['hypnotiste', 'partyanimal']),
  hypnotiste: new Set(['bouche', 'duelliste']),
  partyanimal: new Set(['bouche', 'duelliste']),
  duelliste: new Set(['hypnotiste', 'partyanimal']),
  lievre: new Set(['centaure', 'scientifique', 'magicien']),
  magicien: new Set(['lievre', 'scientifique']),
  scientifique: new Set(['lievre', 'magicien']),
});

function proprietairePion(idPion) {
  return typeof idPion === 'string' ? idPion.split(/[-:]/)[0] : '';
}

/**
 * Choisit le personnage le plus pertinent parmi `personnagesLibres`.
 */
export function choisirPersonnageTactique(
  { idPion = '', personnagesLibres = [], choixActuels = [], numeroCourse = 1 } = {},
  { tirer = Math.random } = {}
) {
  if (!Array.isArray(personnagesLibres) || personnagesLibres.length === 0) {
    throw new Error('Aucun personnage libre à choisir pour le bot.');
  }

  const monProprio = proprietairePion(idPion);
  const dejaPrisParMoi = choixActuels
    .filter(({ idJoueur }) => monProprio && proprietairePion(idJoueur) === monProprio)
    .map(({ idPersonnage }) => idPersonnage);

  let meilleurScore = -Infinity;
  let meilleurs = [];

  for (const idPersonnage of personnagesLibres) {
    let score = SCORES_BASE[idPersonnage] ?? 50;

    // En 3e course (5 pts / 3 pts), privilégier les gros accélérateurs.
    if (numeroCourse === 3 && ['lievre', 'scientifique', 'magicien'].includes(idPersonnage)) {
      score += 8;
    }

    // Mode 2 joueurs : synergie avec mon 1er personnage déjà choisi.
    for (const allie of dejaPrisParMoi) {
      if (SYNERGIES_PAIRE[allie]?.has(idPersonnage)) {
        score += 14;
      }
    }

    if (score > meilleurScore) {
      meilleurScore = score;
      meilleurs = [idPersonnage];
    } else if (score === meilleurScore) {
      meilleurs.push(idPersonnage);
    }
  }

  return unAuHasard(meilleurs, tirer);
}
