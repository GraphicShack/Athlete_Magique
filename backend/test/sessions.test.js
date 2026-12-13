// Sessions des joueurs et reprise après un changement d’onglet.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Sessions } from '../src/sockets/Sessions.js';

test('un jeton inconnu ouvre une session distincte sans salon', () => {
  const sessions = new Sessions();
  const premiere = sessions.ouvrir({});
  const seconde = sessions.ouvrir({}, 'inconnu');

  assert.ok(premiere.jeton);
  assert.ok(seconde.jeton);
  assert.notEqual(seconde.jeton, 'inconnu');
  assert.notEqual(seconde.jeton, premiere.jeton);
  assert.equal(seconde.estDansUnSalon, false);
  assert.equal(seconde.identite, null);
});

test('le nouvel onglet reprend le membre et devient la seule connexion active', () => {
  const sessions = new Sessions();
  const ancien = {};
  const nouveau = {};
  const identite = { type: 'compte', userId: 17 };
  const session = sessions.ouvrir(ancien, null, identite);
  sessions.lier(session, 'ABCDEF', 'j2');

  const reprise = sessions.ouvrir(nouveau, session.jeton);
  assert.equal(reprise, session);
  assert.equal(reprise.identite, identite);
  assert.equal(sessions.trouver('ABCDEF', 'j2'), reprise);
  assert.equal(sessions.estActive(session, ancien), false);
  assert.equal(sessions.estActive(session, nouveau), true);
});

test('deux salons peuvent chacun avoir un membre j1', () => {
  const sessions = new Sessions();
  const a = sessions.ouvrir({});
  const b = sessions.ouvrir({});
  sessions.lier(a, 'ABCDEF', 'j1');
  sessions.lier(b, 'GHJKLM', 'j1');

  assert.equal(sessions.trouver('ABCDEF', 'j1'), a);
  assert.equal(sessions.trouver('GHJKLM', 'j1'), b);
});

test('changer de salon supprime l’ancienne association', () => {
  const sessions = new Sessions();
  const session = sessions.ouvrir({});
  sessions.lier(session, 'ABCDEF', 'j2');
  sessions.lier(session, 'GHJKLM', 'j3');

  assert.equal(sessions.trouver('ABCDEF', 'j2'), undefined);
  assert.equal(sessions.trouver('GHJKLM', 'j3'), session);
  assert.equal(session.idMembre, 'j3');
});

test('délier un membre libère sa place sans déconnecter son socket', () => {
  const sessions = new Sessions();
  const socket = {};
  const session = sessions.ouvrir(socket);
  sessions.lier(session, 'ABCDEF', 'j1');
  sessions.delier(session);

  assert.equal(sessions.trouver('ABCDEF', 'j1'), undefined);
  assert.equal(session.estDansUnSalon, false);
  assert.equal(session.idMembre, null);
  assert.equal(sessions.estActive(session, socket), true);
});

test('une déconnexion conserve le lien avec le salon pour un éventuel retour', () => {
  const sessions = new Sessions();
  const session = sessions.ouvrir({});
  sessions.lier(session, 'ABCDEF', 'j1');
  sessions.deconnecter(session);

  assert.equal(session.socket, null);
  assert.equal(sessions.trouver('ABCDEF', 'j1'), session);
});
