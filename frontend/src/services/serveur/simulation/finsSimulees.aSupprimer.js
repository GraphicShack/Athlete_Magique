// Responsabilité : préparer le message de fin avec les classements du moteur.

import { NOMBRE_COURSES } from '@athlete-magique/game-engine';
import { moteur } from './moteur.js';

export function resultatCourse(partie) {
  return {
    ...moteur.resultatCourse(partie),
    ...(partie.course.numero === NOMBRE_COURSES ? moteur.classementFinal(partie) : {}),
    pions: partie.joueurs,
  };
}
