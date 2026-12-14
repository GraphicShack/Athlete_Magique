import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ResolveurDeplacement } from '../src/engine/resolveur-deplacement.js';
import { RegistrePouvoirs } from '../src/characters/pouvoirs/registre-pouvoirs.js';

function franchirLigne(dejaArrive) {
  const moteur = new ResolveurDeplacement({ pouvoirs: new RegistrePouvoirs() });
  const joueurs = ['centaure', 'magicien', 'lievre'].map((id, i) => ({
    id, idJoueur: id, idPersonnage: id, position: [25, 28, dejaArrive ? 31 : 5][i],
    points: 0, pointsCourse: 0, victoires: 0, etoiles: 0,
  }));
  const partie = {
    joueurs, idActif: 'centaure', course: { numero: 1 }, tour: { numero: 4, etape: 'deplacement' },
    finie: false, journal: [], bouges: [], rochers: [5, 7, 9], arrivees: dejaArrive ? ['lievre'] : [],
  };
  return moteur.deplacer(partie, 'centaure', 6);
}

test('en terminant premier le Centaure repousse encore le Magicien de deux cases', () => {
  const suite = franchirLigne(false);
  assert.deepEqual(suite.arrivees, ['centaure']);
  assert.equal(suite.finie, false);
  assert.equal(suite.joueurs[1].position, 26);
});

test('en terminant deuxième le Centaure laisse le Magicien sur sa case', () => {
  const suite = franchirLigne(true);
  assert.deepEqual(suite.arrivees, ['lievre', 'centaure']);
  assert.equal(suite.finie, true);
  assert.equal(suite.joueurs[1].position, 28);
});
