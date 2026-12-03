// TEMPORAIRE : bot simple en attendant la stratégie de la personne 4.

import { StrategieBot } from '../contrats/StrategieBot.js';
import { unAuHasard } from '../services/outils/hasard.js';
import { choisirAction } from './moteurTemporaire/bot.js';

export class BotSimple extends StrategieBot {
  #tirer;

  constructor({ tirer = Math.random } = {}) {
    super();
    this.#tirer = tirer;
  }

  choisirPersonnage({ personnagesLibres }) {
    return unAuHasard(personnagesLibres, this.#tirer);
  }

  choisirAction(etatCourse) {
    return choisirAction(etatCourse);
  }

  repondreDuel() {
    return true; // un duel, ça se tente toujours
  }
}
