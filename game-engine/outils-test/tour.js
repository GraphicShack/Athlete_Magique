import { GestionnaireTour } from '../src/engine/gestionnaire-tour.js';
import { RegistrePouvoirs } from '../src/characters/pouvoirs/registre-pouvoirs.js';

export function gestionnaire(options = {}) {
  return new GestionnaireTour({
    pouvoirs: new RegistrePouvoirs(),
    duels: { proposerDuels: (partie) => partie },
    ...options,
  });
}

export function partieTour(etape, personnage = 'banana') {
  return {
    course: { numero: 1 }, journal: [], finie: false, duel: null, idActif: 'a',
    joueurs: [
      { id: 'a', idPersonnage: personnage, position: 3, etat: null },
      { id: 'b', idPersonnage: 'centaure', position: 5, etat: null },
      { id: 'c', idPersonnage: 'magicien', position: 6, etat: null },
    ],
    tour: {
      numero: 4, etape, actions: [], pouvoirActif: false, trebucheApres: false,
      de: { valeur: null, lancers: 0 }, cases: null,
    },
  };
}
