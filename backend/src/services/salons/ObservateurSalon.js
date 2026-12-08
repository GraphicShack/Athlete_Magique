// Ce qu'un salon annonce à ses observateurs (chaque méthode ne fait rien par défaut).

export class ObservateurSalon {
  // salon:etat
  salonChange(salon) {}

  // selection:etat
  selectionChangee(salon) {}

  // partie:etat
  courseChangee(salon) {}

  // course:fin
  courseFinie(salon, resultat) {}

  // salon:avis à tout le monde
  avis(salon, avis) {}

  // Retiré, ou il a quitté.
  membreRetire(salon, idMembre, avis) {}

  // L'hôte est parti.
  salonFerme(salon, avis) {}

  // Début d'une nouvelle partie (3 courses).
  partieDemarree(salon, info) {}

  // Détail complet d'une course terminée (pour persistance MySQL).
  courseTermineeDetail(salon, detail) {}

  // Un joueur a abandonné et est remplacé par un bot.
  membreRemplaceParBot(salon, membre) {}

  // Partie interrompue avant la fin (forfait, annulation, hôte parti).
  partieAbandonnee(salon, info) {}

  // Après la 3e course : { code, date, joueurs }
  partieTerminee(salon, partie) {}
}
