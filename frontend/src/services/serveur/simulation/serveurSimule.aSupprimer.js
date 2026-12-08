// Responsabilité : simuler le transport et les autres joueurs; le moteur décide des règles.

import { SALON_DEPART, repondreSalon, remplirDeBots, joueursDuSalon } from './salonSimule.aSupprimer.js';
import { moteur } from './moteur.js';
import { persoLibre } from './selectionSimulee.aSupprimer.js';
import { choisirAction } from './jeu/bot.aSupprimer.js';
import { courseDemandee, partieDEssai, rapide } from './essais.aSupprimer.js';
import { repondreScores } from './scoresSimules.aSupprimer.js';
import { resultatCourse } from './finsSimulees.aSupprimer.js';
import { proprietaire } from '@/utils/course/joueurs.js';

const DELAI = 200;
const PAUSES = { lente: 3500, normale: 2000, rapide: 1000 };
const PAUSE_DUEL = 5000;
const PAUSE_FIN = 3000;
const pauseBots = () => (rapide ? 150 : PAUSES[salon.vitesseBots]);
const attendre = (duree) => new Promise((continuer) => setTimeout(continuer, duree));

const selectionDeDepart = () => moteur.creerSelection(
  1, joueursDuSalon(remplirDeBots(SALON_DEPART)), SALON_DEPART.idMoi,
);

let salon = SALON_DEPART;
let selection = selectionDeDepart();
let partie = null;
let resultatFin = null;
let abonnes = [];

// Les accès directs aux écrans utilisent eux aussi des états produits par le moteur.
if (window.location.pathname === '/course' || (window.location.pathname === '/fin-course' && courseDemandee)) {
  partie = partieDEssai({ terminee: window.location.pathname === '/fin-course' });
  salon = { ...salon, idMoi: partie.idMoi, statut: partie.finie ? 'fin' : 'course' };
  if (partie.finie) resultatFin = resultatCourse(partie);
} else if (window.location.pathname === '/selection') {
  salon = { ...salon, statut: 'selection' };
}

function diffuser(message, donnees) {
  abonnes.filter((abonne) => abonne.message === message).forEach((abonne) => abonne.recevoir(donnees));
}

function changerSalon(nouveau) {
  salon = nouveau;
  diffuser('salon:etat', salon);
}

function changerSelection(nouvelle) {
  selection = nouvelle;
  diffuser('selection:etat', selection);
}

function changerPartie(nouvelle) {
  partie = nouvelle;
  diffuser('partie:etat', partie);
}

function commencerSelection(numero, joueurs, ordreJoueurs = null) {
  const nouvelle = moteur.creerSelection(numero, joueurs, salon.idMoi, { ordreJoueurs });
  resultatFin = null;
  diffuser('course:fin', null);
  changerPartie(null);
  changerSelection(nouvelle);
  changerSalon({ ...salon, statut: 'selection' });
  choisirPourLesAutres();
}

async function choisirPourLesAutres() {
  while (salon.statut === 'selection' && selection.idChoisit !== selection.idMoi) {
    const avant = selection;
    await attendre(pauseBots());
    if (selection !== avant || salon.statut !== 'selection') return;
    if (selection.idChoisit === null) {
      commencerCourse();
      return;
    }
    changerSelection(moteur.choisirPersonnage(selection, persoLibre(selection)));
  }
}

function commencerCourse() {
  const { course, joueurs, choix, idMoi } = selection;
  changerPartie(moteur.creerCourse(course.numero, joueurs, choix, idMoi));
  changerSalon({ ...salon, statut: 'course' });
  faireAvancer();
}

function finirCourse() {
  resultatFin = resultatCourse(partie);
  diffuser('course:fin', resultatFin);
  changerSalon({ ...salon, statut: 'fin' });
}

