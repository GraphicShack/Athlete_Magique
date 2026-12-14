import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GestionnaireTour } from '../src/engine/gestionnaire-tour.js';
import { RegistrePouvoirs } from '../src/characters/pouvoirs/registre-pouvoirs.js';
import { piste, resolveur } from '../outils-test/piste.js';

test('un trébuchement couche le pion sur sa case sans modifier son score', () => {
  const suite = resolveur().trebucher(piste(8, 2, 3), 'a');
  const pion = suite.joueurs[0];
  assert.deepEqual([pion.etat, pion.position, pion.points], ['tombe', 8, 4]);
  assert.equal(suite.journal[0].type, 'TREBUCHE');
});

test('un second trébuchement sur un rocher ne se cumule pas avec le premier', () => {
  const moteur = resolveur();
  const partie = moteur.trebucher(piste(6, 2, 3), 'a');

  const suite = moteur.deplacer(partie, 'a', 1);

  assert.equal(suite.joueurs[0].position, 7);
  assert.equal(suite.joueurs[0].etat, 'tombe');
  assert.equal(suite.journal.filter((e) => e.type === 'TREBUCHE').length, 1);
});

for (const [cas, changement] of [['éliminé', { etat: 'elimine' }], ['arrivé', { position: 31 }]]) {
  test(`un pion ${cas} ne peut plus trébucher ni être éliminé`, () => {
    const partie = piste(5, 5, 3);
    Object.assign(partie.joueurs[0], changement);
    const avant = structuredClone(partie);
    const moteur = resolveur();

    assert.deepEqual(moteur.trebucher(partie, 'a'), avant);
    assert.deepEqual(moteur.eliminer(partie, 'a', 'b'), avant);
  });
}

test('l’élimination retire seulement les étoiles du pion éliminé et conserve le bilan antérieur', () => {
  const partie = piste(5, 5, 3);
  Object.assign(partie.joueurs[0], { points: 6, etoiles: 2, victoires: 1 });
  const avant = structuredClone(partie);

  const suite = resolveur().eliminer(partie, 'a', 'b');

  const pion = suite.joueurs[0];
  assert.deepEqual([pion.etat, pion.points, pion.etoiles, pion.victoires], ['elimine', 4, 0, 1]);
  assert.equal(suite.finie, false);
  const [effet] = suite.journal;
  assert.deepEqual([effet.type, effet.acteur, effet.cible], ['ELIMINE', 'b', 'a']);
  assert.deepEqual(partie, avant);
});

test('à deux joueurs les étoiles du partenaire restent dans le total partagé', () => {
  const partie = piste(5, 5, 10, 8);
  Object.assign(partie.joueurs[0], { idJoueur: 'A', points: 7, etoiles: 2 });
  Object.assign(partie.joueurs[2], { idJoueur: 'A', points: 7, etoiles: 1 });
  partie.joueurs[1].idJoueur = partie.joueurs[3].idJoueur = 'B';

  const suite = resolveur().eliminer(partie, 'a', 'b');

  assert.deepEqual(suite.joueurs.map((p) => p.points), [5, 4, 5, 4]);
  assert.deepEqual(suite.joueurs.map((p) => p.etoiles), [0, 0, 1, 0]);
});

test('un pion éliminé hors de la case de l’Hypnotiste disparaît des cibles possibles', () => {
  const partie = piste(5, 5, 3);
  Object.assign(partie.joueurs[0], { etat: 'elimine' });
  partie.joueurs[2].idPersonnage = 'hypnotiste';
  partie.idActif = 'c';
  partie.tour.etape = 'debut';

  const suite = new GestionnaireTour({ pouvoirs: new RegistrePouvoirs() }).completer(partie);

  const action = suite.tour.actions.find((a) => a.type === 'HYPNOTISER');
  assert.deepEqual(action.ciblesPossibles, ['b']);
});

test('si le dernier survivant arrive seul, la course se termine sans deuxième place', () => {
  const partie = piste(6, 30, 9);
  partie.joueurs[0].etat = partie.joueurs[2].etat = 'elimine';
  partie.idActif = 'b';

  const suite = resolveur().deplacer(partie, 'b', 1);

  assert.equal(suite.finie, true);
  assert.deepEqual(suite.arrivees, ['b']);
  assert.deepEqual(suite.joueurs.map((p) => p.place), [null, 1, null]);
  assert.equal(suite.journal.at(-1).type, 'COURSE_FIN');
});

test('après une première arrivée la course continue si un pion peut encore terminer', () => {
  const partie = piste(5, 5, 31);
  partie.arrivees = ['c'];
  partie.joueurs[2].place = 1;
  const suite = resolveur().eliminer(partie, 'a', 'b');
  assert.equal(suite.finie, false);
  assert.deepEqual(suite.arrivees, ['c']);
});
