// Chaque appel fournit la prochaine valeur prévue par le scénario.
export function sequence(...valeurs) {
  let indice = 0;
  return () => {
    if (indice >= valeurs.length) throw new Error('Tirage supplémentaire imprévu.');
    return valeurs[indice++];
  };
}

export function joueurs(...points) {
  return points.map((score, i) => ({ id: `j${i + 1}`, points: score }));
}
