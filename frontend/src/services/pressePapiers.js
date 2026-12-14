// Responsabilité : copie un texte dans le presse-papiers du navigateur.

// si clipboard est absent (en http) ou refusé, on copie avec un champ temporaire
export async function copierTexte(texte) {
  try {
    await navigator.clipboard.writeText(texte);
  } catch {
    const champ = document.body.appendChild(document.createElement('textarea'));
    champ.value = texte;
    champ.select();
    document.execCommand('copy');
    champ.remove();
  }
}
