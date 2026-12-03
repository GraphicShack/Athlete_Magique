// Tests : départs, victoire par forfait, F5, annuler.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { preparerSalon, jouerJusqua, GRACE } from './outils/preparer.js';

// Alec (hôte) + d'autres humains + des bots, rendus à la course.
function salonEnCourse(autres = ['Zoé'], places = 3) {
  const outils = preparerSalon();
  const humains = autres.map((nom) => outils.salon.ajouterHumain(nom));
  outils.salon.changerPlaces(places);
  outils.salon.lancer();
  jouerJusqua(outils.salon, outils.horloge, ['j1', ...humains.map(({ id }) => id)], () => outils.salon.statut === 'course');
  return { ...outils, zoe: humains[0], humains };
}

test('2 joueurs : Zoé quitte → Alec gagne par forfait tout de suite', () => {
  const { salon, espion, zoe } = salonEnCourse();
  salon.quitter(zoe.id);

  const { avis } = espion.de('avis').at(-1);
  assert.equal(avis.type, 'victoire');
  assert.deepEqual(avis.gagnants, ['Alec']);
  assert.equal(avis.nomParti, 'Zoé');
  assert.equal(salon.statut, 'attente'); // la partie est arrêtée
  assert.equal(salon.membre(zoe.id), undefined);
  assert.equal(espion.de('retire').at(-1).avis.type, 'quitte'); // Zoé a son propre message
});

test("2 joueurs : l'hôte quitte → Zoé gagne par forfait, le salon ferme", () => {
  const { salon, espion } = salonEnCourse();
  salon.quitter('j1');

  assert.equal(salon.estFerme, true);
  const [{ avis }] = espion.de('ferme');
  assert.equal(avis.type, 'victoire');
  assert.deepEqual(avis.gagnants, ['Zoé']);
  assert.equal(avis.nomParti, 'Alec');
});

test('déconnexion : victoire par forfait après la grâce (3 s), pas avant', () => {
  const { salon, horloge, espion, zoe } = salonEnCourse();
  salon.deconnecter(zoe.id);

  horloge.avancer(GRACE - 1);
  assert.equal(salon.statut, 'course');
  horloge.avancer(1);
  assert.equal(espion.de('avis').at(-1).avis.type, 'victoire');
  assert.equal(salon.statut, 'attente');
});

test('F5 : il revient pendant la grâce, la partie continue', () => {
  const { salon, horloge, espion, zoe } = salonEnCourse();
  salon.deconnecter(zoe.id);
  horloge.avancer(GRACE / 2);
  salon.reconnecter(zoe.id);
  horloge.avancer(GRACE * 2);

  assert.equal(espion.de('avis').length, 0);
  assert.ok(['course', 'fin', 'selection'].includes(salon.statut));
});

test('3 humains : Zoé quitte → un bot la remplace pour de bon, la partie continue', () => {
  const { salon, horloge, espion, zoe, humains } = salonEnCourse(['Zoé', 'Max'], 4);
  salon.quitter(zoe.id);

  assert.equal(espion.de('avis').at(-1).avis.type, 'depart');
  assert.equal(salon.statut, 'course');
  assert.equal(salon.membre(zoe.id).estAuto, true);

  salon.reconnecter(zoe.id); // trop tard : elle a abandonné
  assert.equal(salon.membre(zoe.id).connecte, false);

  // Ses tours se jouent tout seuls.
  const actionsDeZoe = () => salon.vueCourse('j1')?.journal.filter(({ acteur }) => acteur === zoe.id).length ?? 0;
  const avant = actionsDeZoe();
  jouerJusqua(salon, horloge, ['j1', humains[1].id], () => salon.statut !== 'course' || actionsDeZoe() > avant);
});

test('3 humains : Zoé puis Max partent → Alec, le dernier, gagne par forfait', () => {
  const { salon, espion, zoe, humains } = salonEnCourse(['Zoé', 'Max'], 4);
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

test("n'importe qui peut annuler la partie : retour à la salle d'attente", () => {
  const { salon, espion } = salonEnCourse();
  salon.annulerPartie('j1');
  assert.equal(salon.statut, 'attente');
  assert.equal(espion.de('avis').at(-1).avis.type, 'annulee');
});
