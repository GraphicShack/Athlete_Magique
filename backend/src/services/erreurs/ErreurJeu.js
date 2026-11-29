// Une demande refusée : un code et un message pour le joueur.

export const CODES = Object.freeze({
  DONNEES_INVALIDES: 'DONNEES_INVALIDES',
  AUCUN_SALON: 'AUCUN_SALON',
  SALON_INTROUVABLE: 'SALON_INTROUVABLE',
  SALON_PLEIN: 'SALON_PLEIN',
  PARTIE_COMMENCEE: 'PARTIE_COMMENCEE',
  PAS_MAINTENANT: 'PAS_MAINTENANT',
  PAS_TON_TOUR: 'PAS_TON_TOUR',
  ACTION_REFUSEE: 'ACTION_REFUSEE',
  PERSONNAGE_PRIS: 'PERSONNAGE_PRIS',
  ERREUR_INTERNE: 'ERREUR_INTERNE',
});

export class ErreurJeu extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'ErreurJeu';
    this.code = code;
  }
}

export function refuser(code, message) {
  throw new ErreurJeu(code, message);
}
