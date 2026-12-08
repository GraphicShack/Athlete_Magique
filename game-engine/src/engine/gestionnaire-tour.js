import { DEBUT_DE_TOUR, RELANCES_MAX } from '../rules/constantes.js';
import {
  actif, autresEnCourse, changerJoueur, changerTour,
  enCourse, noter, parPouvoir,
} from '../models/etat.js';
import { lancerUnDe } from '../utils/aleatoire.js';
import { exiger } from '../utils/erreurs.js';
import { RegistreEtats } from './etats-tour.js';
import { RegistreCommandes } from './commandes.js';

/** Orchestre le tour; les pouvoirs, états et commandes contiennent les variantes. */
export class GestionnaireTour {
  constructor({ pouvoirs, deplacement, duels,
    etats = new RegistreEtats(), commandes = new RegistreCommandes(),
  }) {
    this.pouvoirs = pouvoirs;
    this.deplacement = deplacement;
    this.duels = duels;
    this.etats = etats;
    this.commandes = commandes;
  }

  /** Commencer une seule fois, avant les pouvoirs « avant déplacement ». */
  preparerDebut(partie) {
    const p = actif(partie);
    let suite = noter(partie, 'TOUR_DEBUT');
    const tombe = p.etat === 'tombe';
    const lievre = this.pouvoirs.obtenir(p.idPersonnage)
      .sauteTour(partie, p, { autresEnCourse });
    if (tombe) {
      suite = changerJoueur(suite, p.id, { etat: null });
      suite = noter(suite, 'RELEVE');
    }
    if (lievre && !tombe) {
      suite = noter(suite, 'SAUTE', { cause: parPouvoir('lievre') });
    }
    return { partie: suite, sautePrincipal: tombe || lievre };
  }

  terminerDebut(partie, sautePrincipal) {
    return changerTour(partie, { etape: sautePrincipal ? 'fin' : 'lancer' });
  }

  commencer(partie) {
    const preparation = this.preparerDebut(partie);
    return this.terminerDebut(preparation.partie, preparation.sautePrincipal);
  }

  passerPouvoir(partie) {
    const preparation = this.preparerDebut(partie);
    return this.terminerDebut(noter(preparation.partie, 'POUVOIR_PASSE'), preparation.sautePrincipal);
  }

  fixerCases(partie, cases) {
    const p = actif(partie);
    return changerTour(partie, {
      etape: 'deplacement',
      cases: cases + this.pouvoirs.obtenir(p.idPersonnage).bonusDeplacement(partie, p),
    });
  }

  lancer(partie, aleatoire) {
    const valeur = lancerUnDe(aleatoire);
    const lancers = partie.tour.de.lancers + 1;
    const relance = lancers - 1;
    let suite = changerTour(partie, { de: { valeur, lancers } });
    suite = relance > 0
      ? noter(suite, 'DE_RELANCE', {
        cause: parPouvoir('magicien'), details: { valeur, relance, maximum: RELANCES_MAX },
      })
      : noter(suite, 'DE_LANCE', { details: { valeur } });
    const pouvoir = this.pouvoirs.obtenir(actif(partie).idPersonnage);
    return pouvoir.attendChoixDuDe(partie, relance) ? suite : this.fixerCases(suite, valeur);
  }

  garder(partie) {
    const valeur = partie.tour.de.valeur;
    return this.fixerCases(noter(partie, 'DE_GARDE', { details: { valeur } }), valeur);
  }

  avancer(partie) {
    const p = actif(partie);
    const { cases, trebucheApres, de } = partie.tour;
    const pouvoir = this.pouvoirs.obtenir(p.idPersonnage);
    const aUnBonus = cases > de.valeur && pouvoir.mouvementAvecBonus();
    let suite = this.deplacement.deplacer(partie, p.id, cases, {
      cause: parPouvoir(p.idPersonnage), muet: !aUnBonus,
    });
    if (trebucheApres) suite = this.deplacement.trebucher(suite, p.id, parPouvoir('scientifique'));
    return changerTour(suite, { etape: 'fin' });
  }

  finirTour(partie) {
    const i = partie.joueurs.findIndex((p) => p.id === partie.idActif);
    const apres = [...partie.joueurs.slice(i + 1), ...partie.joueurs.slice(0, i + 1)];
    const suivant = apres.find(enCourse);
    exiger(!!suivant, 'La course est terminée.', 'COURSE_TERMINEE');
    return changerTour({
      ...noter(partie, 'TOUR_FIN'), idActif: suivant.id,
    }, {
      ...DEBUT_DE_TOUR,
      de: { valeur: null, lancers: 0 }, actions: [],
      numero: partie.tour.numero + 1,
    });
  }

  completer(partie) {
    const p = actif(partie);
    const etape = enCourse(p) ? partie.tour.etape : 'fin';
    const cibles = autresEnCourse(partie, p.id)
      .filter((autre) => autre.position !== p.position).map((autre) => autre.id);
    const pouvoir = this.pouvoirs.obtenir(p.idPersonnage);
    const etat = this.etats.obtenir(etape);
    const actions = !partie.finie && !partie.duel
      ? etat.actionsDisponibles({ partie, pion: p, cibles, de: partie.tour.de, pouvoir })
      : [];
    return changerTour(partie, {
      etape, actions,
      pouvoirActif: actions.length > 0 && pouvoir.etape === etape
        && actions[0].type !== 'COMMENCER',
    });
  }

  conclure(partie) { return this.completer(this.duels.proposerDuels(partie)); }

  /** Entrée publique : vérifie les actions autorisées, sans faire confiance au client. */
  jouerAction(partie, type, cible = undefined, { aleatoire = Math.random } = {}) {
    const action = partie.tour.actions.find((a) => a.type === type);
    const cibleCorrecte = !action?.ciblesPossibles || action.ciblesPossibles.includes(cible);
    exiger(!partie.finie && !partie.duel && !!action && cibleCorrecte,
      'Tu ne peux pas faire ça maintenant.', 'ACTION_INTERDITE');
    const commande = this.commandes.obtenir(type);
    const suite = commande.executer(partie, cible, {
      gestionnaireTour: this, deplacement: this.deplacement, pouvoirs: this.pouvoirs, aleatoire,
    });
    return this.conclure(suite);
  }

  jouerReponseDuel(partie, accepter, options = {}) {
    return this.completer(this.duels.repondreAuDuel(partie, accepter, options));
  }

  jouerFinDuel(partie) {
    return this.conclure(this.duels.finirDuel(partie));
  }
}
