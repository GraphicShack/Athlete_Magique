// Tests : les contrats et les adaptateurs temporaires.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MoteurCourse, FabriqueMoteurCourse } from '../src/contrats/MoteurCourse.js';
import { StrategieBot } from '../src/contrats/StrategieBot.js';
import { DepotParties } from '../src/contrats/DepotParties.js';
import { FabriqueMoteurJeu } from '../src/adaptateurs/MoteurCourseJeu.js';
import { BotSimple } from '../src/adaptateurs/BotSimple.js';
import { DepotMemoire } from '../src/adaptateurs/DepotMemoire.js';
import { classerScores } from '../src/routes/routesHonneur.js';

test('on ne peut pas créer une interface directement', () => {
  for (const Interface of [MoteurCourse, FabriqueMoteurCourse, StrategieBot, DepotParties]) {
    assert.throws(() => new Interface(), TypeError);
  }
});

test("une classe qui oublie une méthode le dit clairement", () => {
  class MoteurIncomplet extends MoteurCourse {}
  assert.throws(() => new MoteurIncomplet().attente(), /MoteurIncomplet doit implémenter attente\(\)/);
});

test('les adaptateurs temporaires respectent les contrats', () => {
  assert.ok(new FabriqueMoteurJeu() instanceof FabriqueMoteurCourse);
  assert.ok(new BotSimple() instanceof StrategieBot);
  assert.ok(new DepotMemoire() instanceof DepotParties);
});

test('le dépôt en mémoire : les bots ne vont pas au tableau d’honneur, pis les filtres marchent', async () => {
  const depot = new DepotMemoire();
  await depot.enregistrerPartie({
    code: 'ABCDEF',
    date: '2026-11-28T18:00:00Z',
    joueurs: [
      { nom: 'Alec', type: 'invite', bot: false, total: 9, victoires: 2, rang: 1 },
      { nom: 'Bot 1', type: 'invite', bot: true, total: 12, victoires: 1, rang: 1 },
      { nom: 'Zoé', type: 'compte', bot: false, total: 9, victoires: 0, rang: 2 },
    ],
  });
  assert.deepEqual((await depot.meilleursScores('tous')).map(({ pseudo }) => pseudo), ['Alec', 'Zoé']);
  assert.deepEqual((await depot.meilleursScores('comptes')).map(({ pseudo }) => pseudo), ['Zoé']);
});

test('tableau d’honneur : deux scores égaux obtiennent le même rang', () => {
  const classes = classerScores([{ score: 9 }, { score: 9 }, { score: 6 }]);
  assert.deepEqual(classes.map(({ rang }) => rang), [1, 1, 3]);
});
