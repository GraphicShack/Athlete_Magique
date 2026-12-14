import { expect, test } from 'vitest';
import { infosEtape, libelleAction, messageTour } from '@/utils/tour/textesTour.js';
import { texteAttente } from '@/utils/tour/texteAttente.js';

test.each([
  ['debut', 1, 'Début du tour'],
  ['lancer', 2, 'Lancer du dé'],
  ['deplacement', 3, 'Déplacement principal'],
  ['fin', 4, 'Fin du tour'],
  ['inconnue', 0, 'inconnue'],
])('l’étape %s affiche son numéro et son titre', (etape, numero, titre) => {
  expect(infosEtape(etape)).toEqual({ numero, titre });
});

test.each([
  [{ etape: 'debut' }, 'C’est ton tour. Commence quand tu es prêt.'],
  [{ etape: 'lancer', de: { valeur: null } }, 'Lance le dé pour avancer.'],
  [{ etape: 'deplacement', cases: 1 }, 'Zoé va avancer de 1 case.'],
  [{ etape: 'deplacement', cases: 3 }, 'Zoé va avancer de 3 cases.'],
  [{ etape: 'fin' }, 'Termine ton tour.'],
  [{ etape: 'inconnue' }, ''],
])('le message correspond au tour %j', (tour, attendu) => {
  expect(messageTour({ tour, joueur: { nom: 'Zoé' }, roule: false })).toBe(attendu);
});

test.each([
  ['HYPNOTISER', 'Téléporter un personnage'],
  ['PASSER_POUVOIR', 'Ne pas l’utiliser'],
  ['RASSEMBLER', 'Rassembler les personnages'],
  ['DOUBLER', 'Doubler et trébucher'],
  ['ECHANGER', 'Échanger de place'],
  ['INCONNUE', 'INCONNUE'],
])('le bouton identifie l’action %s', (type, attendu) => {
  expect(libelleAction({ type })).toBe(attendu);
});

test.each([
  [true, 'Avancer de 4'],
  [false, 'Confirmer : avancer de 4'],
])('la confirmation du déplacement dépend du pouvoir actif (%s)', (pouvoirActif, attendu) => {
  expect(libelleAction({ type: 'AVANCER' }, { cases: 4, pouvoirActif })).toBe(attendu);
});

test.each([
  [false, true, 'Zoé complète son tour.'],
  [true, false, 'Le joueur Zoé complète son tour.'],
  [true, true, 'Je sais où tu vis lol'],
])('le message d’attente distingue le bot (%s) et la blague (%s)', (bot, blague, attendu) => {
  expect(texteAttente({ joueur: 'Zoé', bot, blague })).toBe(attendu);
});
