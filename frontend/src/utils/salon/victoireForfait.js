// Un joueur part en pleine partie (et l'hôte, ou il ne reste qu'un humain) : victoire par forfait.

export const estVictoireForfait = (avis) => avis?.type === 'victoire';

// « Zoé » → « Tu gagnes », « Zoé, Max » → « Vous gagnez à 2 : Zoé et Max ».
export function texteGagnants(gagnants) {
  if (gagnants.length === 1) return 'Tu gagnes la partie !';
  const debut = gagnants.slice(0, -1).join(', ');
  return `Vous gagnez à ${gagnants.length} : ${debut} et ${gagnants.at(-1)} !`;
}
