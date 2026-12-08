// Un salon : ses joueurs, ses réglages, les départs et la partie en cours (façade).

import { MembreSalon } from './MembreSalon.js';
import { Partie } from '../partie/Partie.js';
import { CODES, refuser } from '../erreurs/ErreurJeu.js';
import { PLACES_POSSIBLES } from '../regles/reglesPartie.js';
import { PAUSES_BOTS, VITESSES, VITESSE_PAR_DEFAUT } from '../regles/cadence.js';
import { vueSalon } from '../vues/vueSalon.js';

export const DELAI_GRACE = 3000; // ms : le temps d'un F5, pas plus

export class Salon {
  #code;
  #membres = [];
  #placesMax = Math.max(...PLACES_POSSIBLES);
  #vitesseBots = VITESSE_PAR_DEFAUT;
  #partie = null;
  #ferme = false;
  #observateurs = new Set();
  #graces = new Map(); // idMembre → fonction qui annule son départ prévu
  #compteur = 1;
  #compteurBots = 1;
  #deps; // { fabriqueMoteur, strategieBot, horloge, tirer, delaiGrace }

  constructor({
    code,
    pseudoHote,
    identiteHote = {},
    fabriqueMoteur,
    strategieBot,
    horloge,
    tirer = Math.random,
    delaiGrace = DELAI_GRACE,
  }) {
    this.#code = code;
    this.#deps = { fabriqueMoteur, strategieBot, horloge, tirer, delaiGrace };
    this.#membres.push(this.#creerMembre({ nom: pseudoHote, hote: true, ...identiteHote }));
  }

  get code() {
    return this.#code;
  }

  get idHote() {
    return this.#membres.find(({ hote }) => hote)?.id ?? null;
  }

  get statut() {
    return this.#partie?.statut ?? 'attente';
  }

  get placesMax() {
    return this.#placesMax;
  }

  get vitesseBots() {
    return this.#vitesseBots;
  }

  get estFerme() {
    return this.#ferme;
  }

