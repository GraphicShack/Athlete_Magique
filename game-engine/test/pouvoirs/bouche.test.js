import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PouvoirBouche } from '../../src/characters/pouvoirs/pouvoir-bouche.js';
import { Partie } from '../../src/models/partie.js';
import { piste, resolveur } from '../../outils-test/piste.js';

const pouvoir = new PouvoirBouche();

for (const [cas, positions, cible] of [
  ['une seule cible', [8, 8, 5], 'a'], ['aucune cible', [3, 8, 5], null],
  ['deux cibles', [8, 8, 8], null], ['une cible différente', [3, 8, 8], 'c'],
]) {
  test(`arrêt de B.O.U.C.H.E. avec ${cas}`, (t) => {
    const partie = piste(...positions);
    const eliminer = t.mock.fn((p) => p);
    pouvoir.apresDeplacement(partie, partie.joueurs[1], { id: 'b' }, { deplacement: { eliminer } });
    assert.deepEqual(eliminer.mock.calls.map((appel) => appel.arguments.slice(1)), cible ? [[cible, 'b']] : []);
  });
}

test('B.O.U.C.H.E. reste inactif quand un adversaire le rejoint', () => {
  const partie = piste(8, 8, 5);
  assert.equal(pouvoir.apresDeplacement(partie, partie.joueurs[1], { id: 'a' }, {}), partie);
});

test('B.O.U.C.H.E. téléporté sur une cible seule l’élimine', () => {
  const suite = teleporter('b');
  assert.equal(suite.joueurs[0].etat, 'elimine');
});

test('une cible téléportée sur B.O.U.C.H.E. survit', () => {
  const suite = teleporter('a');
  assert.equal(suite.joueurs[0].etat, null);
});

function teleporter(id) {
  const partie = new Partie(piste(4, 8, 1)).placer(id, id === 'b' ? 4 : 8).toJSON();
  const moteur = resolveur({ apresArret: (p, pion, services) =>
    pion.idPersonnage === 'bouche' ? pouvoir.apresArret(p, pion, services) : p });
  return moteur.sArreter(partie, id);
}

test('un pion éliminé ne protège pas la seule cible restante', () => {
  const partie = piste(8, 8, 8);
  partie.joueurs[2].etat = 'elimine';
  const suite = pouvoir.apresArret(partie, partie.joueurs[1], { deplacement: resolveur() });
  assert.equal(suite.joueurs[0].etat, 'elimine');
});
