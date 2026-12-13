// Scores des comptes et des invités, rangs et données publiques.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DepotMemoire } from '../src/adaptateurs/DepotMemoire.js';
import { classerScores, creerRoutesHonneur } from '../src/routes/routesHonneur.js';
import { isolerRoute } from './outils/routeSimulee.js';

const guestSessionId = 'invite-123';

async function preparerScores() {
  const depot = new DepotMemoire();
  await depot.enregistrerPartie({
    code: 'ABCDEF',
    joueurs: [
      { nom: 'Zoé', type: 'compte', userId: 17, total: 9, victoires: 0 },
      { nom: 'Bot 1', bot: true, total: 12, victoires: 1 },
      { nom: 'Alec', type: 'invite', guestSessionId, total: 9, victoires: 2 },
    ],
  });
  return depot;
}

for (const [filtre, attendus] of [
  ['tous', ['Alec', 'Zoé']], ['comptes', ['Zoé']], ['invites', ['Alec']],
]) {
  test(`filtre ${filtre} : les bots sont exclus même avec le meilleur score`, async () => {
    const depot = await preparerScores();
    const scores = await depot.meilleursScores(filtre);
    assert.deepEqual(scores.map((score) => score.pseudo), attendus);
  });
}

test('les scores sont triés par points puis par victoires à égalité', async () => {
  const depot = await preparerScores();
  await depot.enregistrerPartie({ joueurs: [{ nom: 'Max', total: 11 }, { nom: 'Léa', total: 4 }] });
  const scores = await depot.meilleursScores();
  assert.deepEqual(scores.map((s) => [s.pseudo, s.score]), [['Max', 11], ['Alec', 9], ['Zoé', 9], ['Léa', 4]]);
});

test('deux scores égaux obtiennent le même rang malgré des nombres de victoires différents', () => {
  const classes = classerScores([{ score: 9, victoires: 2 }, { score: 9, victoires: 0 }, { score: 6 }]);
  assert.deepEqual(classes.map(({ rang }) => rang), [1, 1, 3]);
});

for (const [acteur, attendus] of [
  [{ type: 'account', userId: 17 }, [true, false, false]],
  [{ type: 'guest', guestSessionId }, [false, true, false]],
  [{ type: 'anonymous' }, [false, false, false]],
]) {
  test(`vue publique pour ${acteur.type} : vous dépend de l’identité et non du pseudo`, () => {
    const scores = classerScores([
      { pseudo: 'Max', type: 'compte', userId: 17, score: 10 },
      { pseudo: 'Max', type: 'invite', guestSessionId, score: 9 },
      { pseudo: 'Max', type: 'invite', guestSessionId: 'invite-456', score: 8 },
    ], acteur);
    assert.deepEqual(scores.map((s) => s.vous), attendus);
    for (const score of scores) {
      assert.equal('userId' in score, false);
      assert.equal('guestSessionId' in score, false);
    }
  });
}

test('renommer un invité conserve les points enregistrés sans dupliquer le score', async () => {
  const depot = await preparerScores();
  const resultat = await depot.enregistrerScoreInvite({ guestSessionId, pseudo: '  Max  ', score: 999 });
  assert.equal(resultat.score, 9);
  assert.equal(resultat.pseudo, 'Max');
  assert.equal(resultat.vous, true);
  assert.equal('guestSessionId' in resultat, false);
  assert.deepEqual((await depot.meilleursScores('invites')).map((s) => s.pseudo), ['Max']);
});

test('sans numéro de partie, seul le dernier score de l’invité est renommé', async () => {
  const depot = await preparerScores();
  await depot.enregistrerPartie({ joueurs: [{ nom: 'Alec', guestSessionId, total: 5 }] });
  await depot.enregistrerScoreInvite({ guestSessionId, pseudo: 'Max' });
  const scores = await depot.meilleursScores('invites');
  assert.deepEqual(scores.map((s) => [s.pseudo, s.score]), [['Alec', 9], ['Max', 5]]);
});

test('une session est obligatoire pour enregistrer le score invité', async () => {
  const depot = await preparerScores();
  await assert.rejects(depot.enregistrerScoreInvite({}), { code: 'NON_AUTHENTIFIE', statutHttp: 401 });
});

test('une session étrangère ne peut pas renommer le score d’une autre partie', async () => {
  const depot = await preparerScores();
  await assert.rejects(depot.enregistrerScoreInvite({
    guestSessionId: 'invite-456', gameId: 1, pseudo: 'Max',
  }), { code: 'INTROUVABLE', statutHttp: 404 });
  assert.equal((await depot.meilleursScores('invites'))[0].pseudo, 'Alec');
});

test('la route transmet la session identifiée et le pseudo, sans accepter les points du client', async (t) => {
  const entree = { pseudo: 'Max', score: 9 };
  const enregistrerScoreInvite = t.mock.fn(async () => entree);
  const traiter = isolerRoute(t, creerRoutesHonneur, { enregistrerScoreInvite }, 'post', '/honneur/invite');
  const reponse = { status: t.mock.fn(() => reponse), json: t.mock.fn() };
  await traiter({
    acteur: { type: 'guest', guestSessionId },
    body: { pseudo: 'Max', gameId: 7, guestSessionId: 'autre-session', score: 999 },
  }, reponse, assert.fail);

  assert.deepEqual(enregistrerScoreInvite.mock.calls[0].arguments, [{ guestSessionId, gameId: 7, pseudo: 'Max' }]);
  assert.deepEqual(reponse.status.mock.calls[0].arguments, [201]);
  assert.deepEqual(reponse.json.mock.calls[0].arguments, [entree]);
});
