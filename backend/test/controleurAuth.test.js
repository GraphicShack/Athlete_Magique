// Requêtes et réponses HTTP simulées pour les comptes et les invités.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ControleurAuth } from '../src/controllers/ControleurAuth.js';

function preparer(t, serviceAuth = {}, serviceInvite = {}) {
  const controleur = new ControleurAuth({ serviceAuth, serviceInvite });
  const reponse = { status: t.mock.fn(() => reponse), json: t.mock.fn() };
  const suivant = t.mock.fn();

  function verifierReponse(attendue) {
    assert.equal(suivant.mock.callCount(), 0);
    assert.equal(reponse.json.mock.callCount(), 1);
    assert.deepEqual(reponse.json.mock.calls[0].arguments, [attendue]);
  }

  return { controleur, reponse, suivant, verifierReponse };
}

test('inscription : les champs anglais sont convertis et le compte créé reçoit le statut 201', async (t) => {
  const inscrire = t.mock.fn(async () => ({ id: 17 }));
  const { controleur, reponse, suivant, verifierReponse } = preparer(t, { inscrire });
  const body = { username: 'Clara', email: 'clara@example.com', password: 'exemple123' };
  await controleur.inscrire({ body }, reponse, suivant);

  assert.deepEqual(inscrire.mock.calls[0].arguments, [
    { pseudo: 'Clara', courriel: 'clara@example.com', motDePasse: 'exemple123' },
  ]);
  assert.deepEqual(reponse.status.mock.calls[0].arguments, [201]);
  verifierReponse({ id: 17 });
});

test('connexion : seuls les identifiants sont transmis au service', async (t) => {
  const connecter = t.mock.fn(async () => ({ jeton: 'abc' }));
  const { controleur, reponse, suivant, verifierReponse } = preparer(t, { connecter });
  const body = { courriel: 'clara@example.com', motDePasse: 'exemple123', id: 42 };
  await controleur.connecter({ body }, reponse, suivant);

  assert.deepEqual(connecter.mock.calls[0].arguments, [{ courriel: body.courriel, motDePasse: body.motDePasse }]);
  verifierReponse({ jeton: 'abc' });
});

test('sans corps de requête, le refus du service est transmis sans réponse de succès', async (t) => {
  const erreur = new Error('Identifiants manquants');
  const connecter = t.mock.fn(async () => { throw erreur; });
  const { controleur, reponse, suivant } = preparer(t, { connecter });
  await controleur.connecter({}, reponse, suivant);

  assert.deepEqual(connecter.mock.calls[0].arguments, [{ courriel: undefined, motDePasse: undefined }]);
  assert.equal(suivant.mock.callCount(), 1);
  assert.equal(suivant.mock.calls[0].arguments[0], erreur);
  assert.equal(reponse.json.mock.callCount(), 0);
});

test('profil du compte : l’identifiant vient de la session authentifiée', async (t) => {
  const utilisateur = { id: 17, pseudo: 'Clara' };
  const obtenirProfil = t.mock.fn(async () => utilisateur);
  const { controleur, reponse, suivant, verifierReponse } = preparer(t, { obtenirProfil });
  await controleur.profil({ acteur: { type: 'account', userId: 17 }, body: { userId: 42 } }, reponse, suivant);

  assert.deepEqual(obtenirProfil.mock.calls[0].arguments, [17]);
  verifierReponse({ authentifie: true, type: 'compte', utilisateur });
});

test('profil invité : le pseudo et la session restent distincts d’un compte', async (t) => {
  const { controleur, reponse, suivant, verifierReponse } = preparer(t);
  const acteur = { type: 'guest', pseudo: 'Zoé', guestSessionId: 'guest-123' };
  await controleur.profil({ acteur }, reponse, suivant);
  verifierReponse({
    authentifie: false, type: 'invite', utilisateur: null,
    invite: { type: 'invite', pseudo: 'Zoé', guestSessionId: 'guest-123' },
  });
});

test('profil anonyme : aucune identité retournée', async (t) => {
  const { controleur, reponse, suivant, verifierReponse } = preparer(t);
  await controleur.profil({ acteur: { type: 'anonymous' } }, reponse, suivant);
  verifierReponse({ authentifie: false, type: null, utilisateur: null });
});

test('une erreur d’authentification empêche la consultation du profil', async (t) => {
  const obtenirProfil = t.mock.fn();
  const { controleur, reponse, suivant } = preparer(t, { obtenirProfil });
  const erreurAuth = new Error('Jeton expiré');
  await controleur.profil({ erreurAuth, acteur: { type: 'account', userId: 17 } }, reponse, suivant);

  assert.equal(obtenirProfil.mock.callCount(), 0);
  assert.equal(reponse.json.mock.callCount(), 0);
  assert.equal(suivant.mock.calls[0].arguments[0], erreurAuth);
});

test('déconnexion : le jeton Bearer est prioritaire sur le corps de la requête', async (t) => {
  const deconnecter = t.mock.fn();
  const { controleur, reponse, suivant } = preparer(t, { deconnecter });
  await controleur.deconnecter({
    headers: { authorization: 'Bearer actuel' }, body: { jeton: 'autre' },
  }, reponse, suivant);

  assert.deepEqual(deconnecter.mock.calls[0].arguments, ['actuel']);
  assert.equal(suivant.mock.callCount(), 0);
  assert.equal(reponse.json.mock.calls[0].arguments[0].ok, true);
});

test('session invitée : le service reçoit le pseudo et l’identifiant de l’en-tête', async (t) => {
  const session = { guestSessionId: 'guest-123', pseudo: 'Max' };
  const creerOuMajSession = t.mock.fn(async () => session);
  const { controleur, reponse, suivant, verifierReponse } = preparer(t, {}, { creerOuMajSession });
  await controleur.sessionInvite({
    headers: { 'x-guest-session': 'guest-123' }, body: { pseudo: 'Max' },
  }, reponse, suivant);

  assert.deepEqual(creerOuMajSession.mock.calls[0].arguments, [session]);
  verifierReponse(session);
});
