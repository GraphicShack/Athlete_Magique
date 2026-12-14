import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gestionnaireDuel, paire, situation, enAttente, resolu } from '../outils-test/duel.js';
import { gestionnaire } from '../outils-test/tour.js';

function terminer(p) {
  return gestionnaire({ duels: gestionnaireDuel() }).jouerFinDuel(p);
}

for (const [cas, creer] of [['absent', situation], ['sans résultat', enAttente]]) {
  test(`impossible de terminer un duel ${cas}`, () => {
    assert.throws(() => gestionnaireDuel().finirDuel(creer()), { code: 'DUEL_INVALIDE' });
  });
}

for (const [gagnant, positions, role] of [
  ['a', [10, 8, 15], 'acteur'], ['b', [8, 10, 15], 'cible'],
]) {
  test(`victoire de ${gagnant} — seul le gagnant avance de deux cases et obtient l’étoile`, () => {
    const p = resolu(gagnant);
    const avant = structuredClone(p);

    const suite = gestionnaireDuel().finirDuel(p);

    assert.equal(suite.duel, null);
    assert.deepEqual(suite.joueurs.map((j) => j.position), positions);
    assert.deepEqual(suite.joueurs.map((j) => j.points), gagnant === 'a' ? [5, 4, 4] : [4, 5, 4]);
    const [evenement] = suite.journal;
    assert.equal(evenement.type, 'DUEL');
    assert.deepEqual(evenement.details, {
      gagnant: role, valeurActeur: p.duel.valeurs.a, valeurCible: p.duel.valeurs.b,
    });
    assert.deepEqual(p, avant);
  });
}

test('le gagnant qui atteint un rocher trébuche', () => {
  const suite = gestionnaireDuel().finirDuel(resolu('b', 5));
  assert.equal(suite.joueurs[1].position, 7);
  assert.equal(suite.joueurs[1].etat, 'tombe');
  assert.equal(suite.joueurs[0].etat, null);
});

test('si le Duelliste rejoint un autre pion, un nouveau duel suspend encore le tour', () => {
  const suite = terminer(resolu('a', 8, 10));
  assert.deepEqual(suite.duel, { id: 'd2', ...paire('c'), valeurs: null, gagnant: null });
  assert.deepEqual(suite.tour.actions, []);
});

test('si la cible gagne, le Duelliste peut défier le voisin resté sur place', () => {
  const p = resolu('b', 8, 8);
  p.duelsEnAttente = [paire('c')];
  const suite = terminer(p);
  assert.equal(suite.duel.idCible, 'c');
  assert.deepEqual(suite.duelsEnAttente, []);
});

test('si le Duelliste quitte la case, le tour interrompu reprend sans duel périmé', () => {
  const p = resolu('a', 8, 8);
  p.duelsEnAttente = [paire('c')];
  const suite = terminer(p);
  assert.equal(suite.duel, null);
  assert.deepEqual(suite.duelsEnAttente, []);
  assert.equal(suite.idActif, 'b');
  assert.equal(suite.tour.numero, 3);
  assert.deepEqual(suite.tour.actions, [{ type: 'FINIR_TOUR' }]);
});

test('le duel qui attribue la deuxième place termine la course sans relancer le tour', () => {
  const p = resolu('b', 29, 31);
  p.arrivees = ['c'];
  p.joueurs[2].place = 1;

  const suite = terminer(p);

  assert.equal(suite.finie, true);
  assert.deepEqual(suite.arrivees, ['c', 'b']);
  assert.equal(suite.joueurs[1].pointsCourse, 2);
  assert.equal(suite.duel, null);
  assert.deepEqual(suite.tour.actions, []);
});
