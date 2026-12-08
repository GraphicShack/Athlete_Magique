import { RegistrePouvoirs } from '../characters/pouvoirs/registre-pouvoirs.js';
import { FabriqueCourse } from '../factories/fabrique-course.js';
import { FabriqueSelection } from '../factories/fabrique-selection.js';
import { Selection } from '../models/selection.js';
import { ResolveurDeplacement } from './resolveur-deplacement.js';
import { GestionnaireDuel } from './gestionnaire-duel.js';
import { GestionnaireTour } from './gestionnaire-tour.js';
import { CalculateurClassement } from './calculateur-classement.js';

/** Façade : le serveur n'a pas à connaître les services internes du moteur. */
export class MoteurJeu {
  constructor({
    aleatoire = Math.random,
    pouvoirs = new RegistrePouvoirs(),
    deplacement = null, duels = null, tours = null,
    fabriqueCourse = new FabriqueCourse(),
    fabriqueSelection = new FabriqueSelection(),
    classement = new CalculateurClassement(),
  } = {}) {
    this.aleatoire = aleatoire;
    this.pouvoirs = pouvoirs;
    this.deplacement = deplacement ?? new ResolveurDeplacement({ pouvoirs });
    this.duels = duels ?? new GestionnaireDuel({ pouvoirs, deplacement: this.deplacement });
    this.tours = tours ?? new GestionnaireTour({ pouvoirs, deplacement: this.deplacement, duels: this.duels });
    this.fabriqueCourse = fabriqueCourse;
    this.fabriqueSelection = fabriqueSelection;
    this.classement = classement;
  }

  creerSelection(numero, joueurs, idMoi = null, options = {}) {
    return this.fabriqueSelection.creer(numero, joueurs, idMoi, {
      ...options, aleatoire: options.aleatoire ?? this.aleatoire,
    });
  }

  choisirPersonnage(selection, idPersonnage, idJoueur = selection.idChoisit) {
    return new Selection(selection).choisir(idPersonnage, idJoueur).toJSON();
  }

  creerCourse(numero, joueurs, choix, idMoi = null, options = {}) {
    const partie = this.fabriqueCourse.creer(numero, joueurs, choix, idMoi, {
      ...options, aleatoire: options.aleatoire ?? this.aleatoire,
    });
    return this.tours.completer(partie);
  }

  jouerAction(partie, type, cible = undefined, options = {}) {
    return this.tours.jouerAction(partie, type, cible, {
      ...options, aleatoire: options.aleatoire ?? this.aleatoire,
    });
  }

  jouerReponseDuel(partie, accepter, options = {}) {
    return this.tours.jouerReponseDuel(partie, accepter, {
      ...options, aleatoire: options.aleatoire ?? this.aleatoire,
    });
  }

  jouerFinDuel(partie) { return this.tours.jouerFinDuel(partie); }
  resultatCourse(partie, options = {}) {
    return this.classement.resultatCourse(partie, {
      ...options, aleatoire: options.aleatoire ?? this.aleatoire,
    });
  }
  classementFinal(partie) { return this.classement.classementFinal(partie); }
  joueursPourCourseSuivante(partie) { return this.classement.joueursPourCourseSuivante(partie); }
}
