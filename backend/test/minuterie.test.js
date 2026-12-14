// Une seule action en attente, avec une horloge contrôlée par le test.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Minuterie } from '../src/services/temps/Minuterie.js';
import { HorlogeManuelle } from './outils/HorlogeManuelle.js';

function preparerMinuterie() {
  const horloge = new HorlogeManuelle();
  return { horloge, minuterie: new Minuterie(horloge) };
}

test('l’action attend le délai complet puis se déclenche une seule fois', (t) => {
  const { horloge, minuterie } = preparerMinuterie();
  const action = t.mock.fn();
  assert.equal(minuterie.enAttente, false);

  minuterie.planifier(1000, action);
  horloge.avancer(999);
  assert.equal(action.mock.callCount(), 0);
  assert.equal(minuterie.enAttente, true);

  horloge.avancer(1);
  assert.equal(action.mock.callCount(), 1);
  assert.equal(minuterie.enAttente, false);
  horloge.avancer(5000);
  assert.equal(action.mock.callCount(), 1);
});

test('annuler deux fois reste sans effet sur les actions suivantes', (t) => {
  const { horloge, minuterie } = preparerMinuterie();
  const annulee = t.mock.fn();
  const suivante = t.mock.fn();
  minuterie.planifier(500, annulee);
  minuterie.annuler();
  minuterie.annuler();
  assert.equal(minuterie.enAttente, false);

  minuterie.planifier(600, suivante);
  horloge.avancer(600);
  assert.equal(annulee.mock.callCount(), 0);
  assert.equal(suivante.mock.callCount(), 1);
});

test('remplacer une tâche repart du moment où la nouvelle est planifiée', () => {
  const { horloge, minuterie } = preparerMinuterie();
  const appels = [];
  minuterie.planifier(1000, () => appels.push('ancienne'));
  horloge.avancer(400);
  minuterie.planifier(800, () => appels.push('nouvelle'));

  horloge.avancer(799);
  assert.deepEqual(appels, []);
  horloge.avancer(1);
  assert.deepEqual(appels, ['nouvelle']);
});

test('une action peut en planifier une autre sans perdre le suivi de la minuterie', (t) => {
  const { horloge, minuterie } = preparerMinuterie();
  const suite = t.mock.fn();
  minuterie.planifier(10, () => minuterie.planifier(20, suite));
  horloge.avancer(10);
  assert.equal(minuterie.enAttente, true);
  assert.equal(suite.mock.callCount(), 0);
  horloge.avancer(20);
  assert.equal(suite.mock.callCount(), 1);
  assert.equal(minuterie.enAttente, false);
});

test('une action qui échoue est journalisée et la minuterie reste utilisable', (t) => {
  const { horloge, minuterie } = preparerMinuterie();
  const journal = t.mock.method(console, 'error', () => {});
  const erreur = new Error('Action impossible');
  minuterie.planifier(10, () => { throw erreur; });

  assert.doesNotThrow(() => horloge.avancer(10));
  assert.equal(journal.mock.callCount(), 1);
  assert.ok(journal.mock.calls[0].arguments.includes(erreur));
  assert.equal(minuterie.enAttente, false);

  const suite = t.mock.fn();
  minuterie.planifier(10, suite);
  horloge.avancer(10);
  assert.equal(suite.mock.callCount(), 1);
});
