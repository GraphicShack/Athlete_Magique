// Responsabilité : la course reçue du serveur, pis ce que le joueur y fait.

import { envoyer, ecouter } from '@/services/serveur/serveur.js';
import { creerBoite } from '@/utils/creerBoite.js';

// la dernière course reçue, ou null
export const partieRecue = creerBoite(null);
ecouter('partie:etat', partieRecue.changer);

// dit au serveur ce que le joueur a choisi, genre LANCER, pis sur qui s'il y a une cible
export const faireAction = (type, cible) => envoyer('tour:action', { type, cible });

// répond à « Veux-tu déclarer un duel ? », accepter = true ou false
export const repondreDuel = (id, accepter) => envoyer('duel:repondre', { id, accepter });
