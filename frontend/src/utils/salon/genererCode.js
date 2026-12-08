// Responsabilité : invente un code de salon au hasard (ex. KZ4P7Q).

// les caractères permis, lettres pis chiffres sans 0, O, 1 pis I
export const CARACTERES_CODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

// le nb de caractères d'un code
export const LONGUEUR_CODE = 6;

// tire des caractères au hasard parmi ceux permis
export function genererCode(longueur = LONGUEUR_CODE) {
  let code = '';
  for (let i = 0; i < longueur; i += 1) {
    code += CARACTERES_CODE[Math.floor(Math.random() * CARACTERES_CODE.length)];
  }
  return code;
}
