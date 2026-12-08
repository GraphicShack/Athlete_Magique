// Responsabilité : les calculs sur les places du salon (places libres, choix impossibles).

export function placesLibres(nombreJoueurs, placesMax) {
  const combien = Math.max(placesMax - nombreJoueurs, 0);
  return Array.from({ length: combien }, (_, i) => nombreJoueurs + i + 1);
}

// les nb de places plus petits que le nb de joueurs, genre 2 s'il y a 3 joueurs
export function nombresImpossibles(nombres, nombreJoueurs) {
  return nombres.filter((n) => n < nombreJoueurs);
}
