// Le vrai serveur : Socket.IO + REST avec jeton de salon, JWT compte et session invité.

import { io } from 'socket.io-client';

const CLE_JETON = 'athlete-magique:jeton';
const CLE_JWT = 'athlete-magique:jwt';
const CLE_INVITE = 'athlete-magique:invite-id';
const TIMEOUT = 5000; // ms : après ça, « Le serveur ne répond pas. »

// En dev (Vite), le serveur est au port 3001 ; construite, l'interface est donnée par le serveur lui-même.
export const URL_SERVEUR =
  import.meta.env.VITE_URL_SERVEUR ||
  (import.meta.env.DEV ? `${window.location.protocol}//${window.location.hostname}:3001` : window.location.origin);

function lireStorage(storage, cle) {
  try {
    return storage.getItem(cle);
  } catch {
    return null; // navigation privée stricte : pas de reconnexion, mais le jeu marche
  }
}

function ecrireStorage(storage, cle, valeur) {
  try {
    if (valeur === null || valeur === undefined) storage.removeItem(cle);
    else storage.setItem(cle, valeur);
  } catch {
    // navigation privée stricte
  }
}

function getJeton() {
  return lireStorage(sessionStorage, CLE_JETON);
}

function setJeton(jeton) {
  ecrireStorage(sessionStorage, CLE_JETON, jeton);
}

export function getJwt() {
  return lireStorage(localStorage, CLE_JWT);
}

export function setJwt(jwt) {
  ecrireStorage(localStorage, CLE_JWT, jwt);
}

export function getGuestSessionId() {
  let id = lireStorage(localStorage, CLE_INVITE);
  if (!id) {
    id =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `guest-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    ecrireStorage(localStorage, CLE_INVITE, id);
  }
  return id;
}

export function setGuestSessionId(id) {
  ecrireStorage(localStorage, CLE_INVITE, id);
}

// Ouverte la 1re fois qu'on en a besoin.
let socket = null;
function getSocket() {
  if (!socket) {
    // Relue à chaque reconnexion.
    socket = io(URL_SERVEUR, {
      auth: (donner) =>
        donner({
          jeton: getJeton(),
          jwt: getJwt(),
          guestSessionId: getGuestSessionId(),
        }),
    });
    socket.on('session:jeton', setJeton);
  }
  return socket;
}

export async function rafraichirAuthentificationSocket() {
  const ouverte = getSocket();
  if (!ouverte.connected) return;
  await ouverte
    .timeout(TIMEOUT)
    .emitWithAck('session:authentifier', {
      jwt: getJwt(),
      guestSessionId: getGuestSessionId(),
    })
    .catch(() => {});
}

export async function demander(route, { method = 'GET', body = undefined, headers = {} } = {}) {
  const entetes = { ...headers };
  const jwt = getJwt();
  const guestSessionId = getGuestSessionId();

  if (jwt) entetes.Authorization = `Bearer ${jwt}`;
  if (guestSessionId) entetes['X-Guest-Session'] = guestSessionId;
  if (body !== undefined && !entetes['Content-Type']) {
    entetes['Content-Type'] = 'application/json';
  }

  const reponse = await fetch(URL_SERVEUR + route, {
    method,
    headers: entetes,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!reponse.ok) {
    const contenu = await reponse.json().catch(() => null);
    throw new Error(contenu?.erreur?.message ?? `Erreur ${reponse.status}`);
  }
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
