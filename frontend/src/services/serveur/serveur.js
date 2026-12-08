// Responsabilité : la seule porte vers le serveur (le vrai en mode « enligne », sinon la simulation).

const charger =
  import.meta.env.MODE === 'enligne'
    ? () => import('./serveurEnLigne.js')
    : () => import('./simulation/serveurSimule.aSupprimer.js');

const serveur = charger();

export const demander = async (route, options) => (await serveur).demander(route, options);

export const envoyer = async (message, donnees) => (await serveur).envoyer(message, donnees);

export const rafraichirAuthentificationSocket = async () =>
  (await serveur).rafraichirAuthentificationSocket?.();

export const getJwtClient = async () => (await serveur).getJwt?.() ?? null;
export const setJwtClient = async (jwt) => (await serveur).setJwt?.(jwt);
export const getGuestSessionIdClient = async () => (await serveur).getGuestSessionId?.() ?? null;
export const setGuestSessionIdClient = async (id) => (await serveur).setGuestSessionId?.(id);

export function ecouter(message, recevoir) {
  let arreter = null;
  let arrete = false;
  serveur.then((choisi) => {
    if (!arrete) arreter = choisi.ecouter(message, recevoir);
  });
  return () => {
    arrete = true;
    arreter?.();
  };
}
