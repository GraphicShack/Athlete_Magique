import { RegistrePouvoirs } from './pouvoirs/registre-pouvoirs.js';

export const ETAPE_DU_POUVOIR = Object.freeze({
  hypnotiste: 'debut', partyanimal: 'debut',
  magicien: 'lancer', scientifique: 'lancer', flipflop: 'lancer',
  lievre: 'deplacement', centaure: 'deplacement',
});

const registre = new RegistrePouvoirs();
export function bonusDeplacement(partie, personnage) {
  return registre.obtenir(personnage.idPersonnage).bonusDeplacement(partie, personnage);
}
