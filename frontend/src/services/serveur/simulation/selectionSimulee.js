// Responsabilité : choisir un personnage libre pour les autres joueurs simulés.

export function persoLibre(selection) {
  const libres = selection.personnagesTires.filter(
    (id) => !selection.choix.some(({ idPersonnage }) => idPersonnage === id),
  );
  return libres[Math.floor(Math.random() * libres.length)];
}
