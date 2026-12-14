import { test } from 'node:test';
import assert from 'node:assert/strict';
import { piste, resolveur } from '../outils-test/piste.js';

for (const [depart, pas, arrivee, type] of [
  [3, 5, 8, 'DEPLACEMENT'], [9, -3, 6, 'RECUL'], [1, -2, 0, 'RECUL'],
]) {
  test(`depuis la case ${depart}, un mouvement de ${pas} mène à ${arrivee} et conserve l’état initial`, () => {
    const partie = piste(depart, 15, 18);
    const avant = structuredClone(partie);

    const suite = resolveur().deplacer(partie, 'a', pas);

    assert.deepEqual(suite.joueurs.map((p) => p.position), [arrivee, 15, 18]);
    assert.deepEqual(suite.bouges, ['a']);
    assert.equal(suite.journal[0].type, type);
    assert.deepEqual(suite.journal[0].details, { de: depart, a: arrivee, cases: Math.abs(arrivee - depart) });
    assert.deepEqual(partie, avant);
  });
}

for (const [cas, position, pas, etat] of [
  ['un déplacement nul sur une étoile', 10, 0, null],
  ['un recul depuis le départ', 0, -2, null],
  ['un déplacement après l’arrivée', 31, -1, null],
  ['un déplacement après élimination', 8, 2, 'elimine'],
]) {
  test(`${cas} ne produit aucun effet`, () => {
    const partie = piste(position, 2, 3);
    partie.joueurs[0].etat = etat;
    const avant = structuredClone(partie);
    assert.deepEqual(resolveur().deplacer(partie, 'a', pas), avant);
  });
}

test('un mouvement non entier est refusé', () => {
  for (const pas of [1.5, '2', NaN, Infinity]) {
    assert.throws(() => resolveur().deplacer(piste(3, 6, 8), 'a', pas), { code: 'DEPLACEMENT_INVALIDE' });
  }
});

for (const pas of [1, 6]) {
  test(`un déplacement de ${pas} depuis la case 30 franchit une seule fois la ligne`, () => {
    const suite = resolveur().deplacer(piste(30, 15, 18), 'a', pas);
    assert.equal(suite.joueurs[0].position, 31);
    assert.deepEqual(suite.arrivees, ['a']);
    assert.equal(suite.finie, false);
  });
}

test('un effet sans droit d’arrivée s’arrête sur la case 30', () => {
  const suite = resolveur().deplacer(piste(29, 2, 3), 'a', 4, { autoriserArrivee: false });
  assert.equal(suite.joueurs[0].position, 30);
  assert.deepEqual(suite.arrivees, []);
});

for (const [cas, positions, pas, attendus] of [
  ['seuls les pions strictement entre le départ et la destination sont dépassés', [3, 3, 6, 9], 6, ['c']],
  ['plusieurs pions peuvent être dépassés ensemble', [3, 4, 6, 8], 6, ['b', 'c', 'd']],
  ['un recul ne compte aucun dépassement', [9, 4, 6], -6, []],
]) {
  test(cas, () => {
    const mouvements = [];
    const moteur = resolveur({
      apresDeplacement(partie, pion, mouvement) {
        if (pion.id === 'a') mouvements.push(mouvement);
        return partie;
      },
    });

    moteur.deplacer(piste(...positions), 'a', pas);

    assert.deepEqual(mouvements, [{ id: 'a', depasses: attendus }]);
  });
}
