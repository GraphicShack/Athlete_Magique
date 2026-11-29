// Tests : déconnexions, retours, l'hôte qui part, annuler.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { preparerSalon, jouerJusqua, GRACE } from './outils/preparer.js';

// Alec (hôte), Zoé, 1 bot, rendus à la course.
function salonEnCourse() {
  const outils = preparerSalon();
  const zoe = outils.salon.ajouterHumain('Zoé');
  outils.salon.changerPlaces(3);
  outils.salon.lancer();
  jouerJusqua(outils.salon, outils.horloge, ['j1', zoe.id], () => outils.salon.statut === 'course');
  return { ...outils, zoe };
}

test('un joueur déconnecté pendant la course : un bot joue à sa place', () => {
  const { salon, horloge, espion, zoe } = salonEnCourse();
  salon.deconnecter(zoe.id);

  assert.equal(espion.de('avis').at(-1).avis.type, 'deconnexion');
  assert.equal(salon.vueCourse('j1').joueurs.find(({ id }) => id === zoe.id).deconnecte, true);

  const tourAvant = salon.vueCourse('j1').tour.numero;
  jouerJusqua(salon, horloge, ['j1'], () => salon.vueCourse('j1')?.tour.numero >= tourAvant + 3 || salon.statut !== 'course');
});

test('il revient : il rejoue lui-même, pis tout le monde est averti', () => {
  const { salon, horloge, espion, zoe } = salonEnCourse();
  salon.deconnecter(zoe.id);
  salon.reconnecter(zoe.id);

  assert.equal(espion.de('avis').at(-1).avis.type, 'reconnexion');
  assert.equal(salon.membre(zoe.id).connecte, true);

  jouerJusqua(salon, horloge, ['j1'], () => salon.vueCourse('j1')?.idActif === zoe.id || salon.statut !== 'course');
  if (salon.statut === 'course' && !salon.vueCourse('j1').duel) {
    const avant = JSON.stringify(salon.vueCourse('j1').tour);
    horloge.avancer(60_000);
    assert.equal(JSON.stringify(salon.vueCourse('j1').tour), avant);
  }
});

test("l'hôte part en pleine partie : après la grâce, la partie finit et les autres gagnent", () => {
  const { salon, horloge, espion } = salonEnCourse();
  salon.deconnecter('j1');

  horloge.avancer(GRACE - 1);
  assert.equal(salon.estFerme, false); // il a peut-être juste rechargé la page

  horloge.avancer(1);
  assert.equal(salon.estFerme, true);
  const [{ avis }] = espion.de('ferme');
  assert.equal(avis.raison, 'hote-parti');
  assert.deepEqual(avis.gagnants, ['Zoé']);
  assert.equal(avis.nomHote, 'Alec');
  assert.match(avis.message, /Victoire pour Zoé/);
  // L'hôte, lui, a son propre message (pas l'écran de victoire).
  assert.deepEqual(espion.de('retire').at(-1), { type: 'retire', idMembre: 'j1', avis: { type: 'quitte', message: 'Tu as quitté : la partie est finie.' } });
});

test("l'hôte recharge la page (revient pendant la grâce) : rien ne ferme", () => {
  const { salon, horloge } = salonEnCourse();
  salon.deconnecter('j1');
  horloge.avancer(5000);
  salon.reconnecter('j1');
  horloge.avancer(GRACE * 2);
  assert.equal(salon.estFerme, false);
});

test("l'hôte clique « Quitter » : le salon ferme tout de suite", () => {
  const { salon, espion } = preparerSalon();
  salon.ajouterHumain('Zoé');
  salon.quitter('j1');
  assert.equal(salon.estFerme, true);
  assert.deepEqual(espion.de('ferme')[0].avis.gagnants, []); // pas de partie : pas de gagnant
});

test('avant la partie, un joueur déconnecté trop longtemps est enlevé du salon', () => {
  const { salon, horloge } = preparerSalon();
  const zoe = salon.ajouterHumain('Zoé');
  salon.deconnecter(zoe.id);
  horloge.avancer(GRACE);
  assert.equal(salon.membre(zoe.id), undefined);
});

test("n'importe qui peut annuler la partie : retour à la salle d'attente, les absents sont enlevés", () => {
  const { salon, espion, zoe } = salonEnCourse();
  salon.deconnecter(zoe.id);
  salon.annulerPartie('j1');

  assert.equal(salon.statut, 'attente');
  assert.equal(espion.de('avis').at(-1).avis.type, 'annulee');
  assert.equal(salon.membre(zoe.id), undefined);
  assert.equal(salon.membres.length, 2); // Alec + le bot
});

test('un joueur qui clique « Quitter » pendant la partie est remplacé par un bot', () => {
  const { salon, espion, zoe } = salonEnCourse();
  salon.quitter(zoe.id);
  assert.equal(salon.membre(zoe.id).estAuto, true);
  assert.equal(espion.de('retire').at(-1).idMembre, zoe.id);
});

test("l'hôte se déconnecte pendant la course : un bot joue pour lui pendant sa grâce", () => {
  const { salon, horloge, espion, zoe } = salonEnCourse();
  salon.deconnecter('j1');
  assert.match(espion.de('avis').at(-1).avis.message, /l'hôte.*Un bot joue à sa place/);

  // Le bot doit jouer pour Alec avant la fin de sa grâce.
  const actionsDAlec = () => salon.vueCourse(zoe.id)?.journal.filter(({ acteur }) => acteur === 'j1').length ?? 0;
  const avant = actionsDAlec();
  jouerJusqua(salon, horloge, [zoe.id], () => salon.estFerme || salon.statut !== 'course' || actionsDAlec() > avant);
  assert.equal(salon.estFerme, false);
});

test('« Quitter la partie » : les autres reçoivent « X a quitté la partie »', () => {
  const { salon, espion, zoe } = salonEnCourse();
  salon.quitter(zoe.id);
  const { avis } = espion.de('avis').at(-1);
  assert.equal(avis.type, 'depart');
  assert.equal(avis.message, 'Zoé a quitté la partie. Un bot joue à sa place.');
});