  get membres() {
    return [...this.#membres];
  }

  membre(idMembre) {
    return this.#membres.find(({ id }) => id === idMembre);
  }

  abonner(observateur) {
    this.#observateurs.add(observateur);
  }

  desabonner(observateur) {
    this.#observateurs.delete(observateur);
  }

  ajouterHumain(pseudo, identite = {}) {
    this.#verifierAttente();
    this.#verifierPlace();
    const membre = this.#creerMembre({ nom: pseudo, ...identite });
    this.#membres.push(membre);
    this.#annoncer('salonChange');
    return membre;
  }

  ajouterBot() {
    this.#verifierAttente();
    this.#verifierPlace();
    this.#membres.push(this.#creerBot());
    this.#annoncer('salonChange');
  }

  changerPlaces(placesMax) {
    this.#verifierAttente();
    if (!PLACES_POSSIBLES.includes(placesMax)) refuser(CODES.DONNEES_INVALIDES, 'Il faut 2, 3 ou 4 places.');
    if (placesMax < this.#membres.length) {
      refuser(CODES.DONNEES_INVALIDES, `Il y a déjà ${this.#membres.length} joueurs : retires-en d'abord.`);
    }
    this.#placesMax = placesMax;
    this.#annoncer('salonChange');
  }

  changerVitesse(vitesse) {
    if (!VITESSES.includes(vitesse)) refuser(CODES.DONNEES_INVALIDES, 'Vitesse inconnue.');
    this.#vitesseBots = vitesse;
    this.#annoncer('salonChange');
  }

  changerPret(idMembre, pret) {
    this.#getMembre(idMembre).pret = pret;
    this.#annoncer('salonChange');
  }

  retirer(idMembre) {
    this.#verifierAttente();
    const membre = this.#getMembre(idMembre);
    if (membre.hote) refuser(CODES.DONNEES_INVALIDES, "On ne peut pas retirer l'hôte.");
    this.#enlever(membre, { type: 'retire', message: 'Tu as été retiré du salon.' });
  }

  // Les places libres sont prises par des bots.
  lancer() {
    this.#verifierAttente();
    while (this.#membres.length < this.#placesMax) this.#membres.push(this.#creerBot());
    const { fabriqueMoteur, strategieBot, horloge, tirer } = this.#deps;
    this.#partie = new Partie({
      membres: this.membres,
      fabriqueMoteur,
      strategieBot,
      horloge,
      tirer,
      pauseBots: () => PAUSES_BOTS[this.#vitesseBots],
      observateur: this.#relaisPartie(),
    });
    this.#annoncer('partieDemarree', {
      code: this.#code,
      placesMax: this.#placesMax,
      vitesseBots: this.#vitesseBots,
      membres: this.membres,
      dateDebut: new Date().toISOString(),
      strategieBot: strategieBot?.nom ?? 'tactique_v1',
    });
    this.#partie.demarrer();
  }

  choisirPersonnage(idMembre, idPersonnage) {
    this.#getPartie().choisirPersonnage(idMembre, idPersonnage);
  }

  jouerAction(idMembre, type, cible) {
    this.#getPartie().jouerAction(idMembre, type, cible);
  }

  repondreDuel(idMembre, accepter) {
    this.#getPartie().repondreDuel(idMembre, accepter);
  }

  courseSuivante() {
    this.#getPartie().courseSuivante();
  }

  annulerPartie(idMembre) {
    const partie = this.#getPartie();
    const { nom } = this.#getMembre(idMembre);
    const etaitTerminee = Boolean(partie.estTerminee);
    partie.arreter();
    if (!etaitTerminee) {
      this.#annoncer('partieAbandonnee', {
        code: this.#code,
        raison: 'cancelled',
        detail: `${nom} a annulé la partie.`,
        dateFin: new Date().toISOString(),
        membres: this.membres,
      });
    }
    this.#annoncer('avis', { type: 'annulee', message: `${nom} a annulé la partie. Retour à la salle d'attente.` });
    this.#finirPartie();
  }

  // Bouton « Quitter la partie » : il part tout de suite.
  quitter(idMembre) {
    this.#abandonner(this.#getMembre(idMembre));
  }

  // Connexion coupée : il a « delaiGrace » (3 s) pour revenir, le temps d'un F5.
  deconnecter(idMembre) {
    const membre = this.membre(idMembre);
    if (!membre || membre.bot || membre.aAbandonne || this.#ferme) return;
    membre.connecte = false;
    this.#planifierDepart(membre, () => this.#abandonner(membre));
    this.#rafraichir();
  }

  reconnecter(idMembre) {
    const membre = this.membre(idMembre);
    if (!membre || membre.bot || membre.connecte || membre.aAbandonne) return;
    membre.connecte = true;
    this.#graces.get(idMembre)?.();
    this.#graces.delete(idMembre);
    this.#partie?.controleChange();
    this.#rafraichir();
  }

  vueSalon(idMembre) {
    return vueSalon(this, idMembre);
  }

  vueSelection(idMembre) {
    return this.#partie?.vueSelection(idMembre) ?? null;
  }

  vueCourse(idMembre) {
    return this.#partie?.vueCourse(idMembre) ?? null;
  }

  resultatCourse() {
    return this.#partie?.resultatCourse() ?? null;
  }

  #creerMembre({ nom, hote = false, type = 'invite', userId = null, guestSessionId = null }) {
    const id = `j${this.#compteur}`;
    this.#compteur += 1;
    return new MembreSalon({ id, nom, hote, type, userId, guestSessionId });
  }

  #creerBot() {
    const nom = `Bot ${this.#compteurBots}`;
    this.#compteurBots += 1;
    const id = `j${this.#compteur}`;
    this.#compteur += 1;
    return new MembreSalon({ id, nom, bot: true });
  }

  #getMembre(idMembre) {
    return this.membre(idMembre) ?? refuser(CODES.DONNEES_INVALIDES, "Ce joueur n'est pas dans le salon.");
  }

  #getPartie() {
    return this.#partie ?? refuser(CODES.PAS_MAINTENANT, "Aucune partie n'est en cours.");
  }

  #verifierAttente() {
    if (this.#partie) refuser(CODES.PARTIE_COMMENCEE, 'La partie est déjà commencée.');
  }

  #verifierPlace() {
    if (this.#membres.length >= this.#placesMax) refuser(CODES.SALON_PLEIN, 'Le salon est plein.');
  }

  #relaisPartie() {
    return {
      selectionChangee: () => this.#annoncer('selectionChangee'),
      courseChangee: () => this.#annoncer('courseChangee'),
      courseFinie: (resultat) => this.#annoncer('courseFinie', resultat),
      courseTermineeDetail: (detail) => this.#annoncer('courseTermineeDetail', detail),
      statutChange: () => this.#annoncer('salonChange'),
      resultatFinal: ({ joueurs }) =>
        this.#annoncer('partieTerminee', {
          code: this.#code,
          vitesseBots: this.#vitesseBots,
          placesMax: this.#placesMax,
          date: new Date().toISOString(),
          joueurs,
        }),
      retourAuSalon: () => this.#finirPartie(),
    };
  }

  // Retour à la salle d'attente ; les absents sont enlevés.
  #finirPartie() {
    this.#partie?.arreter();
    this.#partie = null;
    this.#membres.filter(({ deconnecte }) => deconnecte).forEach((membre) => this.#enlever(membre));
    this.#annoncer('salonChange');
  }

  #enlever(membre, avis = null) {
    this.#graces.get(membre.id)?.();
    this.#graces.delete(membre.id);
    this.#membres = this.#membres.filter((autre) => autre !== membre);
    this.#annoncer('membreRetire', membre.id, avis);
    this.#annoncer('salonChange');
  }

  // Il est parti pour de bon (bouton Quitter, ou pas revenu à temps).
  #abandonner(membre) {
    if (membre.aAbandonne || this.#ferme) return;
    const avisParti = { type: 'quitte', message: this.#partie ? 'Tu as quitté : la partie est finie.' : 'Tu as quitté le salon.' };
    if (!this.#partie) {
      if (membre.hote) this.#fermer(membre, avisParti);
      else this.#enlever(membre, avisParti);
      return;
    }

    const restants = this.#membres.filter((autre) => autre !== membre && !autre.bot && autre.connecte);
    if (membre.hote || restants.length <= 1) {
      this.#victoireParForfait(membre, restants, avisParti);
      return;
    }

    // Encore au moins 2 humains : un bot le remplace pour de bon.
    membre.connecte = false;
    membre.aAbandonne = true;
    if (!this.#partie.estTerminee) {
      this.#annoncer('membreRemplaceParBot', membre);
    }
    this.#annoncer('membreRetire', membre.id, avisParti);
    this.#annoncer('avis', { type: 'depart', idMembre: membre.id, message: `${membre.nom} a quitté la partie. Un bot joue à sa place.` });
    this.#partie.controleChange();
    this.#rafraichir();
  }

  // La partie s'arrête : ceux qui restent gagnent.
  #victoireParForfait(parti, gagnants, avisParti) {
    const etaitTerminee = Boolean(this.#partie?.estTerminee);
    this.#partie.arreter();
    this.#partie = null;
    const noms = gagnants.map(({ nom }) => nom);
    const avis = noms.length
      ? { type: 'victoire', nomParti: parti.nom, gagnants: noms, message: `${parti.nom} a quitté : victoire par forfait pour ${noms.join(', ')} !` }
      : null;

    if (!etaitTerminee) {
      this.#annoncer('partieAbandonnee', {
        code: this.#code,
        raison: parti.hote ? 'host_left' : 'forfeit',
        detail: avis?.message ?? `${parti.nom} a quitté la partie.`,
        dateFin: new Date().toISOString(),
        membres: this.membres,
      });
    }

    if (parti.hote) {
      this.#fermer(parti, avisParti, avis ?? undefined);
      return;
    }
    this.#enlever(parti, avisParti);
    if (avis) this.#annoncer('avis', avis);
    this.#finirPartie();
  }

  // L'hôte est parti : le salon ferme. L'hôte a son propre message.
  #fermer(hote, avisHote, avisAutres = { type: 'ferme', raison: 'hote-parti', message: "L'hôte a quitté : le salon est fermé." }) {
    if (this.#ferme) return;
    this.#ferme = true;
    this.#graces.forEach((annuler) => annuler());
    this.#graces.clear();
    if (this.#partie) {
      const etaitTerminee = Boolean(this.#partie.estTerminee);
      this.#partie.arreter();
      this.#partie = null;
      if (!etaitTerminee) {
        this.#annoncer('partieAbandonnee', {
          code: this.#code,
          raison: 'host_left',
          detail: avisAutres.message,
          dateFin: new Date().toISOString(),
          membres: this.membres,
        });
      }
    }
    this.#annoncer('membreRetire', hote.id, avisHote);
    this.#annoncer('salonFerme', avisAutres);
  }

  #planifierDepart(membre, partir) {
    this.#graces.get(membre.id)?.();
    const annuler = this.#deps.horloge.plusTard(this.#deps.delaiGrace, () => {
      this.#graces.delete(membre.id);
      if (!membre.connecte) partir();
    });
    this.#graces.set(membre.id, annuler);
  }

  #rafraichir() {
    if (this.statut === 'selection') this.#annoncer('selectionChangee');
    if (this.statut === 'course') this.#annoncer('courseChangee');
    this.#annoncer('salonChange');
  }

  #annoncer(evenement, ...donnees) {
    this.#observateurs.forEach((observateur) => observateur[evenement]?.(this, ...donnees));
  }
}
