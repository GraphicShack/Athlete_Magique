// Responsabilité : la sélection reçue du serveur, pis le choix du joueur.

import { envoyer, ecouter } from '@/services/serveur/serveur.js';
import { creerBoite } from '@/utils/creerBoite.js';

// la dernière sélection reçue, ou null
export const selectionRecue = creerBoite(null);
ecouter('selection:etat', selectionRecue.changer);

export const choisirPersonnage = (idPersonnage) => envoyer('selection:choisir', { idPersonnage });
