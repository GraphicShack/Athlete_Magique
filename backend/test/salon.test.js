// Tests : la salle d'attente.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { preparerSalon, simulerPartie, lancerPartieSimulee } from './outils/preparer.js';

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

for (const [vitesse, delai] of [['lente', 3500], ['normale', 2000], ['rapide', 1000]]) {
  test(`le salon fournit à la partie une pause de ${delai} ms en vitesse ${vitesse}`, (t) => {
    const { salon } = preparerSalon();
    salon.changerVitesse(vitesse);
    const partie = lancerPartieSimulee(t, salon);
    assert.equal(partie.pauseBots(), delai);
  });
}

test('un changement de vitesse atteint la partie déjà lancée', (t) => {
  const { salon } = preparerSalon();
  salon.changerVitesse('lente');
  const partie = lancerPartieSimulee(t, salon);
  assert.equal(partie.pauseBots(), 3500);

  salon.changerVitesse('rapide');
  assert.equal(partie.pauseBots(), 1000);
});

for (const [evenement, donnees] of [
  ['selectionChangee', []],
  ['courseChangee', []],
  ['courseFinie', [{ numero: 2, ordreChoix: ['Zoé', 'Alec'] }]],
  ['courseTermineeDetail', [{ numero: 2, journal: [{ acteur: 'j1', type: 'AVANCER' }] }]],
]) {
  test(`le salon relaie ${evenement} une seule fois avec les données de la partie`, (t) => {
    const { salon } = preparerSalon();
    const partie = lancerPartieSimulee(t, salon, evenement === 'selectionChangee' ? 'selection' : 'course');
    const recevoir = t.mock.fn();
    salon.abonner({ [evenement]: recevoir });

    partie.observateur[evenement](...donnees);

    assert.equal(recevoir.mock.callCount(), 1);
    assert.equal(recevoir.mock.calls[0].arguments[0], salon);
    assert.deepEqual(recevoir.mock.calls[0].arguments.slice(1), donnees);
  });
}

test('un changement de statut avertit les observateurs du salon', (t) => {
  const { salon } = preparerSalon();
  const partie = lancerPartieSimulee(t, salon);
  const salonChange = t.mock.fn();
  salon.abonner({ salonChange });
  partie.observateur.statutChange();

  assert.equal(salonChange.mock.callCount(), 1);
  assert.equal(salonChange.mock.calls[0].arguments[0], salon);
});

test('le résultat final est transmis avec le code du salon et les réglages de la partie', (t) => {
  const { salon } = preparerSalon();
  salon.changerVitesse('rapide');
  salon.changerPlaces(2);
  const partie = lancerPartieSimulee(t, salon, 'fin');
  const partieTerminee = t.mock.fn();
  salon.abonner({ partieTerminee });
  const joueurs = [{ nom: 'Alec', total: 12, rang: 1 }, { nom: 'Bot 1', total: 7, rang: 2 }];

  partie.observateur.resultatFinal({ joueurs });

  assert.equal(partieTerminee.mock.callCount(), 1);
  const [origine, resultat] = partieTerminee.mock.calls[0].arguments;
  assert.equal(origine, salon);
  assert.equal(resultat.code, salon.code);
  assert.equal(resultat.placesMax, 2);
  assert.equal(resultat.vitesseBots, 'rapide');
  assert.deepEqual(resultat.joueurs, joueurs);
  assert.ok(Number.isFinite(Date.parse(resultat.date)));
});

test('le retour au salon arrête la partie et annonce la salle d’attente', (t) => {
  const { salon, espion } = preparerSalon();
  const partie = lancerPartieSimulee(t, salon, 'fin');
  assert.equal(salon.statut, 'fin');

  partie.observateur.retourAuSalon();

  assert.equal(partie.arreter.mock.callCount(), 1);
  assert.equal(salon.statut, 'attente');
  assert.equal(espion.de('salon').at(-1).statut, 'attente');
  assert.equal(espion.de('abandon').length, 0);
});
