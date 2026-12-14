import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ReglesCases } from '../src/engine/regles-cases.js';
import { piste, resolveur } from '../outils-test/piste.js';

function arriver(partie, id = 'a') {
  return new ReglesCases().arriver(partie, id, { deplacement: resolveur() });
}

for (const [numero, premiere, deuxieme] of [[1, 3, 1], [2, 4, 2], [3, 5, 3]]) {
  test(`course ${numero} — la première place ajoute ${premiere} points et une victoire`, () => {
    const p = piste(31, 28, 25);
    p.course.numero = numero;
    const avant = structuredClone(p);

    const suite = arriver(p);

    const [a, b] = suite.joueurs;
    assert.deepEqual([a.place, a.pointsCourse, a.points, a.victoires], [1, premiere, 4 + premiere, 1]);
    assert.deepEqual(b, avant.joueurs[1]);
    assert.deepEqual(suite.arrivees, ['a']);
    assert.equal(suite.finie, false);
    assert.deepEqual(p, avant);
  });

  test(`course ${numero} — la deuxième place ajoute ${deuxieme} points sans victoire et clôt la course`, () => {
    const p = piste(31, 31, 25);
    p.course.numero = numero;
    p.arrivees = ['a'];
    Object.assign(p.joueurs[0], { place: 1, pointsCourse: premiere, points: 4 + premiere, victoires: 1 });

    const suite = arriver(p, 'b');

    const [a, b] = suite.joueurs;
    assert.deepEqual([b.place, b.pointsCourse, b.points, b.victoires], [2, deuxieme, 4 + deuxieme, 0]);
    assert.deepEqual(a, p.joueurs[0]);
    assert.deepEqual(suite.arrivees, ['a', 'b']);
    assert.equal(suite.finie, true);
    assert.equal(suite.journal.at(-1).type, 'COURSE_FIN');
  });
}

test('une même arrivée signalée deux fois ne rapporte aucun point supplémentaire', () => {
  const p = arriver(piste(31, 28, 25));
  const avant = structuredClone(p);
  assert.deepEqual(arriver(p), avant);
});

test('une arrivée après la fin de la course ne modifie ni les points ni le journal', () => {
  const p = piste(31, 31, 31);
  p.finie = true;
  p.arrivees = ['a', 'b'];
  const avant = structuredClone(p);
  assert.deepEqual(arriver(p, 'c'), avant);
});

test('si les autres pions sont éliminés, seule la première place rapporte des points', () => {
  const p = piste(31, 12, 18);
  p.joueurs[1].etat = 'elimine';
  p.joueurs[2].etat = 'elimine';

  const suite = arriver(p);

  assert.equal(suite.finie, true);
  assert.deepEqual(suite.arrivees, ['a']);
  assert.deepEqual(suite.joueurs.map((j) => j.pointsCourse), [4, 0, 0]);
  assert.deepEqual(suite.joueurs.map((j) => j.place), [1, null, null]);
});

test('deux pions du même propriétaire sur le podium cumulent les deux primes et une seule victoire', () => {
  const p = piste(31, 12, 31, 18);
  p.joueurs[2].idJoueur = 'a';
  p.joueurs[3].idJoueur = 'b';
  p.arrivees = ['a'];
  Object.assign(p.joueurs[0], { place: 1, pointsCourse: 4, points: 8, victoires: 1 });
  Object.assign(p.joueurs[2], { points: 8, victoires: 1 });

  const suite = arriver(p, 'c');

  assert.deepEqual(suite.joueurs.map((j) => j.points), [10, 4, 10, 4]);
  assert.deepEqual(suite.joueurs.map((j) => j.pointsCourse), [4, 0, 2, 0]);
  assert.deepEqual(suite.joueurs.map((j) => j.victoires), [1, 0, 1, 0]);
});
