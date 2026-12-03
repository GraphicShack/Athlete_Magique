// Le vrai serveur : Socket.IO, avec un jeton pour revenir après un rechargement.

import { io } from 'socket.io-client';

const CLE_JETON = 'athlete-magique:jeton';
const TIMEOUT = 5000; // ms : après ça, « Le serveur ne répond pas. »

// En dev (Vite), le serveur est au port 3001 ; construite, l'interface est donnée par le serveur lui-même.
export const URL_SERVEUR =
  import.meta.env.VITE_URL_SERVEUR ||
  (import.meta.env.DEV ? `${window.location.protocol}//${window.location.hostname}:3001` : window.location.origin);

function getJeton() {
  try {
    return sessionStorage.getItem(CLE_JETON);
  } catch {
    return null; // navigation privée stricte : pas de reconnexion, mais le jeu marche
  }
}

function setJeton(jeton) {
  try {
    sessionStorage.setItem(CLE_JETON, jeton);
  } catch {
    // pas de reconnexion, mais le jeu marche
  }
}

// Ouverte la 1re fois qu'on en a besoin.
let socket = null;
function getSocket() {
  if (!socket) {
    // Relue à chaque reconnexion.
    socket = io(URL_SERVEUR, { auth: (donner) => donner({ jeton: getJeton() }) });
    socket.on('session:jeton', setJeton);
  }
  return socket;
}

export async function demander(route) {
  const reponse = await fetch(URL_SERVEUR + route);
  if (!reponse.ok) throw new Error(`Erreur ${reponse.status}`);
  return reponse.json();
}

export async function envoyer(message, donnees) {
  const reponse = await getSocket()
    .timeout(TIMEOUT)
    .emitWithAck(message, donnees)
    .catch(() => {
      throw new Error('Le serveur ne répond pas.');
    });
  if (reponse?.erreur) throw new Error(reponse.erreur.message);
}

export function ecouter(message, recevoir) {
  const ouverte = getSocket();
  ouverte.on(message, recevoir);
  return () => ouverte.off(message, recevoir);
}
