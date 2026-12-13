// Tests : départs, victoire par forfait, F5, annuler.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { preparerSalon, simulerPartie, GRACE } from './outils/preparer.js';

// Alec (hôte) + d'autres humains + des bots, rendus à la course.
function salonEnCourse(t, autres = ['Zoé'], places = 3) {
  const outils = preparerSalon();
  const humains = autres.map((nom) => outils.salon.ajouterHumain(nom));
  outils.salon.changerPlaces(places);
  simulerPartie(t, 'course');
  outils.salon.lancer();
  return { ...outils, zoe: humains[0], humains };
}

test('2 joueurs : Zoé quitte → Alec gagne par forfait tout de suite', (t) => {
  const { salon, espion, zoe } = salonEnCourse(t);
  salon.quitter(zoe.id);

  const { avis } = espion.de('avis').at(-1);
  assert.equal(avis.type, 'victoire');
  assert.deepEqual(avis.gagnants, ['Alec']);
  assert.equal(avis.nomParti, 'Zoé');
  assert.equal(salon.statut, 'attente'); // la partie est arrêtée
  assert.equal(salon.membre(zoe.id), undefined);
  assert.equal(espion.de('retire').at(-1).avis.type, 'quitte'); // Zoé a son propre message
});

test("2 joueurs : l'hôte quitte → Zoé gagne par forfait, le salon ferme", (t) => {
  const { salon, espion } = salonEnCourse(t);
  salon.quitter('j1');

  assert.equal(salon.estFerme, true);
  const [{ avis }] = espion.de('ferme');
  assert.equal(avis.type, 'victoire');
  assert.deepEqual(avis.gagnants, ['Zoé']);
  assert.equal(avis.nomParti, 'Alec');
});

test('déconnexion : victoire par forfait après la grâce (3 s), pas avant', (t) => {
  const { salon, horloge, espion, zoe } = salonEnCourse(t);
  salon.deconnecter(zoe.id);

  horloge.avancer(GRACE - 1);
  assert.equal(salon.statut, 'course');
  horloge.avancer(1);
  assert.equal(espion.de('avis').at(-1).avis.type, 'victoire');
  assert.equal(salon.statut, 'attente');
});

test('F5 : il revient pendant la grâce, la partie continue', (t) => {
  const { salon, horloge, espion, zoe } = salonEnCourse(t);
  salon.deconnecter(zoe.id);
  horloge.avancer(GRACE / 2);
  salon.reconnecter(zoe.id);
  horloge.avancer(GRACE * 2);

  assert.equal(espion.de('avis').length, 0);
  assert.equal(salon.statut, 'course');
  assert.equal(salon.membre(zoe.id).connecte, true);
});

test('3 humains : Zoé quitte → un bot la remplace pour de bon, la partie continue', (t) => {
  const { salon, espion, zoe } = salonEnCourse(t, ['Zoé', 'Max'], 4);
  salon.quitter(zoe.id);

  assert.equal(espion.de('avis').at(-1).avis.type, 'depart');
  assert.equal(salon.statut, 'course');
  assert.equal(salon.membre(zoe.id).estAuto, true);

  salon.reconnecter(zoe.id); // trop tard : elle a abandonné
  assert.equal(salon.membre(zoe.id).connecte, false);
});

test('3 humains : Zoé puis Max partent → Alec, le dernier, gagne par forfait', (t) => {
  const { salon, espion, zoe, humains } = salonEnCourse(t, ['Zoé', 'Max'], 4);
  salon.quitter(zoe.id);
  salon.quitter(humains[1].id);

  const { avis } = espion.de('avis').at(-1);
  assert.equal(avis.type, 'victoire');
  assert.deepEqual(avis.gagnants, ['Alec']);
  assert.equal(salon.statut, 'attente');
});

test("salle d'attente : l'hôte quitte → le salon ferme, sans gagnant", () => {
  const { salon, espion } = preparerSalon();
  salon.ajouterHumain('Zoé');
  salon.quitter('j1');
  assert.equal(salon.estFerme, true);
  assert.equal(espion.de('ferme')[0].avis.type, 'ferme');
});

test("salle d'attente : un joueur déconnecté plus que la grâce est enlevé", () => {
  const { salon, horloge } = preparerSalon();
  const zoe = salon.ajouterHumain('Zoé');
  salon.deconnecter(zoe.id);
  horloge.avancer(GRACE);
  assert.equal(salon.membre(zoe.id), undefined);
});

test("l'hôte peut annuler la partie : retour à la salle d'attente", (t) => {
  const { salon, espion } = salonEnCourse(t);
  salon.annulerPartie('j1');
  assert.equal(salon.statut, 'attente');
  assert.equal(espion.de('avis').at(-1).avis.type, 'annulee');
});

test('un joueur non-hôte peut annuler et son nom figure dans l’unique avis d’abandon', (t) => {
  const { salon, espion, zoe } = salonEnCourse(t);
  assert.notEqual(zoe.id, salon.idHote);
  salon.annulerPartie(zoe.id);

  assert.equal(salon.statut, 'attente');
  assert.equal(salon.estFerme, false);
  assert.equal(espion.de('avis').at(-1).avis.type, 'annulee');
  assert.equal(espion.de('abandon').length, 1);
  const { info } = espion.de('abandon')[0];
  assert.equal(info.code, salon.code);
  assert.equal(info.raison, 'cancelled');
  assert.match(info.detail, /Zoé/);
});

test('revenir une milliseconde avant le forfait redonne le contrôle au joueur', (t) => {
  const { salon, zoe, horloge, espion } = salonEnCourse(t);
  salon.deconnecter(zoe.id);
  assert.equal(zoe.estAuto, true);
  horloge.avancer(GRACE - 1);
  salon.reconnecter(zoe.id);
  horloge.avancer(1);

  assert.equal(salon.membre(zoe.id), zoe);
  assert.equal(zoe.estAuto, false);
  assert.equal(salon.statut, 'course');
  assert.equal(espion.de('abandon').length, 0);
});

test('une deuxième déconnexion donne un nouveau délai de grâce complet', (t) => {
  const { salon, zoe, horloge, espion } = salonEnCourse(t);
  salon.deconnecter(zoe.id);
  horloge.avancer(GRACE / 2);
  salon.reconnecter(zoe.id);
  salon.deconnecter(zoe.id);

  horloge.avancer(GRACE - 1);
  assert.equal(salon.statut, 'course');
  assert.equal(espion.de('abandon').length, 0);
  horloge.avancer(1);
  assert.equal(salon.statut, 'attente');
  assert.deepEqual(espion.de('abandon').map(({ info }) => info.raison), ['forfeit']);
});

test('si l’hôte quitte, les humains restants gagnent ensemble et le bot est exclu', (t) => {
  const { salon, espion } = salonEnCourse(t, ['Zoé', 'Max'], 4);
  salon.quitter(salon.idHote);

  assert.equal(salon.estFerme, true);
  assert.deepEqual(espion.de('ferme')[0].avis.gagnants, ['Zoé', 'Max']);
  assert.deepEqual(espion.de('abandon').map(({ info }) => info.raison), ['host_left']);
});

test('quitter après le classement final ne crée pas un abandon', (t) => {
  const { salon, espion } = preparerSalon();
  const zoe = salon.ajouterHumain('Zoé');
  simulerPartie(t, 'fin', { terminee: true });
  salon.lancer();
  salon.quitter(zoe.id);

  assert.equal(salon.membre(zoe.id), undefined);
  assert.equal(espion.de('abandon').length, 0);
});
