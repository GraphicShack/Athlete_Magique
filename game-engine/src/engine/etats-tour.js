/** Patron State : chaque étape décide des actions qu'elle permet. */
class EtatTour {
  constructor(nom) { this.nom = nom; }
  actionsDisponibles() { return []; }
}

export class EtatDebut extends EtatTour {
  constructor() { super('debut'); }

  actionsDisponibles({ pouvoir, cibles }) {
    return pouvoir.actionsDebut({ cibles }) ?? [{ type: 'COMMENCER' }];
  }
}

export class EtatLancer extends EtatTour {
  constructor() { super('lancer'); }

  actionsDisponibles({ pouvoir, cibles, de }) {
    if (de.lancers === 0) {
      return pouvoir.actionsLancer({ cibles, de }) ?? [{ type: 'LANCER' }];
    }
    return pouvoir.actionsLancer({ cibles, de }) ?? [{ type: 'AVANCER' }];
  }
}

export class EtatDeplacement extends EtatTour {
  constructor() { super('deplacement'); }
  actionsDisponibles() { return [{ type: 'AVANCER' }]; }
}

export class EtatFin extends EtatTour {
  constructor() { super('fin'); }
  actionsDisponibles() { return [{ type: 'FINIR_TOUR' }]; }
}

/** L'orchestrateur choisit un état sans tester tous les noms d'étapes. */
export class RegistreEtats {
  constructor(etats = [new EtatDebut(), new EtatLancer(), new EtatDeplacement(), new EtatFin()]) {
    this.etats = new Map(etats.map((etat) => [etat.nom, etat]));
  }

  obtenir(nom) { return this.etats.get(nom); }
}
