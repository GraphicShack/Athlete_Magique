// Responsabilité : produire des scénarios d'essai avec l'API publique du moteur.

import { NOMBRE_COURSES, PERSONNAGES } from '@athlete-magique/game-engine';
import PARTIE_EXEMPLE from '@/data/exemples/partieExemple.aSupprimer.js';
import { moteur } from './moteur.js';
import { choisirAction } from './jeu/bot.aSupprimer.js';

// /course?personnage=scientifique : mon premier pion utilise ce personnage.
// /course?attente (ou ?attente=bot) : un autre joueur commence.
// /course?duel (ou ?duel=autre) : le Duelliste attend une réponse.
// /course?joueurs=2 : deux propriétaires, quatre pions.
// /fin-course?course=1 (ou 2, 3) : une course terminée par le moteur.
// ?rapide : les autres jouent vite.
const adresse = new URLSearchParams(window.location.search);
const numero = Number(adresse.get('course'));
export const courseDemandee = Number.isInteger(numero) && numero >= 1 && numero <= NOMBRE_COURSES ? numero : null;
export const rapide = adresse.has('rapide');

function aleatoireReproductible(graine) {
  return () => {
    graine = (1664525 * graine + 1013904223) >>> 0;
    return graine / 4294967296;
  };
}

function creerSelectionDEssai(numeroCourse, joueurs, idMoi, personnagesDemandes) {
  // Chercher un tirage reproductible qui permet réellement les choix demandés.
  for (let graine = 1; graine <= 1000; graine += 1) {
    let selection = moteur.creerSelection(numeroCourse, joueurs, idMoi, {
      aleatoire: aleatoireReproductible(graine),
      ordreJoueurs: joueurs.map(({ id }) => id),
    });
    if (!Object.values(personnagesDemandes).every((id) => selection.personnagesTires.includes(id))) continue;
    while (selection.idChoisit !== null) {
      const libres = selection.personnagesTires.filter(
        (id) => !selection.choix.some(({ idPersonnage }) => idPersonnage === id),
      );
      const demande = personnagesDemandes[selection.idChoisit];
      const reserve = Object.values(personnagesDemandes);
      const id = libres.includes(demande) ? demande : libres.find((libre) => !reserve.includes(libre));
      selection = moteur.choisirPersonnage(selection, id);
    }
    return selection;
  }
  throw new Error("Impossible de préparer les personnages du scénario d'essai.");
}

function avancer(partie, aleatoire) {
  if (partie.duel?.valeurs) return moteur.jouerFinDuel(partie);
  if (partie.duel) return moteur.jouerReponseDuel(partie, true, { id: partie.duel.id, aleatoire });
  // Garder le dé évite de rallonger les scénarios à cause des relances du Magicien.
  const action = partie.tour.actions.find(({ type }) => type === 'GARDER') ?? choisirAction(partie);
  return moteur.jouerAction(partie, action.type, action.cible ?? action.ciblesPossibles?.[0], { aleatoire });
}

export function partieDEssai({ terminee = false, parametres = adresse } = {}) {
  const numeroDemande = Number(parametres.get('course'));
  const numeroCourse = Number.isInteger(numeroDemande) && numeroDemande >= 1 && numeroDemande <= NOMBRE_COURSES
    ? numeroDemande : 1;
  const nombre = Number(parametres.get('joueurs'));
  const nombreJoueurs = [2, 3, 4].includes(nombre) ? nombre : 4;
  const attente = parametres.get('attente');
  const idMoi = attente === null ? 'j1' : 'j2';
  const joueurs = PARTIE_EXEMPLE.joueurs.slice(0, nombreJoueurs).map(({ id, numero, nom, bot }) => ({
    id, numero, nom: attente === 'bot' && id === 'j1' ? 'Bot 1' : nom,
    bot: bot || (attente === 'bot' && id === 'j1'), points: 0, victoires: 0,
  }));
  const duelDemande = parametres.has('duel') && !terminee;
  const perso = parametres.get('personnage');
  const demandes = duelDemande
    ? (parametres.get('duel') === 'autre' ? { j1: 'magicien', j2: 'duelliste' } : { j1: 'duelliste', j2: 'magicien' })
    : { j1: PERSONNAGES.includes(perso) ? perso : 'magicien' };
  const selection = creerSelectionDEssai(numeroCourse, joueurs, idMoi, demandes);
  let partie = moteur.creerCourse(selection.course.numero, joueurs, selection.choix, idMoi, {
    aleatoire: () => 0.999999, rochers: [7, 13, 22],
  });
  if (!terminee && !duelDemande) return partie;

  const aleatoire = terminee ? aleatoireReproductible(42) : () => 0;
  for (let etape = 0; etape < 5000; etape += 1) {
    if (terminee ? partie.finie : partie.duel !== null) return partie;
    partie = avancer(partie, aleatoire);
  }
  throw new Error("Le scénario d'essai n'a pas atteint l'état demandé.");
}
