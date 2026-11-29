// Un salon : ses joueurs, ses réglages, les départs et la partie en cours (façade).

import { MembreSalon } from './MembreSalon.js';
import { Partie } from '../partie/Partie.js';
import { CODES, refuser } from '../erreurs/ErreurJeu.js';
import { PLACES_POSSIBLES } from '../regles/reglesPartie.js';
import { PAUSES_BOTS, VITESSES, VITESSE_PAR_DEFAUT } from '../regles/cadence.js';
import { vueSalon } from '../vues/vueSalon.js';

export const DELAI_GRACE = 20_000; // ms : le temps de recharger la page sans tout perdre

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

  constructor({ code, pseudoHote, fabriqueMoteur, strategieBot, horloge, tirer = Math.random, delaiGrace = DELAI_GRACE }) {
    this.#code = code;
    this.#deps = { fabriqueMoteur, strategieBot, horloge, tirer, delaiGrace };
    this.#membres.push(this.#creerMembre({ nom: pseudoHote, hote: true }));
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

  ajouterHumain(pseudo) {
    this.#verifierAttente();
    this.#verifierPlace();
    const membre = this.#creerMembre({ nom: pseudo });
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
    partie.arreter();
    this.#annoncer('avis', { type: 'annulee', message: `${nom} a annulé la partie. Retour à la salle d'attente.` });
    this.#finirPartie();
  }

  // Bouton « Quitter la partie ».
  quitter(idMembre) {
    const membre = this.#getMembre(idMembre);
    if (membre.hote) {
      this.#fermer();
    } else if (this.#partie) {
      membre.connecte = false; // il reste dans la partie, mais un bot joue pour lui
      this.#annoncer('membreRetire', membre.id, { type: 'quitte', message: 'Tu as quitté la partie.' });
      this.#annoncer('avis', { type: 'depart', idMembre, message: `${membre.nom} a quitté la partie. Un bot joue à sa place.` });
      this.#partie.controleChange();
      this.#rafraichir();
    } else {
      this.#enlever(membre, { type: 'quitte', message: 'Tu as quitté le salon.' });
    }
  }

  // Connexion coupée (onglet fermé, F5, Wi-Fi) : il peut revenir.
  deconnecter(idMembre) {
    const membre = this.membre(idMembre);
    if (!membre || membre.bot || this.#ferme) return;
    membre.connecte = false;

    // Un bot joue à sa place tout de suite (l'hôte aussi, pendant sa grâce).
    if (this.#partie) {
      this.#partie.controleChange();
      this.#annoncer('avis', { type: 'deconnexion', idMembre, message: this.#msgDeconnexion(membre) });
    }
    if (membre.hote) this.#planifierDepart(membre, () => this.#fermer());
    else if (!this.#partie) this.#planifierDepart(membre, () => this.#enlever(membre));
    this.#rafraichir();
  }

  reconnecter(idMembre) {
    const membre = this.membre(idMembre);
    if (!membre || membre.bot || membre.connecte) return;
    membre.connecte = true;
    this.#graces.get(idMembre)?.();
    this.#graces.delete(idMembre);
    if (this.#partie) {
      this.#partie.controleChange();
      this.#annoncer('avis', { type: 'reconnexion', idMembre, message: `${membre.nom} est de retour.` });
    }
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

  #creerMembre({ nom, hote = false }) {
    const id = `j${this.#compteur}`;
    this.#compteur += 1;
    return new MembreSalon({ id, nom, hote });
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
      statutChange: () => this.#annoncer('salonChange'),
      resultatFinal: ({ joueurs }) =>
        this.#annoncer('partieTerminee', { code: this.#code, date: new Date().toISOString(), joueurs }),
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

  // L'hôte est parti : les autres gagnent s'il y avait une partie.
  #fermer() {
    if (this.#ferme) return;
    this.#ferme = true;
    this.#graces.forEach((annuler) => annuler());
    this.#graces.clear();

    const enPartie = this.#partie !== null;
    this.#partie?.arreter();
    this.#partie = null;

    const hote = this.#membres.find(({ hote: estHote }) => estHote);
    const gagnants = this.#membres.filter(({ bot, hote: estHote, connecte }) => !bot && !estHote && connecte).map(({ nom }) => nom);
    const message = !enPartie
      ? "L'hôte a quitté : le salon est fermé."
      : `L'hôte a quitté : la partie est finie.${gagnants.length ? ` Victoire pour ${gagnants.join(', ')} !` : ''}`;

    // L'hôte reçoit son propre message (sinon il verrait l'écran de victoire des autres).
    this.#annoncer('membreRetire', hote.id, { type: 'quitte', message: enPartie ? 'Tu as quitté : la partie est finie.' : 'Tu as fermé le salon.' });
    this.#annoncer('salonFerme', { type: 'ferme', raison: 'hote-parti', nomHote: hote.nom, message, gagnants: enPartie ? gagnants : [] });
  }

  #msgDeconnexion({ nom, hote }) {
    if (hote) {
      const secondes = Math.round(this.#deps.delaiGrace / 1000);
      return `${nom} (l'hôte) s'est déconnecté. Un bot joue à sa place ; s'il ne revient pas d'ici ${secondes} s, la partie se termine.`;
    }
    return `${nom} s'est déconnecté. Un bot joue à sa place en attendant son retour.`;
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
