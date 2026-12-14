import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gestionnaireDuel, paire, situation, enAttente, resolu } from '../outils-test/duel.js';
import { sequence } from '../outils-test/preparer.js';

for (const [cas, tirages, valeurs, gagnant] of [
  ['le Duelliste gagne', [0.99, 0], { a: 6, b: 1 }, 'a'],
  ['la cible gagne', [0.2, 0.7], { a: 2, b: 5 }, 'b'],
  ['une égalité favorise le Duelliste', [0.5, 0.5], { a: 4, b: 4 }, 'a'],
]) {
  test(`acceptation du duel — ${cas} sans déplacement avant la fin de l’affichage`, () => {
    const p = enAttente();
    const avant = structuredClone(p);

    const suite = gestionnaireDuel().repondreAuDuel(p, true, { id: 'd1', aleatoire: sequence(...tirages) });

    assert.deepEqual(suite.duel, { ...avant.duel, valeurs, gagnant });
    assert.deepEqual(suite.joueurs, avant.joueurs);
    assert.deepEqual(suite.journal.map((e) => e.type), ['DUEL_DECLARE']);
    assert.deepEqual(p, avant);
  });
}

test('le refus clôt le duel sans lancer les dés ni déplacer les adversaires', () => {
  const p = enAttente();
  const avant = structuredClone(p);
  const suite = gestionnaireDuel().repondreAuDuel(p, false, { aleatoire: sequence() });
  assert.equal(suite.duel, null);
  assert.deepEqual(suite.joueurs, avant.joueurs);
  assert.equal(suite.journal[0].type, 'DUEL_PASSE');
  assert.deepEqual(p, avant);
});

test('après un refus, la prochaine cible obtient un identifiant distinct', () => {
  const p = enAttente(8, 8);
  p.duelsEnAttente = [paire('c')];
  const suite = gestionnaireDuel().repondreAuDuel(p, false);
  assert.deepEqual(suite.duel, { id: 'd2', ...paire('c'), valeurs: null, gagnant: null });
  assert.deepEqual(suite.duelsEnAttente, []);
});

for (const [cas, creer, reponse, id, code] of [
  ['aucun duel', situation, true, 'd1', 'DUEL_INVALIDE'],
  ['réponse non booléenne', enAttente, 'false', 'd1', 'DUEL_INVALIDE'],
  ['acceptation périmée', enAttente, true, 'd0', 'DUEL_PERIME'],
  ['refus périmé', enAttente, false, 'd0', 'DUEL_PERIME'],
  ['deuxième réponse', () => resolu('a'), false, 'd1', 'DUEL_INVALIDE'],
]) {
  test(`${cas} — rejet sans tirage ni changement de l’état`, () => {
    const p = creer();
    const avant = structuredClone(p);
    const options = { id, aleatoire: sequence() };
    assert.throws(() => gestionnaireDuel().repondreAuDuel(p, reponse, options),
      { name: 'RegleInvalide', code });
    assert.deepEqual(p, avant);
  });
}
