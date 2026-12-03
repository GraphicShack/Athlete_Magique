// Tests : une partie complète et qui a le droit de jouer.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { preparerSalon, jouerJusqua, jouerHumain } from './outils/preparer.js';
import { PAUSES_BOTS } from '../src/services/regles/cadence.js';

test('une partie de 3 courses va jusqu’au bout, pis le classement final est annoncé une fois', () => {
  const { salon, horloge, espion } = preparerSalon();
  salon.lancer(); // Alec + 3 bots
  jouerJusqua(salon, horloge, ['j1'], () => salon.resultatCourse()?.numero === 3);

  const fins = espion.de('fin').map(({ resultat }) => resultat);
  assert.deepEqual(fins.map(({ numero }) => numero), [1, 2, 3]);
  assert.deepEqual(fins.at(-1).ordreChoix, []); // plus de prochaine course

  const [{ partie }] = espion.de('terminee');
  assert.equal(espion.de('terminee').length, 1);
  assert.equal(partie.joueurs.length, 4);
  assert.equal(partie.joueurs[0].rang, 1);
  partie.joueurs.slice(1).forEach((joueur, rang) => assert.ok(joueur.total <= partie.joueurs[rang].total));
  const alec = fins.at(-1).joueurs.find(({ id }) => id === 'j1');
  assert.equal(partie.joueurs.find(({ nom }) => nom === 'Alec').total, alec.total);
});

test('fin de course : ordreChoix est l’ordre réellement utilisé à la sélection suivante', () => {
  const { salon, horloge } = preparerSalon();
  salon.lancer();
  jouerJusqua(salon, horloge, ['j1'], () => salon.statut === 'fin');
  const { ordreChoix } = salon.resultatCourse();

  salon.courseSuivante();
  const selection = salon.vueSelection('j1');
  assert.deepEqual(selection.joueurs.map(({ nom }) => nom), ordreChoix);
  assert.equal(selection.course.numero, 2);
});

test('après la 3e course, « course suivante » ramène tout le monde à la salle d’attente', () => {
  const { salon, horloge } = preparerSalon();
  salon.lancer();
  jouerJusqua(salon, horloge, ['j1'], () => salon.resultatCourse()?.numero === 3);
  salon.courseSuivante();
  assert.equal(salon.statut, 'attente');
  assert.equal(salon.membres.length, 4); // les bots restent pour rejouer
});

test('à 2 joueurs : 4 pions, pis idMoi pointe vers MON pion qui doit agir', () => {
  const { salon, horloge } = preparerSalon();
  salon.changerPlaces(2);
  const zoe = salon.ajouterHumain('Zoé');
  salon.lancer();

  const vue = salon.vueSelection('j1');
  assert.equal(vue.joueurs.length, 4);
  assert.equal(vue.personnagesTires.length, 6);
  // Celui qui choisit voit idMoi === idChoisit ; l'autre voit un de SES pions.
  const quiChoisit = vue.idChoisit.split('-')[0];
  const autre = quiChoisit === 'j1' ? zoe.id : 'j1';
  assert.equal(salon.vueSelection(quiChoisit).idMoi, vue.idChoisit);
  assert.ok(salon.vueSelection(autre).idMoi.startsWith(`${autre}-`));

  jouerJusqua(salon, horloge, ['j1', zoe.id], () => salon.statut === 'course');
  const course = salon.vueCourse('j1');
  assert.equal(course.joueurs.length, 4);
  assert.equal(new Set(course.joueurs.map(({ numero }) => numero)).size, 4);
});

test("ce n'est pas ton tour : refusé, sans rien changer", () => {
  const { salon, horloge } = preparerSalon();
  salon.changerPlaces(2);
  const zoe = salon.ajouterHumain('Zoé');
  salon.lancer();
  jouerJusqua(salon, horloge, ['j1', zoe.id], () => salon.statut === 'course');

  const vue = salon.vueCourse('j1');
  const quiNeJouePas = vue.idActif.startsWith('j1') ? zoe.id : 'j1';
  assert.throws(() => salon.jouerAction(quiNeJouePas, 'COMMENCER'), { code: 'PAS_TON_TOUR' });
  assert.deepEqual(salon.vueCourse('j1').tour, vue.tour);
});

test('une action inconnue est refusée par le moteur', () => {
  const { salon, horloge } = preparerSalon();
  salon.changerPlaces(2);
  salon.ajouterHumain('Zoé');
  salon.lancer();
  jouerJusqua(salon, horloge, ['j1', 'j2'], () => salon.statut === 'course');
  const quiJoue = salon.vueCourse('j1').idActif.split('-')[0];
  assert.throws(() => salon.jouerAction(quiJoue, 'TRICHER'), { code: 'ACTION_REFUSEE' });
});

test('un bot attend la pause « vitesse des bots » avant de choisir', () => {
  const { salon, horloge } = preparerSalon();
  salon.changerVitesse('lente');
  salon.changerPlaces(2);
  salon.lancer(); // Alec + 1 bot ; on s'assure que c'est au bot de choisir
  if (jouerHumain(salon, 'j1')) {
  }
  const avant = salon.vueSelection('j1').choix.length;
  horloge.avancer(PAUSES_BOTS.lente - 1);
  assert.equal(salon.vueSelection('j1').choix.length, avant);
  horloge.avancer(1);
  assert.equal(salon.vueSelection('j1').choix.length, avant + 1);
});
