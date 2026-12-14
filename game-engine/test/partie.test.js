import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Partie } from '../src/models/partie.js';

function preparer() {
  return new Partie({
    idActif: 'b:1',
    joueurs: [
      { id: 'a:1', idJoueur: 'a', position: 8, points: 3 },
      { id: 'b:1', idJoueur: 'b', position: 8, points: 5 },
      { id: 'a:2', idJoueur: 'a', position: 30, points: 3, etat: 'tombe' },
      { id: 'b:2', idJoueur: 'b', position: 31, points: 5 },
    ],
  });
}

const ids = (pions) => pions.map((p) => p.id);

test('la recherche distingue deux pions du même propriétaire', () => {
  const partie = preparer();
  assert.equal(partie.trouver('a:1').position, 8);
  assert.equal(partie.trouver('a:2').position, 30);
});

test('la recherche refuse un pion absent', () => {
  assert.throws(() => preparer().trouver('c:1'), { code: 'PERSONNAGE_INCONNU' });
});

test('le pion actif est identifié même au milieu de la liste', () => {
  assert.equal(preparer().actif().id, 'b:1');
});

test('les autres pions en course incluent le pion tombé sur la case 30 et excluent le pion arrivé', () => {
  assert.deepEqual(ids(preparer().autresEnCourse('b:1')), ['a:1', 'a:2']);
});

test('les voisins partagent exactement la même case que le pion considéré', () => {
  assert.deepEqual(ids(preparer().voisins('a:1')), ['b:1']);
});

test('un pion éliminé est exclu des voisins et des autres pions en course', () => {
  const partie = preparer().changerJoueur('a:1', { etat: 'elimine' });
  assert.deepEqual(partie.voisins('b:1'), []);
  assert.deepEqual(ids(partie.autresEnCourse('b:1')), ['a:2']);
});

test('la priorité commence au pion actif et reprend au début de la liste', () => {
  const partie = preparer();
  assert.deepEqual(ids(partie.ordreDepuisActif()), ['b:1', 'a:2', 'b:2', 'a:1']);
  assert.deepEqual(ids(partie.toJSON().joueurs), ['a:1', 'b:1', 'a:2', 'b:2']);
});

test('déplacer un pion préserve son partenaire et la partie précédente', () => {
  const partie = preparer();
  const avant = structuredClone(partie.toJSON());

  const suite = partie.changerJoueur('a:1', { position: 12 });

  assert.deepEqual(suite.toJSON().joueurs.map((p) => p.position), [12, 8, 30, 31]);
  assert.deepEqual(partie.toJSON(), avant);
});

test('une victoire est attribuée aux deux pions du propriétaire seulement', () => {
  const suite = preparer().changerProprietaire('b:2', { victoires: 1 });
  assert.deepEqual(suite.toJSON().joueurs.map((p) => p.victoires ?? 0), [0, 1, 0, 1]);
});

test('les gains et les pertes restent synchronisés sans doubler les points', () => {
  const partie = preparer();
  const gains = partie.modifierPoints('a:2', 2);
  const pertes = gains.modifierPoints('a:1', -1);

  const scores = (p) => p.toJSON().joueurs.map((j) => j.points);
  assert.deepEqual(scores(partie), [3, 5, 3, 5]);
  assert.deepEqual(scores(gains), [5, 5, 5, 5]);
  assert.deepEqual(scores(pertes), [4, 5, 4, 5]);
});
