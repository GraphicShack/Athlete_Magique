// Génère un code de salon (mêmes caractères que l'interface).

export const CARACTERES = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const LONGUEUR = 6;

export function genererCode(tirer = Math.random) {
  let code = '';
  for (let i = 0; i < LONGUEUR; i += 1) {
    code += CARACTERES[Math.floor(tirer() * CARACTERES.length)];
  }
  return code;
}
