// Les événements d’un même salon doivent être enregistrés dans l’ordre.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EnregistreurParties } from '../src/services/salons/EnregistreurParties.js';

const salon = { code: 'ABCDEF' };

function preparer(t) {
  const depot = {
    creerPartieEnCours: t.mock.fn(async () => ({ gameId: 17 })),
    enregistrerCourse: t.mock.fn(),
    marquerRemplaceParBot: t.mock.fn(),
    abandonnerPartie: t.mock.fn(),
    finaliserPartie: t.mock.fn(),
    enregistrerPartie: t.mock.fn(),
  };
  return { depot, enregistreur: new EnregistreurParties(depot) };
}

test('la création transmet les réglages et les membres du salon', async (t) => {
  const { depot, enregistreur } = preparer(t);
  const info = { code: salon.code, placesMax: 2, vitesseBots: 'rapide', membres: [{ id: 'j1' }, { id: 'j2' }] };
  enregistreur.partieDemarree(salon, info);
  await enregistreur.attendreEnregistrements();

  assert.equal(depot.creerPartieEnCours.mock.callCount(), 1);
  assert.deepEqual(depot.creerPartieEnCours.mock.calls[0].arguments, [info]);
});

test('la course transmet le journal, les pions et le classement avec le bon identifiant', async (t) => {
  const { depot, enregistreur } = preparer(t);
  const detail = {
    numero: 2, journal: [{ acteur: 'j1', type: 'AVANCER' }],
    pionsFinaux: [{ id: 'j1-1', idPersonnage: 'banana', pointsCourse: 4 }],
    classementsMembres: [{ idMembre: 'j1', total: 8 }],
  };
  enregistreur.partieDemarree(salon, salon);
  enregistreur.courseTermineeDetail(salon, detail);
  await enregistreur.attendreEnregistrements();

  assert.deepEqual(depot.enregistrerCourse.mock.calls[0].arguments, [{ gameId: 17, ...detail }]);
});

test('un remplacement par un bot désigne le membre parti et sa partie', async (t) => {
  const { depot, enregistreur } = preparer(t);
  enregistreur.partieDemarree(salon, salon);
  enregistreur.membreRemplaceParBot(salon, { id: 'j2' });
  await enregistreur.attendreEnregistrements();

  const [depart] = depot.marquerRemplaceParBot.mock.calls[0].arguments;
  assert.equal(depart.gameId, 17);
  assert.equal(depart.memberKey, 'j2');
  assert.ok(Number.isFinite(Date.parse(depart.dateDepart)));
});

test('un abandon ferme le contexte et empêche une écriture tardive', async (t) => {
  const { depot, enregistreur } = preparer(t);
  enregistreur.partieDemarree(salon, salon);
  enregistreur.partieAbandonnee(salon, { raison: 'forfeit' });
  enregistreur.courseTermineeDetail(salon, { numero: 2 });
  await enregistreur.attendreEnregistrements();

  assert.deepEqual(depot.abandonnerPartie.mock.calls[0].arguments, [{ gameId: 17, raison: 'forfeit' }]);
  assert.equal(depot.enregistrerCourse.mock.callCount(), 0);
  assert.equal(depot.finaliserPartie.mock.callCount(), 0);
});

test('la finalisation associe le résultat à la partie en cours sans la créer une seconde fois', async (t) => {
  const { depot, enregistreur } = preparer(t);
  const partie = { joueurs: [{ nom: 'Zoé', total: 11, rang: 1 }] };
  enregistreur.partieDemarree(salon, salon);
  enregistreur.partieTerminee(salon, partie);
  enregistreur.partieAbandonnee(salon, { raison: 'host_left' });
  await enregistreur.attendreEnregistrements();

  assert.deepEqual(depot.finaliserPartie.mock.calls[0].arguments, [{ gameId: 17, partie }]);
  assert.equal(depot.enregistrerPartie.mock.callCount(), 0);
  assert.equal(depot.abandonnerPartie.mock.callCount(), 0);
});

