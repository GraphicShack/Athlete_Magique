import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PouvoirCentaure } from '../../src/characters/pouvoirs/pouvoir-centaure.js';
import { piste, resolveur } from '../../outils-test/piste.js';

const pouvoir = new PouvoirCentaure();

function appliquer(partie, depasses, id = 'a') {
  const appels = [];
  const deplacement = {
    deplacer(p, cible, pas, { cause }) {
      appels.push([cible, pas, cause.id]);
      return p;
    },
  };
  pouvoir.apresDeplacement(partie, partie.joueurs[0], { id, depasses }, { deplacement });
  return appels;
}

test('le Centaure repousse de deux cases le personnage dépassé', () => {
  assert.deepEqual(appliquer(piste(8, 6, 14), ['b']), [['b', -2, 'centaure']]);
});

test('les pions dépassés reculent dans l’ordre du tour depuis le pion actif', () => {
  const partie = piste(9, 7, 5, 6);
  partie.idActif = 'c';
  assert.deepEqual(appliquer(partie, ['b', 'c', 'd']), [
    ['c', -2, 'centaure'], ['d', -2, 'centaure'], ['b', -2, 'centaure'],
  ]);
});

test('le Centaure ne repousse personne sans dépassement', () => {
  assert.deepEqual(appliquer(piste(5, 5, 8), []), []);
});

test('le Centaure ignore les dépassements effectués par un autre pion', () => {
  assert.deepEqual(appliquer(piste(2, 9, 7), ['c'], 'b'), []);
});

for (const [cas, position, fin, etoiles, etat] of [
  ['limité au départ', 1, 0, 0, null],
  ['sur une étoile', 12, 10, 1, null],
  ['sur un rocher', 9, 7, 0, 'tombe'],
]) {
  test(`recul provoqué par le Centaure ${cas}`, () => {
    const partie = piste(position - 1, position, 18);
    const moteur = resolveur({ apresDeplacement: (p, pion, m, services) =>
      pion.id === 'a' ? pouvoir.apresDeplacement(p, pion, m, services) : p });

    const cible = moteur.deplacer(partie, 'a', 2).joueurs[1];

    assert.deepEqual([cible.position, cible.etoiles, cible.etat], [fin, etoiles, etat]);
  });
}
