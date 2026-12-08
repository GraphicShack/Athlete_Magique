export function tirerIndice(taille, aleatoire = Math.random) {
  if (!Number.isInteger(taille) || taille <= 0) throw new RangeError('Taille invalide.');
  const valeur = aleatoire();
  if (!Number.isFinite(valeur) || valeur < 0 || valeur >= 1) {
    throw new RangeError('La fonction aléatoire doit retourner un nombre entre 0 (inclus) et 1 (exclu).');
  }
  return Math.floor(valeur * taille);
}

export const lancerUnDe = (aleatoire = Math.random) => 1 + tirerIndice(6, aleatoire);

export function melanger(liste, aleatoire = Math.random) {
  const resultat = [...liste];
  for (let i = resultat.length - 1; i > 0; i -= 1) {
    const j = tirerIndice(i + 1, aleatoire);
    [resultat[i], resultat[j]] = [resultat[j], resultat[i]];
  }
  return resultat;
}
