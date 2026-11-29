// Pauses du serveur, en ms.

export const PAUSES_BOTS = Object.freeze({ lente: 3500, normale: 2000, rapide: 1000 });
export const VITESSES = Object.freeze(Object.keys(PAUSES_BOTS));
export const VITESSE_PAR_DEFAUT = 'normale';

export const PAUSE_DUEL = 5000; // le temps de voir les dés du duel rouler, pis le résultat
export const PAUSE_FIN_COURSE = 3000; // le temps de voir le dernier pion arriver
export const PAUSE_AVANT_COURSE = 1500; // le temps de voir le dernier choix de personnage