test('un dépôt qui accepte seulement le résultat final reçoit la partie complète', async (t) => {
  const depot = { enregistrerPartie: t.mock.fn() };
  const enregistreur = new EnregistreurParties(depot);
  const resultat = { code: salon.code, joueurs: [{ nom: 'Max', total: 7 }] };
  enregistreur.partieDemarree(salon, salon);
  enregistreur.partieTerminee(salon, resultat);
  await enregistreur.attendreEnregistrements();

  assert.deepEqual(depot.enregistrerPartie.mock.calls[0].arguments, [resultat]);
});

test('sans partie ouverte, les événements intermédiaires sont ignorés', async (t) => {
  const { depot, enregistreur } = preparer(t);
  enregistreur.courseTermineeDetail(salon, { numero: 1 });
  enregistreur.membreRemplaceParBot(salon, { id: 'j1' });
  enregistreur.partieAbandonnee(salon, { raison: 'cancelled' });
  await enregistreur.attendreEnregistrements();

  assert.equal(depot.enregistrerCourse.mock.callCount(), 0);
  assert.equal(depot.marquerRemplaceParBot.mock.callCount(), 0);
  assert.equal(depot.abandonnerPartie.mock.callCount(), 0);
});

test('la deuxième course et le classement attendent la fin de la première écriture', async (t) => {
  const { depot, enregistreur } = preparer(t);
  const ordre = [];
  depot.enregistrerCourse = async ({ numero }) => {
    ordre.push('début ' + numero);
    await new Promise((resoudre) => setImmediate(resoudre));
    ordre.push('fin ' + numero);
  };
  depot.finaliserPartie = () => ordre.push('classement');

  enregistreur.partieDemarree(salon, salon);
  enregistreur.courseTermineeDetail(salon, { numero: 1 });
  enregistreur.courseTermineeDetail(salon, { numero: 2 });
  enregistreur.partieTerminee(salon, {});
  await enregistreur.attendreEnregistrements();

  assert.deepEqual(ordre, ['début 1', 'fin 1', 'début 2', 'fin 2', 'classement']);
});

test('deux salons ouverts en même temps conservent chacun leur identifiant', async (t) => {
  const { depot, enregistreur } = preparer(t);
  const autre = { code: 'GHJKLM' };
  depot.creerPartieEnCours = async ({ code }) => ({ gameId: code === salon.code ? 17 : 42 });
  enregistreur.partieDemarree(salon, salon);
  enregistreur.partieDemarree(autre, autre);
  enregistreur.courseTermineeDetail(autre, { numero: 2 });
  enregistreur.courseTermineeDetail(salon, { numero: 1 });
  await enregistreur.attendreEnregistrements();

  const courses = depot.enregistrerCourse.mock.calls.map((appel) => appel.arguments[0]);
  assert.deepEqual(courses.sort((a, b) => a.numero - b.numero), [{ gameId: 17, numero: 1 }, { gameId: 42, numero: 2 }]);
});

test('une erreur est journalisée et les écritures suivantes restent possibles', async (t) => {
  const { depot, enregistreur } = preparer(t);
  const journal = t.mock.method(console, 'error', () => {});
  const erreur = new Error('Écriture impossible');
  depot.enregistrerCourse.mock.mockImplementationOnce(async () => { throw erreur; });
  enregistreur.partieDemarree(salon, salon);
  enregistreur.courseTermineeDetail(salon, { numero: 1 });
  enregistreur.courseTermineeDetail(salon, { numero: 2 });
  await enregistreur.attendreEnregistrements();

  assert.equal(journal.mock.callCount(), 1);
  assert.ok(journal.mock.calls[0].arguments.includes(erreur));
  assert.deepEqual(depot.enregistrerCourse.mock.calls[1].arguments, [{ gameId: 17, numero: 2 }]);
});
