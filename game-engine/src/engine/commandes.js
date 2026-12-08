import { exiger } from '../utils/erreurs.js';

/** Patron Command : chaque action délègue à l'opération de domaine appropriée. */
class Commande {
  constructor(types) { this.types = types; }
  executer() { throw new Error('Commande abstraite.'); }
}

class CommandeCommencer extends Commande {
  constructor() { super(['COMMENCER']); }
  executer(partie, _cible, { gestionnaireTour }) { return gestionnaireTour.commencer(partie); }
}

class CommandePasserPouvoir extends Commande {
  constructor() { super(['PASSER_POUVOIR']); }
  executer(partie, _cible, { gestionnaireTour }) { return gestionnaireTour.passerPouvoir(partie); }
}

class CommandeHypnotiser extends Commande {
  constructor() { super(['HYPNOTISER']); }
  executer(partie, cible, contexte) {
    return contexte.pouvoirs.obtenir('hypnotiste').hypnotiser(partie, cible, contexte);
  }
}

class CommandeRassembler extends Commande {
  constructor() { super(['RASSEMBLER']); }
  executer(partie, _cible, contexte) {
    return contexte.pouvoirs.obtenir('partyanimal').rassembler(partie, contexte);
  }
}

class CommandeLancer extends Commande {
  constructor() { super(['LANCER', 'RELANCER']); }
  executer(partie, _cible, { gestionnaireTour, aleatoire }) {
    return gestionnaireTour.lancer(partie, aleatoire);
  }
}

class CommandeGarder extends Commande {
  constructor() { super(['GARDER']); }
  executer(partie, _cible, { gestionnaireTour }) { return gestionnaireTour.garder(partie); }
}

class CommandeDoubler extends Commande {
  constructor() { super(['DOUBLER']); }
  executer(partie, _cible, contexte) {
    return contexte.pouvoirs.obtenir('scientifique').doubler(partie, contexte);
  }
}

class CommandeEchanger extends Commande {
  constructor() { super(['ECHANGER']); }
  executer(partie, cible, contexte) {
    return contexte.pouvoirs.obtenir('flipflop').echanger(partie, cible, contexte);
  }
}

class CommandeAvancer extends Commande {
  constructor() { super(['AVANCER']); }
  executer(partie, _cible, { gestionnaireTour }) { return gestionnaireTour.avancer(partie); }
}

class CommandeFinirTour extends Commande {
  constructor() { super(['FINIR_TOUR']); }
  executer(partie, _cible, { gestionnaireTour }) { return gestionnaireTour.finirTour(partie); }
}

/** On peut enregistrer une nouvelle commande sans modifier jouerAction. */
export class RegistreCommandes {
  constructor(commandes = [
    new CommandeCommencer(), new CommandePasserPouvoir(),
    new CommandeHypnotiser(), new CommandeRassembler(),
    new CommandeLancer(), new CommandeGarder(), new CommandeDoubler(),
    new CommandeEchanger(), new CommandeAvancer(), new CommandeFinirTour(),
  ]) {
    this.commandes = new Map();
    for (const commande of commandes) {
      for (const type of commande.types) this.commandes.set(type, commande);
    }
  }

  obtenir(type) {
    const commande = this.commandes.get(type);
    exiger(!!commande, 'Action inconnue.', 'ACTION_INCONNUE');
    return commande;
  }
}
