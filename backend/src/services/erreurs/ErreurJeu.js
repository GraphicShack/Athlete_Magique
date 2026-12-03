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
  NON_AUTHENTIFIE: 'NON_AUTHENTIFIE',
  NON_AUTORISE: 'NON_AUTORISE',
  IDENTIFIANTS_INVALIDES: 'IDENTIFIANTS_INVALIDES',
  CONFLIT: 'CONFLIT',
  INTROUVABLE: 'INTROUVABLE',
  ERREUR_INTERNE: 'ERREUR_INTERNE',
});

const STATUT_HTTP_PAR_CODE = Object.freeze({
  [CODES.DONNEES_INVALIDES]: 400,
  [CODES.NON_AUTHENTIFIE]: 401,
  [CODES.IDENTIFIANTS_INVALIDES]: 401,
  [CODES.NON_AUTORISE]: 403,
  [CODES.SALON_INTROUVABLE]: 404,
  [CODES.INTROUVABLE]: 404,
  [CODES.CONFLIT]: 409,
  [CODES.ERREUR_INTERNE]: 500,
});

export class ErreurJeu extends Error {
  constructor(code, message, statutHttp = undefined) {
    super(message);
    this.name = 'ErreurJeu';
    this.code = code;
    this.statutHttp = statutHttp ?? STATUT_HTTP_PAR_CODE[code] ?? 400;
  }
}

export function refuser(code, message, statutHttp = undefined) {
  throw new ErreurJeu(code, message, statutHttp);
}

export function statutHttpErreur(erreur) {
  if (erreur instanceof ErreurJeu) return erreur.statutHttp;
  return 500;
}
