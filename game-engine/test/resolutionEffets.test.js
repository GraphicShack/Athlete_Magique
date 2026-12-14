import { test } from 'node:test';
import assert from 'node:assert/strict';
import { piste, resolveur } from '../outils-test/piste.js';

test('chaque pouvoir observe le point déjà attribué par la case Étoile', () => {
  const points = [];
  const moteur = resolveur({
    apresDeplacement(partie) {
      points.push(partie.joueurs[0].points);
      return partie;
    },
  });

  moteur.deplacer(piste(8, 2, 4), 'a', 2);

  assert.deepEqual(points, [5, 5, 5]);
});

test('le pion actif a priorité même quand un autre pion se déplace', () => {
  const partie = piste(8, 2, 4, 6);
  partie.idActif = 'c';
  const ordre = [];
  const moteur = resolveur({
    apresDeplacement(p, pion) {
      ordre.push(pion.id);
      return p;
    },
  });

  moteur.deplacer(partie, 'b', 1);

  assert.deepEqual(ordre, ['c', 'd', 'a', 'b']);
});

test('le pouvoir d’un pion éliminé par un effet précédent est ignoré', () => {
  const partie = piste(8, 6, 4);
  partie.idActif = 'b';
  const ordre = [];
  const moteur = resolveur({
    apresDeplacement(p, pion, mouvement, { deplacement }) {
      ordre.push(pion.id);
      return pion.id === 'b' ? deplacement.eliminer(p, 'a', 'b') : p;
    },
  });

  moteur.deplacer(partie, 'b', 2);

  assert.deepEqual(ordre, ['b', 'c']);
});

test('un déplacement secondaire résout sa case et tous ses pouvoirs avant la reprise du premier', () => {
  const ordre = [];
  const moteur = resolveur({
    apresDeplacement(p, pion, mouvement, { deplacement }) {
      ordre.push([mouvement.id, pion.id, p.joueurs[1].etat]);
      if (mouvement.id === 'a' && pion.id === 'a') return deplacement.deplacer(p, 'b', -2);
      return p;
    },
  });

  moteur.deplacer(piste(8, 9, 3), 'a', 3);

  // Chaque ligne donne le pion déplacé, le pouvoir en cours et l’état de b.
  assert.deepEqual(ordre, [
    ['a', 'a', null],
    ['b', 'a', 'tombe'], ['b', 'b', 'tombe'], ['b', 'c', 'tombe'],
    ['a', 'b', 'tombe'], ['a', 'c', 'tombe'],
  ]);
});

test('la deuxième arrivée interrompt les pouvoirs et vide les duels en attente', () => {
  const partie = piste(29, 30, 31);
  partie.arrivees = ['c'];
  partie.joueurs[2].place = 1;
  partie.duelsEnAttente = [{ idDuelliste: 'b', idCible: 'a' }];
  const moteur = resolveur({ apresDeplacement: () => assert.fail('Pouvoir après la fin') });

  const suite = moteur.deplacer(partie, 'a', 2);

  assert.equal(suite.finie, true);
  assert.deepEqual(suite.arrivees, ['c', 'a']);
  assert.deepEqual(suite.duelsEnAttente, []);
  assert.equal(suite.journal.at(-1).type, 'COURSE_FIN');
});
