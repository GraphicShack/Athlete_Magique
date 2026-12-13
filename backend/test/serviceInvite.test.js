// Identifiants, pseudonymes et sessions temporaires des invités.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ServiceInvite,
  ServiceInviteMemoire,
  nettoyerIdSessionInvite,
  nettoyerPseudoInvite,
} from '../src/services/auth/ServiceInvite.js';

const id = 'guest-12345678';

test('le pseudo invité est nettoyé, limité à 20 caractères et facultatif', () => {
  assert.equal(nettoyerPseudoInvite('  Rapide  '), 'Rapide');
  assert.equal(nettoyerPseudoInvite('X'.repeat(30)), 'X'.repeat(20));
  assert.equal(nettoyerPseudoInvite('   '), 'Invité');
  assert.equal(nettoyerPseudoInvite(), 'Invité');
  assert.throws(() => nettoyerPseudoInvite(42), { code: 'DONNEES_INVALIDES' });
});

test('l’identifiant invité doit contenir de 8 à 64 caractères après nettoyage', () => {
  assert.equal(nettoyerIdSessionInvite(' 12345678 '), '12345678');
  assert.equal(nettoyerIdSessionInvite('a'.repeat(64)), 'a'.repeat(64));
  for (const valeur of ['1234567', 'a'.repeat(65), null, 12345678]) {
    assert.equal(nettoyerIdSessionInvite(valeur), null);
  }
});

test('deux invités sans identifiant valide reçoivent des sessions distinctes', async () => {
  const service = new ServiceInviteMemoire();
  const premier = await service.creerOuMajSession();
  const second = await service.creerOuMajSession({ guestSessionId: 'abc' });

  assert.equal(premier.pseudo, 'Invité');
  assert.notEqual(premier.guestSessionId, second.guestSessionId);
  for (const session of [premier, second]) {
    assert.match(session.guestSessionId, /^[a-f0-9-]{36}$/);
    assert.equal(session.type, 'invite');
  }
});

test('le changement de pseudo conserve la session et remplace l’ancien nom', async () => {
  const service = new ServiceInviteMemoire();
  await service.creerOuMajSession({ guestSessionId: id, pseudo: 'Zoé' });
  const modifiee = await service.creerOuMajSession({ guestSessionId: id, pseudo: '  Max  ' });

  assert.equal(modifiee.guestSessionId, id);
  assert.deepEqual(await service.trouverSession(id), {
    type: 'guest', apiType: 'invite', guestSessionId: id, pseudo: 'Max',
  });
});

test('une recherche ne crée pas de session en mémoire', async () => {
  const service = new ServiceInviteMemoire();
  assert.equal(await service.trouverSession(id), null);
  assert.equal(await service.trouverSession(null), null);
});

test('la durée de validité configurée accompagne les données de l’invité', async (t) => {
  const query = t.mock.fn(async () => [{}]);
  const service = new ServiceInvite({ query }, { ttlJours: 7 });
  const session = await service.creerOuMajSession({ guestSessionId: id, pseudo: '  Zoé  ' });

  assert.deepEqual(query.mock.calls[0].arguments[1], [id, 'Zoé', 7]);
  assert.deepEqual(session, { guestSessionId: id, pseudo: 'Zoé', type: 'invite' });
});

test('un identifiant trop court ne provoque aucune recherche', async (t) => {
  const query = t.mock.fn();
  const service = new ServiceInvite({ query });
  assert.equal(await service.trouverSession('abc'), null);
  assert.equal(query.mock.callCount(), 0);
});

test('une session active est convertie en identité invitée', async (t) => {
  const query = t.mock.fn(async () => [[{ id, display_name: 'Zoé' }]]);
  const service = new ServiceInvite({ query });
  const acteur = await service.trouverSession('  ' + id + '  ');

  assert.deepEqual(query.mock.calls[0].arguments[1], [id]);
  assert.deepEqual(acteur, { type: 'guest', apiType: 'invite', guestSessionId: id, pseudo: 'Zoé' });
});

test('le service retourne null quand aucune session active ne correspond', async (t) => {
  // Le filtrage des sessions expirées se fait dans la requête SQL.
  const query = t.mock.fn(async () => [[]]);
  const service = new ServiceInvite({ query });
  assert.equal(await service.trouverSession(id), null);
  assert.equal(query.mock.callCount(), 1);
});
