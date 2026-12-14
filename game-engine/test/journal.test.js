import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Partie } from '../src/models/partie.js';
import { piste } from '../outils-test/piste.js';

test('le premier événement identifie la course, le tour, l’étape et le pion actif', () => {
  const partie = new Partie(piste(8, 5, 3));
  const suite = partie.noter('DEPLACEMENT').toJSON();
  assert.deepEqual(suite.journal, [{
    id: 'e1', type: 'DEPLACEMENT', course: 2, tour: 3, etape: 'deplacement',
    acteur: 'a', cible: null, cause: null, details: {},
  }]);
});

test('un pouvoir peut agir pendant le tour d’un autre pion', () => {
  const partie = new Partie(piste(8, 8, 3));
  const cause = { genre: 'pouvoir', id: 'bouche' };

  const suite = partie.noter('ELIMINE', { acteur: 'b', cible: 'a', cause }).toJSON();

  const [evenement] = suite.journal;
  assert.equal(suite.idActif, 'a');
  assert.equal(evenement.acteur, 'b');
  assert.equal(evenement.cible, 'a');
  assert.deepEqual(evenement.cause, cause);
});

test('un événement collectif conserve un acteur nul et les détails de la course', () => {
  const partie = new Partie(piste(31, 31, 3));
  const suite = partie.noter('COURSE_FIN', { acteur: null, details: { numero: 2 } }).toJSON();
  assert.equal(suite.journal[0].acteur, null);
  assert.deepEqual(suite.journal[0].details, { numero: 2 });
});

test('les identifiants se suivent même quand le tour et le joueur changent', () => {
  const p = piste(8, 5, 3);
  p.journal = [{ id: 'e1', type: 'COURSE_DEBUT' }, { id: 'e2', type: 'TOUR_FIN' }];
  p.idActif = 'b';
  p.tour = { numero: 4, etape: 'debut' };
  const avant = structuredClone(p);

  const suite = new Partie(p).noter('TOUR_DEBUT').toJSON();

  assert.deepEqual(suite.journal.slice(0, 2), avant.journal);
  const dernier = suite.journal.at(-1);
  assert.deepEqual([dernier.id, dernier.tour, dernier.etape, dernier.acteur], ['e3', 4, 'debut', 'b']);
  assert.deepEqual(p, avant);
});

test('un gain sur une étoile conserve la cause et la valeur attribuée', () => {
  const partie = new Partie(piste(10, 5, 3));
  const cause = { genre: 'case', id: 'etoile' };
  const details = { points: 1, raison: 'case Étoile' };
  const [gain] = partie.noter('POINTS', { cause, details }).toJSON().journal;
  assert.deepEqual(gain.cause, cause);
  assert.deepEqual(gain.details, details);
});
