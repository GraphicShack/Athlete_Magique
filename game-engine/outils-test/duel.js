import { GestionnaireDuel } from '../src/engine/gestionnaire-duel.js';
import { RegistrePouvoirs } from '../src/characters/pouvoirs/registre-pouvoirs.js';
import { piste, resolveur } from './piste.js';

export function gestionnaireDuel(deplacement = resolveur()) {
  return new GestionnaireDuel({ pouvoirs: new RegistrePouvoirs(), deplacement });
}

export function paire(idCible) {
  return { idDuelliste: 'a', idCible };
}

export function situation(position = 8, autre = 15) {
  const p = piste(position, position, autre);
  p.joueurs[0].idPersonnage = 'duelliste';
  p.joueurs[1].idPersonnage = 'magicien';
  p.joueurs[2].idPersonnage = 'lievre';
  p.idActif = 'b';
  p.tour.etape = 'fin';
  p.tour.actions = [];
  return { ...p, bouges: ['b'], nombreDuels: 0, duel: null, duelsEnAttente: [] };
}

export function enAttente(position, autre) {
  return {
    ...situation(position, autre), bouges: [], nombreDuels: 1,
    duel: { id: 'd1', ...paire('b'), valeurs: null, gagnant: null },
  };
}

export function resolu(gagnant, position, autre) {
  const p = enAttente(position, autre);
  const valeurs = gagnant === 'a' ? { a: 6, b: 2 } : { a: 2, b: 6 };
  return { ...p, duel: { ...p.duel, valeurs, gagnant } };
}