function prochaineEtape() {
  if (!partie || salon.statut !== 'course') return null;
  const { duel, finie, idActif, idMoi } = partie;
  if (finie) return { pause: PAUSE_FIN, faire: finirCourse };
  if (duel?.valeurs) return { pause: PAUSE_DUEL, faire: () => changerPartie(moteur.jouerFinDuel(partie)) };
  if (proprietaire(partie, duel?.idDuelliste ?? idActif) === idMoi) return null;
  if (duel) {
    return {
      pause: pauseBots(),
      faire: () => changerPartie(moteur.jouerReponseDuel(partie, true, { id: duel.id })),
    };
  }
  const action = choisirAction(partie);
  if (!action) return null;
  return {
    pause: pauseBots(),
    faire: () => changerPartie(moteur.jouerAction(partie, action.type, action.cible)),
  };
}

async function faireAvancer() {
  const etape = prochaineEtape();
  if (!etape) return;
  const avant = partie;
  await attendre(etape.pause);
  if (partie !== avant || salon.statut !== 'course') return;
  etape.faire();
  if (partie !== avant) faireAvancer();
}

function jouer(nouvelle) {
  changerPartie(nouvelle);
  faireAvancer();
}

function verifierJoueur(idPion) {
  if (!partie || salon.statut !== 'course' || proprietaire(partie, idPion) !== partie.idMoi) {
    throw new Error("Ce n'est pas à toi de jouer.");
  }
}

const DEMANDES = {
  'tour:action': ({ type, cible }) => {
    verifierJoueur(partie?.idActif);
    jouer(moteur.jouerAction(partie, type, cible));
  },
  'duel:repondre': ({ id, accepter }) => {
    verifierJoueur(partie?.duel?.idDuelliste);
    if (typeof id !== 'string') throw new Error('Identifiant de duel manquant.');
    jouer(moteur.jouerReponseDuel(partie, accepter, { id }));
  },
  'course:suivante': () => {
    if (salon.statut !== 'fin' || !resultatFin) throw new Error("La course n'est pas terminée.");
    const joueurs = moteur.joueursPourCourseSuivante(partie);
    commencerSelection(partie.course.numero + 1, joueurs, resultatFin.ordreChoixIds);
  },
  'salon:lancer': () => {
    if (salon.statut !== 'attente') throw new Error('La partie est déjà commencée.');
    changerSalon(remplirDeBots(salon));
    commencerSelection(1, joueursDuSalon(salon));
  },
  'selection:choisir': ({ idPersonnage }) => {
    if (salon.statut !== 'selection' || selection.idChoisit !== selection.idMoi) {
      throw new Error("Ce n'est pas à toi de choisir.");
    }
    changerSelection(moteur.choisirPersonnage(selection, idPersonnage, selection.idMoi));
    choisirPourLesAutres();
  },
  'salon:creer': (donnees) => {
    resultatFin = null;
    diffuser('course:fin', null);
    changerSelection(selectionDeDepart());
    changerPartie(null);
    changerSalon(repondreSalon({ ...salon, idMoi: SALON_DEPART.idMoi }, 'salon:creer', donnees));
  },
};

export async function envoyer(message, donnees) {
  await attendre(DELAI);
  if (DEMANDES[message]) DEMANDES[message](donnees);
  else changerSalon(repondreSalon(salon, message, donnees));
}

export async function demander(route) {
  await attendre(DELAI);
  if (route.startsWith('/api/honneur')) return repondreScores(route);
  throw new Error('Connecte-toi au vrai serveur (npm run dev:enligne) pour cette fonctionnalité.');
}

export function ecouter(message, recevoir) {
  const abonne = { message, recevoir };
  abonnes = [...abonnes, abonne];
  return () => { abonnes = abonnes.filter((autre) => autre !== abonne); };
}

attendre(DELAI).then(() => {
  diffuser('selection:etat', selection);
  diffuser('partie:etat', partie);
  diffuser('course:fin', resultatFin);
  diffuser('salon:etat', salon);
  choisirPourLesAutres();
  faireAvancer();
});
