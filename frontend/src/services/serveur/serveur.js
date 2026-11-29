// Responsabilité : la seule porte vers le serveur (le vrai en mode « enligne », sinon la simulation).

const charger =
  import.meta.env.MODE === 'enligne'
    ? () => import('./serveurEnLigne.js')
    : () => import('./simulation/serveurSimule.aSupprimer.js');

const serveur = charger();

export const demander = async (route) => (await serveur).demander(route);

export const envoyer = async (message, donnees) => (await serveur).envoyer(message, donnees);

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
