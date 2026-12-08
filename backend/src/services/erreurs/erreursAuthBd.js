// Codes d'erreur REST et statuts HTTP pour l'authentification, les invités et la persistance MySQL.

import { CODES, ErreurJeu } from './ErreurJeu.js';

export const CODES_API = Object.freeze({
  ...CODES,
  NON_AUTHENTIFIE: 'NON_AUTHENTIFIE',
  NON_AUTORISE: 'NON_AUTORISE',
  IDENTIFIANTS_INVALIDES: 'IDENTIFIANTS_INVALIDES',
  CONFLIT: 'CONFLIT',
  INTROUVABLE: 'INTROUVABLE',
});

const STATUT_HTTP_PAR_CODE = Object.freeze({
  [CODES_API.DONNEES_INVALIDES]: 400,
  [CODES_API.NON_AUTHENTIFIE]: 401,
  [CODES_API.IDENTIFIANTS_INVALIDES]: 401,
  [CODES_API.NON_AUTORISE]: 403,
  [CODES_API.SALON_INTROUVABLE]: 404,
  [CODES_API.INTROUVABLE]: 404,
  [CODES_API.CONFLIT]: 409,
  [CODES_API.ERREUR_INTERNE]: 500,
});

export class ErreurApi extends ErreurJeu {
  constructor(code, message, statutHttp = undefined) {
    super(code, message);
    this.name = 'ErreurApi';
    this.statutHttp = statutHttp ?? STATUT_HTTP_PAR_CODE[code] ?? 400;
  }
}

export function refuserApi(code, message, statutHttp = undefined) {
  throw new ErreurApi(code, message, statutHttp);
}

export function statutHttpErreur(erreur) {
  if (erreur instanceof ErreurApi) return erreur.statutHttp;
  if (erreur instanceof ErreurJeu) return STATUT_HTTP_PAR_CODE[erreur.code] ?? 400;
  if (erreur?.type === 'entity.parse.failed' || erreur?.status === 400 || erreur?.statusCode === 400) {
    return 400;
  }
  return 500;
}
