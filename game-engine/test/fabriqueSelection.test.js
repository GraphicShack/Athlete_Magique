import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FabriqueSelection } from '../src/factories/fabrique-selection.js';
import { Selection } from '../src/models/selection.js';
import { joueurs } from '../outils-test/preparer.js';

test('la fabrique retourne une sélection prête pour le premier choix', () => {
  const participants = joueurs(5, 1, 3);

  const selection = new FabriqueSelection().creer(2, participants, 'j3', { aleatoire: () => 0.5 });

  assert.deepEqual(selection.course, { numero: 2, nombreCourses: 3 });
  assert.equal(selection.idMoi, 'j3');
  assert.deepEqual(selection.ordreChoix, ['j2', 'j3', 'j1']);
  assert.equal(selection.idChoisit, 'j2');
  assert.equal(selection.personnagesTires.length, 5);
  assert.deepEqual(selection.choix, []);
});

test('la fabrique transmet au modèle le tirage et l’ordre imposé et retourne les données sérialisées', (t) => {
  const participants = joueurs(0, 0);
  const options = { aleatoire: () => 0.25, ordreJoueurs: ['j2', 'j1'] };
  const donnees = { idChoisit: 'j2' };
  const creer = t.mock.method(Selection, 'creer', () => ({ toJSON: () => donnees }));

  const selection = new FabriqueSelection().creer(1, participants, 'j1', options);

  assert.equal(creer.mock.callCount(), 1);
  assert.deepEqual(creer.mock.calls[0].arguments, [1, participants, 'j1', options]);
  assert.equal(selection, donnees);
});
