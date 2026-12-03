// Tests : la salle d'attente.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { preparerSalon } from './outils/preparer.js';

test("le créateur est l'hôte ; le salon commence en attente avec 4 places", () => {
  const { salon } = preparerSalon({ pseudoHote: 'Alec' });
  const vue = salon.vueSalon(salon.idHote);
  assert.equal(vue.statut, 'attente');
  assert.equal(vue.placesMax, 4);
  assert.equal(vue.idMoi, vue.idHote);
  assert.match(vue.code, /^[A-Z2-9]{6}$/);
  assert.deepEqual(vue.joueurs, [{ id: 'j1', nom: 'Alec', hote: true, bot: false, pret: true, connecte: true }]);
});

test('salon plein : on refuse un joueur ou un bot de trop', () => {
  const { salon } = preparerSalon();
  salon.changerPlaces(2);
  salon.ajouterHumain('Zoé');
  assert.throws(() => salon.ajouterHumain('Max'), { code: 'SALON_PLEIN' });
  assert.throws(() => salon.ajouterBot(), { code: 'SALON_PLEIN' });
});

test('places : seulement 2, 3 ou 4, et jamais moins que les joueurs déjà là', () => {
  const { salon } = preparerSalon();
  salon.ajouterHumain('Zoé');
  salon.ajouterBot();
  assert.throws(() => salon.changerPlaces(5), { code: 'DONNEES_INVALIDES' });
  assert.throws(() => salon.changerPlaces(2), { code: 'DONNEES_INVALIDES' });
  salon.changerPlaces(3);
  assert.equal(salon.placesMax, 3);
});

test("retirer : un joueur oui, l'hôte non", () => {
  const { salon, espion } = preparerSalon();
  const zoe = salon.ajouterHumain('Zoé');
  assert.throws(() => salon.retirer('j1'), { code: 'DONNEES_INVALIDES' });
  salon.retirer(zoe.id);
  assert.equal(salon.membres.length, 1);
  assert.equal(espion.de('retire')[0].idMembre, zoe.id);
});

test('lancer : les places libres sont prises par des bots, pis la sélection commence', () => {
  const { salon, espion } = preparerSalon();
  salon.changerPlaces(3);
  salon.lancer();
  assert.equal(salon.statut, 'selection');
  assert.deepEqual(
    salon.membres.map(({ nom, bot }) => [nom, bot]),
    [['Alec', false], ['Bot 1', true], ['Bot 2', true]]
  );
  // La sélection avant le statut (le statut change la page).
  const ordre = espion.evenements.map(({ type }) => type);
  assert.ok(ordre.lastIndexOf('selection') < ordre.lastIndexOf('salon'));
});

test('après le lancement : impossible de rejoindre ou de changer les places', () => {
  const { salon } = preparerSalon();
  salon.lancer();
  assert.throws(() => salon.ajouterHumain('Zoé'), { code: 'PARTIE_COMMENCEE' });
  assert.throws(() => salon.changerPlaces(2), { code: 'PARTIE_COMMENCEE' });
});

test('une demande de partie sans partie en cours est refusée', () => {
  const { salon } = preparerSalon();
  assert.throws(() => salon.jouerAction('j1', 'LANCER'), { code: 'PAS_MAINTENANT' });
  assert.throws(() => salon.courseSuivante(), { code: 'PAS_MAINTENANT' });
});
