// Démarre le serveur et affiche les adresses pour le rejoindre.

import { networkInterfaces } from 'node:os';
import { lireConfig } from './config/config.js';
import { creerApplication } from './application.js';

// Adresses IPv4 du PC sur le réseau.
function getIps() {
  return Object.values(networkInterfaces())
    .flat()
    .filter((adresse) => adresse && adresse.family === 'IPv4' && !adresse.internal)
    .map(({ address }) => address);
}

const config = lireConfig();
const application = creerApplication({ config });
const port = await application.demarrer();

console.log(`Serveur d'Athlète Magique démarré sur le port ${port}.`);
console.log(`  Sur ce PC :        http://localhost:${port}`);
getIps().forEach((ip) => console.log(`  Sur le réseau :    http://${ip}:${port}`));
