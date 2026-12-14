import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PouvoirScientifique } from '../../src/characters/pouvoirs/pouvoir-scientifique.js';
import { ResolveurDeplacement } from '../../src/engine/resolveur-deplacement.js';
import { RegistrePouvoirs } from '../../src/characters/pouvoirs/registre-pouvoirs.js';
import { piste, resolveur } from '../../outils-test/piste.js';
import { gestionnaire, partieTour } from '../../outils-test/tour.js';

const pouvoir = new PouvoirScientifique();

test('le Scientifique attend le premier lancer avant de proposer le doublement', () => {
  assert.equal(pouvoir.actionsLancer({ de: { lancers: 0 } }), null);
});

test('après le lancer le Scientifique peut doubler ou garder', () => {
  assert.deepEqual(pouvoir.actionsLancer({ de: { lancers: 1 } }), [{ type: 'DOUBLER' }, { type: 'GARDER' }]);
});

function preparer(valeur) {
  const p = piste(3, 18, 22);
  p.joueurs[0].idPersonnage = 'scientifique';
  p.tour = partieTour('lancer').tour;
  p.tour.de = { valeur, lancers: 1 };
  return p;
}

test('garder le résultat permet un déplacement normal sans chute', () => {
  const g = gestionnaire({ deplacement: resolveur() });
  const suite = g.avancer(g.garder(preparer(2)));
  assert.equal(suite.joueurs[0].position, 5);
  assert.equal(suite.joueurs[0].etat, null);
});

for (const valeur of [1, 6]) {
  test(`doubler un ${valeur} conserve le dé et reporte la chute après le mouvement`, () => {
    const suite = pouvoir.doubler(preparer(valeur), { gestionnaireTour: gestionnaire() });
    assert.equal(suite.tour.cases, valeur * 2);
    assert.equal(suite.tour.de.valeur, valeur);
    assert.equal(suite.tour.trebucheApres, true);
    assert.equal(suite.joueurs[0].etat, null);
  });
}

test('le Scientifique reçoit le point de l’étoile avant de tomber', () => {
  const p = preparer(4);
  p.joueurs[0].position = 2;
  const g = gestionnaire({ deplacement: resolveur() });
  const suite = g.avancer(pouvoir.doubler(p, { gestionnaireTour: g }));
  assert.equal(suite.joueurs[0].position, 10);
  assert.deepEqual(suite.journal.slice(-2).map((e) => e.type), ['POINTS', 'TREBUCHE']);
});

for (const cause of ['rocher', 'banana']) {
  test(`le doublement ne cumule pas une deuxième chute après ${cause}`, () => {
    const p = preparer(cause === 'rocher' ? 2 : 3);
    if (cause === 'banana') p.joueurs[2].position = 5;
    const g = gestionnaire({ deplacement: new ResolveurDeplacement({ pouvoirs: new RegistrePouvoirs() }) });
    const suite = g.avancer(pouvoir.doubler(p, { gestionnaireTour: g }));
    const chutes = suite.journal.filter((e) => e.type === 'TREBUCHE');
    assert.deepEqual(chutes.map((e) => e.cause.id), [cause]);
    assert.equal(suite.joueurs[0].etat, 'tombe');
  });
}
