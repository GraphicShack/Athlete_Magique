// L'hôte a quitté en pleine partie : ceux qui restent gagnent par forfait.

export const estVictoireForfait = (avis) => avis?.type === 'ferme' && avis.gagnants?.length > 0;

// « Zoé » → « Tu gagnes », « Zoé, Max » → « Vous gagnez à 2 : Zoé et Max ».
export function texteGagnants(gagnants) {
  if (gagnants.length === 1) return 'Tu gagnes la partie !';
  const debut = gagnants.slice(0, -1).join(', ');
  return `Vous gagnez à ${gagnants.length} : ${debut} et ${gagnants.at(-1)} !`;
}
