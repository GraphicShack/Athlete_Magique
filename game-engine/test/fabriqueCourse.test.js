import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FabriqueCourse } from '../src/factories/fabrique-course.js';
import { joueurs } from '../outils-test/preparer.js';

const personnages = ['banana', 'lievre', 'centaure', 'magicien'];
const choixPour = (...ids) => ids.map((idJoueur, i) => ({ idJoueur, idPersonnage: personnages[i] }));

function creer({
  numero = 2, participants = joueurs(4, 1, 3),
  choix = choixPour('j1', 'j2', 'j3'), aleatoire = () => 0.99,
} = {}) {
  return new FabriqueCourse().creer(numero, participants, choix, 'j1', { aleatoire, rochers: [5, 7, 25] });
}

test('la fabrique accepte les trois numéros du championnat', () => {
  for (const numero of [1, 2, 3]) {
    assert.deepEqual(creer({ numero }).course, { numero, nombreCourses: 3 });
  }
});

test('la fabrique refuse une course hors limites ou un numéro non entier', () => {
  for (const numero of [0, 4, 1.5, '1']) {
    assert.throws(() => creer({ numero }), { code: 'COURSE_INVALIDE' });
  }
});

test('la course exige deux à quatre participants', () => {
  for (const participants of [joueurs(0), joueurs(0, 0, 0, 0, 0)]) {
    assert.throws(() => creer({ participants }), { code: 'JOUEURS_INVALIDES' });
  }
});

test('la course refuse une sélection incomplète', () => {
  assert.throws(() => creer({ choix: choixPour('j1', 'j2') }), { code: 'CHOIX_INVALIDES' });
});

for (const idPersonnage of ['inconnu', 'banana']) {
  test(`le troisième joueur ne peut pas recevoir un personnage inconnu ou déjà pris (${idPersonnage})`, () => {
    const choix = choixPour('j1', 'j2', 'j3');
    choix[2].idPersonnage = idPersonnage;
    assert.throws(() => creer({ choix }), { code: 'CHOIX_INVALIDES' });
  });
}

test('à deux joueurs quatre personnages répartis trois contre un sont refusés', () => {
  const participants = joueurs(0, 0);
  const choix = choixPour('j1', 'j2', 'j1', 'j1');
  assert.throws(() => creer({ participants, choix }), { code: 'CHOIX_INVALIDES' });
});

test('à deux joueurs les pions alternent et conservent les personnages choisis par leur propriétaire', () => {
  const participants = joueurs(1, 5);
  const choix = choixPour('j1', 'j2', 'j2', 'j1');

  const partie = creer({ participants, choix });

  assert.deepEqual(partie.joueurs.map((p) => [p.id, p.idJoueur, p.numeroPion, p.idPersonnage]), [
    ['j1:1', 'j1', 1, 'banana'], ['j2:1', 'j2', 1, 'lievre'],
    ['j1:2', 'j1', 2, 'magicien'], ['j2:2', 'j2', 2, 'centaure'],
  ]);
});

for (const nombre of [3, 4]) {
  test(`à ${nombre} joueurs chaque propriétaire reçoit uniquement son personnage`, () => {
    const participants = joueurs(...[4, 2, 1, 3].slice(0, nombre));
    const choix = choixPour(...participants.map((j) => j.id)).reverse();

    const partie = creer({ participants, choix });

    assert.equal(partie.joueurs.length, nombre);
    for (const { idJoueur, idPersonnage } of choix) {
      const pion = partie.joueurs.find((p) => p.id === idJoueur);
      assert.equal(pion.idJoueur, idJoueur);
      assert.equal(pion.idPersonnage, idPersonnage);
    }
  });
}

test('le joueur le moins bien classé commence et les autres suivent par points croissants', () => {
  const partie = creer();
  assert.deepEqual(partie.joueurs.map((p) => p.id), ['j2', 'j3', 'j1']);
  assert.equal(partie.idActif, 'j2');
  assert.equal(partie.idMoi, 'j1');
});

test('le tirage départage les joueurs ayant le même pointage', () => {
  const participants = joueurs(1, 1, 4);
  assert.equal(creer({ participants, aleatoire: () => 0 }).idActif, 'j2');
  assert.equal(creer({ participants, aleatoire: () => 0.99 }).idActif, 'j1');
});

test('la course conserve le bilan du championnat et réinitialise les données des pions', () => {
  const participants = joueurs(4, 1, 3);
  Object.assign(participants[0], { victoires: 1, position: 31, place: 1, etat: 'tombe',
    pointsCourse: 3, etoiles: 1, teleportations: 2 });
  const avant = structuredClone(participants);

  const partie = creer({ participants });

  const premier = partie.joueurs.find((p) => p.id === 'j1');
  assert.equal(premier.points, 4);
  assert.equal(premier.victoires, 1);
  for (const p of partie.joueurs) {
    assert.deepEqual([p.position, p.place, p.etat, p.pointsCourse, p.etoiles, p.teleportations],
      [0, null, null, 0, 0, 0]);
  }
  assert.deepEqual(participants, avant);
});

test('le premier tour commence sans lancer, arrivée ni duel', () => {
  const p = creer();
  assert.deepEqual(p.tour, { numero: 1, etape: 'debut', de: { valeur: null, lancers: 0 },
    cases: null, trebucheApres: false, actions: [], pouvoirActif: false });
  assert.equal(p.finie, false);
  assert.equal(p.duel, null);
  assert.deepEqual(p.duelsEnAttente, []);
  assert.deepEqual(p.arrivees, []);
});

test('le journal commence par un seul événement de début de course', () => {
  const { journal } = creer({ numero: 3 });
  assert.equal(journal.length, 1);
  assert.equal(journal[0].type, 'COURSE_DEBUT');
  assert.equal(journal[0].course, 3);
  assert.equal(journal[0].acteur, null);
});

test('deux courses créées séparément ont des états indépendants', () => {
  const a = creer();
  const b = creer();
  a.tour.de.lancers++;
  a.joueurs[0].position = 7;
  a.arrivees.push('j1');
  a.journal.pop();

  assert.equal(b.tour.de.lancers, 0);
  assert.equal(b.joueurs[0].position, 0);
  assert.deepEqual(b.arrivees, []);
  assert.equal(b.journal.length, 1);
});
