// Tests : la salle d'attente.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { preparerSalon, simulerPartie } from './outils/preparer.js';

test("le créateur est l'hôte ; le salon commence en attente avec 4 places", () => {
  const { salon } = preparerSalon({ pseudoHote: 'Alec' });
  const vue = salon.vueSalon(salon.idHote);
  assert.equal(vue.statut, 'attente');
  assert.equal(vue.placesMax, 4);
  assert.equal(vue.idMoi, vue.idHote);
  assert.equal(vue.code, 'ABCDEF');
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

test('lancer : les places libres sont prises par des bots, le salon signale le démarrage', (t) => {
  const { salon, espion } = preparerSalon();
  salon.changerPlaces(3);
  simulerPartie(t, 'selection');
  salon.lancer();
  assert.equal(espion.de('salon').at(-1).statut, 'selection');
  assert.deepEqual(
    salon.membres.map(({ nom, bot }) => [nom, bot]),
    [['Alec', false], ['Bot 1', true], ['Bot 2', true]]
  );
});

test('après le lancement : impossible de rejoindre ou de changer les places', (t) => {
  const { salon } = preparerSalon();
  simulerPartie(t, 'selection');
  salon.lancer();
  assert.throws(() => salon.ajouterHumain('Zoé'), { code: 'PARTIE_COMMENCEE' });
  assert.throws(() => salon.changerPlaces(2), { code: 'PARTIE_COMMENCEE' });
});

test('une demande de partie sans partie en cours est refusée', () => {
  const { salon } = preparerSalon();
  assert.throws(() => salon.jouerAction('j1', 'LANCER'), { code: 'PAS_MAINTENANT' });
  assert.throws(() => salon.courseSuivante(), { code: 'PAS_MAINTENANT' });
});

test('la vitesse choisie est visible dans le salon', () => {
  const { salon } = preparerSalon();
  for (const vitesse of ['lente', 'rapide', 'normale']) {
    salon.changerVitesse(vitesse);
    assert.equal(salon.vueSalon(salon.idHote).vitesseBots, vitesse);
  }
});

test('une vitesse inconnue laisse le réglage précédent intact', () => {
  const { salon } = preparerSalon();
  salon.changerVitesse('rapide');
  assert.throws(() => salon.changerVitesse('turbo'), { code: 'DONNEES_INVALIDES' });
  assert.equal(salon.vitesseBots, 'rapide');
});

test('le changement d’état prêt ne touche que le membre concerné', () => {
  const { salon } = preparerSalon();
  const zoe = salon.ajouterHumain('Zoé');
  salon.changerPret(zoe.id, false);
  assert.deepEqual(salon.vueSalon(salon.idHote).joueurs.map((j) => j.pret), [true, false]);
  salon.changerPret(zoe.id, true);
  assert.equal(salon.membre(zoe.id).pret, true);
});

test('le changement d’état prêt est refusé pour un membre inconnu', () => {
  const { salon } = preparerSalon();
  assert.throws(() => salon.changerPret('inconnu', false), { code: 'DONNEES_INVALIDES' });
  assert.equal(salon.membre(salon.idHote).pret, true);
});

test('les bots ont des noms et des identifiants distincts même après un retrait', () => {
  const { salon } = preparerSalon();
  salon.ajouterBot();
  salon.ajouterBot();
  const premier = salon.membres[1];
  salon.retirer(premier.id);
  salon.ajouterBot();

  const bots = salon.membres.filter((membre) => membre.bot);
  assert.equal(bots.length, 2);
  assert.equal(new Set(salon.membres.map((membre) => membre.id)).size, 3);
  assert.notEqual(bots[0].nom, bots[1].nom);
  assert.equal(salon.membre(premier.id), undefined);
});

for (const identiteHote of [
  { type: 'compte', userId: 17, guestSessionId: null },
  { type: 'invite', userId: null, guestSessionId: 'invite-12345678' },
]) {
  test(`création du salon : l’identité de l’hôte est conservée en mode ${identiteHote.type}`, () => {
    const { salon } = preparerSalon({ identiteHote });
    const { type, userId, guestSessionId } = salon.membre(salon.idHote);

    assert.deepEqual({ type, userId, guestSessionId }, identiteHote);
    const vue = salon.vueSalon(salon.idHote).joueurs[0];
    assert.equal('userId' in vue, false);
    assert.equal('guestSessionId' in vue, false);
  });
}
