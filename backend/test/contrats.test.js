// Tests : les contrats et les adaptateurs temporaires.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MoteurCourse, FabriqueMoteurCourse } from '../src/contrats/MoteurCourse.js';
import { StrategieBot } from '../src/contrats/StrategieBot.js';
import { DepotParties } from '../src/contrats/DepotParties.js';
import { FabriqueMoteurSimulation } from '../src/adaptateurs/MoteurCourseSimulation.js';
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
  assert.ok(new FabriqueMoteurSimulation() instanceof FabriqueMoteurCourse);
  assert.ok(new BotSimple() instanceof StrategieBot);
  assert.ok(new DepotMemoire() instanceof DepotParties);
});

test('le moteur temporaire : une course neuve attend une action du 1er joueur', () => {
  const pions = ['j1', 'j2', 'j3'].map((id, rang) => ({ id, numero: rang + 1, nom: id, bot: false, points: 0, victoires: 0 }));
  const choix = [
    { idJoueur: 'j1', idPersonnage: 'banana' },
    { idJoueur: 'j2', idPersonnage: 'lievre' },
    { idJoueur: 'j3', idPersonnage: 'magicien' },
  ];
  const moteur = new FabriqueMoteurSimulation().creerCourse({ numero: 1, nombreCourses: 3, pions, choix });
  const attente = moteur.attente();
  assert.equal(attente.genre, 'action');
  assert.equal(attente.idPion, moteur.etat().idActif);
  assert.equal(moteur.etat().idMoi, undefined); // c'est le serveur qui ajoute idMoi
  assert.throws(() => moteur.jouerAction('pas-lui', 'COMMENCER'), { code: 'PAS_MAINTENANT' });
  assert.throws(() => moteur.terminerDuel(), { code: 'PAS_MAINTENANT' });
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

  const classes = classerScores(await depot.meilleursScores('tous'));
  assert.deepEqual(classes.map(({ rang }) => rang), [1, 1]); // égalité : même rang
});
