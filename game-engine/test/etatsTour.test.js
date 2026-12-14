import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RegistreEtats } from '../src/engine/etats-tour.js';
import { gestionnaire, partieTour } from '../outils-test/tour.js';

const etats = new RegistreEtats();
const pouvoir = { actionsDebut: () => null, actionsLancer: () => null };

for (const [etape, lancers, action] of [
  ['debut', 0, 'COMMENCER'], ['lancer', 0, 'LANCER'], ['lancer', 1, 'AVANCER'],
  ['deplacement', 1, 'AVANCER'], ['fin', 1, 'FINIR_TOUR'],
]) {
  test(`sans pouvoir à l’étape ${etape} après ${lancers} lancer(s), seule l’action ${action} est permise`, () => {
    const etat = etats.obtenir(etape);
    assert.deepEqual(etat.actionsDisponibles({ pouvoir, de: { lancers } }), [{ type: action }]);
  });
}

test('le début du tour transmet les cibles au pouvoir qui remplace l’action habituelle', () => {
  const pouvoir = { actionsDebut: ({ cibles }) => [{ type: 'HYPNOTISER', ciblesPossibles: cibles }] };
  const actions = etats.obtenir('debut').actionsDisponibles({ pouvoir, cibles: ['b'] });
  assert.deepEqual(actions, [{ type: 'HYPNOTISER', ciblesPossibles: ['b'] }]);
});

test('après un lancer, le choix proposé par le pouvoir précède le déplacement', () => {
  const pouvoir = { actionsLancer: ({ de }) => de.valeur === 4 ? [{ type: 'GARDER' }] : null };
  const de = { valeur: 4, lancers: 1 };
  assert.deepEqual(etats.obtenir('lancer').actionsDisponibles({ pouvoir, de }), [{ type: 'GARDER' }]);
});

for (const [situation, changement] of [
  ['pendant un duel', { duel: { id: 'd1' } }], ['après la course', { finie: true }],
]) {
  test(`le moteur retire les actions et désactive le pouvoir ${situation}`, () => {
    const partie = partieTour('debut', 'hypnotiste');
    partie.tour.actions = [{ type: 'HYPNOTISER' }];
    partie.tour.pouvoirActif = true;

    const { tour } = gestionnaire().completer({ ...partie, ...changement });

    assert.deepEqual(tour.actions, []);
    assert.equal(tour.pouvoirActif, false);
  });
}
