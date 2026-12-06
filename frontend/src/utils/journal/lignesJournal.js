// Responsabilité : transforme les événements reçus en lignes à afficher dans le journal.

import { texteEvenement } from '@/utils/journal/texteEvenement.js';

// evenements du plus vieux au plus récent, send back les lignes avec le plus récent en premier
export function lignesJournal(evenements, joueurs) {
  return [...evenements].reverse().map((evenement) => ({
    id: evenement.id,
    tour: evenement.tour,
    texte: texteEvenement(evenement, joueurs),
  }));
}
