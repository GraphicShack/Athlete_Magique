import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MoteurJeu } from '../src/index.js';
import { partieTour } from '../outils-test/tour.js';
import { enAttente, resolu } from '../outils-test/duel.js';
import { bilan } from '../outils-test/classement.js';
import { sequence } from '../outils-test/preparer.js';

// Une écriture, même temporaire, sur l’état fourni doit faire échouer le test.
function figer(objet) {
  if (objet && typeof objet === 'object') {
    for (const valeur of Object.values(objet)) figer(valeur);
    Object.freeze(objet);
  }
  return objet;
}

test('deux choix issus de la même sélection restent indépendants', () => {
  const moteur = new MoteurJeu();
  const selection = figer({
    idChoisit: 'a', ordreChoix: ['a', 'b'], personnagesTires: ['banana', 'lievre'], choix: [],
  });
  const premier = moteur.choisirPersonnage(selection, 'banana');
  const second = moteur.choisirPersonnage(selection, 'lievre');

  assert.deepEqual(premier.choix, [{ idJoueur: 'a', idPersonnage: 'banana' }]);
  assert.deepEqual(second.choix, [{ idJoueur: 'a', idPersonnage: 'lievre' }]);
  assert.deepEqual(selection.choix, []);
});

test('deux lancers depuis le même tour conservent chacun leur dé et leur journal', () => {
  const p = partieTour('lancer');
  p.bouges = [];
  p.duelsEnAttente = [];
  p.tour.actions = [{ type: 'LANCER' }];
  const moteur = new MoteurJeu({ aleatoire: sequence(0, 0.99) });

  const premier = moteur.jouerAction(figer(p), 'LANCER');
  const second = moteur.jouerAction(p, 'LANCER');

  assert.deepEqual([premier.tour.de.valeur, second.tour.de.valeur], [1, 6]);
  assert.deepEqual([premier.journal[0].details.valeur, second.journal[0].details.valeur], [1, 6]);
  assert.equal(p.tour.de.valeur, null);
  assert.deepEqual(p.journal, []);
});

test('accepter et refuser le même duel produit deux suites indépendantes', () => {
  const p = figer(enAttente());
  const moteur = new MoteurJeu({ aleatoire: sequence(0, 0.99) });

  const accepte = moteur.jouerReponseDuel(p, true);
  const refuse = moteur.jouerReponseDuel(p, false);

  assert.equal(accepte.duel.gagnant, 'b');
  assert.equal(refuse.duel, null);
  assert.equal(p.duel.valeurs, null);
  assert.deepEqual(p.journal, []);
});

test('terminer un duel conserve le résultat affiché et les positions de l’état précédent', () => {
  const p = figer(resolu('a'));
  const suite = new MoteurJeu().jouerFinDuel(p);
  assert.equal(suite.duel, null);
  assert.equal(suite.joueurs[0].position, 10);
  assert.deepEqual(p.duel.valeurs, { a: 6, b: 2 });
  assert.equal(p.joueurs[0].position, 8);
});

test('le classement final accepte une liste de pions entièrement figée', () => {
  const p = figer(bilan());
  const resultat = new MoteurJeu().classementFinal(p);
  assert.deepEqual(resultat.joueurs.map((j) => j.id), ['a', 'c', 'b']);
  assert.deepEqual(p.joueurs.map((j) => j.id), ['a', 'b', 'c']);
});
