// Stratégie officielle des bots (Personne 4) : sélection, 10 pouvoirs et duels.

import { StrategieBot } from '../../contrats/StrategieBot.js';
import { choisirPersonnageTactique } from './selectionPersonnage.js';
import { choisirActionTactique, evaluerDuelTactique } from './heuristiquesPouvoirs.js';

export class BotTactique extends StrategieBot {
  #tirer;

  constructor({ tirer = Math.random } = {}) {
    super();
    this.#tirer = tirer;
    this.nom = 'tactique_v1';
  }

  choisirPersonnage(contexte) {
    return choisirPersonnageTactique(contexte, { tirer: this.#tirer });
  }

  choisirAction(etatCourse, idPion) {
    return choisirActionTactique(etatCourse, idPion);
  }

  repondreDuel(etatCourse, idPion) {
    return evaluerDuelTactique(etatCourse, idPion);
  }
}
