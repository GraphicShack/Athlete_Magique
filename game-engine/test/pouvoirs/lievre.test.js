import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PouvoirLievre } from '../../src/characters/pouvoirs/pouvoir-lievre.js';

test('le Lièvre peut encore avancer quand il reste seul en course', () => {
  const lievre = { id: 'j1', position: 25 };
  const pouvoir = new PouvoirLievre();

  const saute = pouvoir.sauteTour({ joueurs: [lievre] }, lievre, { autresEnCourse: () => [] });

  assert.equal(saute, false);
});
