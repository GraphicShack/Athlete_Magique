// Tests : les contrats et les adaptateurs temporaires.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MoteurCourse, FabriqueMoteurCourse } from '../src/contrats/MoteurCourse.js';
import { StrategieBot } from '../src/contrats/StrategieBot.js';
import { DepotParties } from '../src/contrats/DepotParties.js';
import { FabriqueMoteurJeu } from '../src/adaptateurs/MoteurCourseJeu.js';
import { BotSimple } from '../src/adaptateurs/BotSimple.js';
import { DepotMemoire } from '../src/adaptateurs/DepotMemoire.js';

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
