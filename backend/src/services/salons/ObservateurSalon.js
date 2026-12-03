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

  // Après la 3e course : { code, date, joueurs }
  partieTerminee(salon, partie) {}
}
