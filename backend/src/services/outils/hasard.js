// Mélanger et tirer au hasard.

export function melanger(liste, tirer = Math.random) {
  const melangee = [...liste];
  for (let i = melangee.length - 1; i > 0; i -= 1) {
    const j = Math.floor(tirer() * (i + 1));
    [melangee[i], melangee[j]] = [melangee[j], melangee[i]];
  }
  return melangee;
}

export function unAuHasard(liste, tirer = Math.random) {
  return liste[Math.floor(tirer() * liste.length)];
}
