import { ResolveurDeplacement } from '../src/engine/resolveur-deplacement.js';

export function piste(...positions) {
  const personnages = ['centaure', 'bouche', 'banana', 'magicien'];
  return {
    course: { numero: 2 }, tour: { numero: 3, etape: 'deplacement' },
    idActif: 'a', finie: false, journal: [], bouges: [], arrivees: [], rochers: [7, 12, 25],
    joueurs: positions.map((position, i) => ({
      id: 'abcd'[i], idJoueur: 'abcd'[i], idPersonnage: personnages[i],
      position, etat: null, points: 4, etoiles: 0, place: null, pointsCourse: 0,
      victoires: 0, teleportations: 0,
    })),
  };
}

// Les pouvoirs restent neutres sauf si le scénario fournit un comportement précis.
export function resolveur(effets = {}, reglesCases) {
  const pouvoir = { apresDeplacement: (p) => p, apresArret: (p) => p, ...effets };
  return new ResolveurDeplacement({ pouvoirs: { obtenir: () => pouvoir }, reglesCases });
}
