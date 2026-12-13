// Identification et contrôle d’accès sans démarrer Express.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  creerMiddlewareAuth,
  extraireGuestSessionId,
  extraireJetonBearer,
} from '../src/middlewares/authMiddleware.js';

const id = 'guest-12345678';

async function identifier(t, requete, services = {}) {
  const { identifierActeur } = creerMiddlewareAuth(services);
  const suivant = t.mock.fn();
  await identifierActeur(requete, {}, suivant);
  assert.equal(suivant.mock.callCount(), 1);
  assert.deepEqual(suivant.mock.calls[0].arguments, []);
  return requete;
}

test('le jeton Bearer tolère les espaces et la casse du préfixe', () => {
  assert.equal(extraireJetonBearer({ headers: { authorization: '  bEaReR   jeton  ' } }), 'jeton');
  for (const authorization of ['Basic autre', 'Bearer ', null]) {
    assert.equal(extraireJetonBearer({ headers: { authorization } }), null);
  }
});

test('l’identifiant invité est lu dans l’en-tête, puis la requête, puis le corps', () => {
  const body = { guestSessionId: 'invite-corps' };
  const query = { guestSessionId: 'invite-requete' };
  const headers = { 'x-guest-session': id };
  assert.equal(extraireGuestSessionId({ headers, query, body }), id);
  assert.equal(extraireGuestSessionId({ query, body }), query.guestSessionId);
  assert.equal(extraireGuestSessionId({ body }), body.guestSessionId);
});

test('une requête publique sans identifiants continue comme anonyme', async (t) => {
  const requete = await identifier(t, {});
  assert.equal(requete.acteur.type, 'anonymous');
  assert.equal(requete.erreurAuth, null);
});

test('un compte valide est prioritaire sur la session invitée', async (t) => {
  const compte = { type: 'account', userId: 17, pseudo: 'Clara' };
  const verifierJeton = t.mock.fn(async () => compte);
  const trouverSession = t.mock.fn();
  const headers = { authorization: 'Bearer jeton', 'x-guest-session': id };
  const requete = await identifier(t, { headers }, {
    serviceAuth: { verifierJeton }, serviceInvite: { trouverSession },
  });

  assert.deepEqual(verifierJeton.mock.calls[0].arguments, ['jeton']);
  assert.equal(trouverSession.mock.callCount(), 0);
  assert.deepEqual(requete.acteur, { ...compte, jeton: 'jeton' });
  assert.equal(requete.erreurAuth, null);
});

test('un jeton refusé conserve son erreur et ne bascule pas en mode invité', async (t) => {
  const erreur = new Error('Jeton refusé');
  const headers = { authorization: 'Bearer invalide', 'x-guest-session': id };
  const requete = await identifier(t, { headers }, {
    serviceAuth: { verifierJeton: async () => { throw erreur; } },
  });
  assert.equal(requete.erreurAuth, erreur);
  assert.equal(requete.acteur.type, 'anonymous');
});

test('la session invitée reconnue conserve son pseudo', async (t) => {
  const invite = { type: 'guest', guestSessionId: id, pseudo: 'Zoé' };
  const trouverSession = t.mock.fn(async () => invite);
  const requete = await identifier(t, { headers: { 'x-guest-session': id } }, {
    serviceInvite: { trouverSession },
  });
  assert.deepEqual(trouverSession.mock.calls[0].arguments, [id]);
  assert.deepEqual(requete.acteur, invite);
});

test('comportement actuel : un identifiant bien formé sans session active donne un invité générique', async (t) => {
  const requete = await identifier(t, { headers: { 'x-guest-session': id } }, {
    serviceInvite: { trouverSession: async () => null },
  });
  assert.equal(requete.acteur.type, 'guest');
  assert.equal(requete.acteur.guestSessionId, id);
  assert.equal(requete.acteur.pseudo, 'Invité');
});

test('une erreur du service invité est transmise une seule fois', async (t) => {
  const erreur = new Error('Service indisponible');
  const serviceInvite = { trouverSession: async () => { throw erreur; } };
  const { identifierActeur } = creerMiddlewareAuth({ serviceInvite });
  const suivant = t.mock.fn();
  await identifierActeur({ headers: { 'x-guest-session': id } }, {}, suivant);
  assert.equal(suivant.mock.callCount(), 1);
  assert.equal(suivant.mock.calls[0].arguments[0], erreur);
});

for (const [nom, typesAcceptes] of [
  ['exigerCompte', ['account']],
  ['exigerCompteOuInvite', ['account', 'guest']],
]) {
  for (const type of ['account', 'guest', 'anonymous']) {
    const accepte = typesAcceptes.includes(type);
    test(`${nom} : ${type} est ${accepte ? 'accepté' : 'refusé avec le statut 401'}`, (t) => {
      const suivant = t.mock.fn();
      const controle = creerMiddlewareAuth()[nom];
      controle({ acteur: { type } }, {}, suivant);

      assert.equal(suivant.mock.callCount(), 1);
      const args = suivant.mock.calls[0].arguments;
      if (accepte) {
        assert.deepEqual(args, []);
      } else {
        assert.equal(args[0].code, 'NON_AUTHENTIFIE');
        assert.equal(args[0].statutHttp, 401);
      }
    });
  }

  test(`${nom} : une erreur d’authentification existante est prioritaire`, (t) => {
    const erreurAuth = new Error('Session expirée');
    const suivant = t.mock.fn();
    const controle = creerMiddlewareAuth()[nom];
    controle({ acteur: { type: 'account' }, erreurAuth }, {}, suivant);
    assert.equal(suivant.mock.callCount(), 1);
    assert.equal(suivant.mock.calls[0].arguments[0], erreurAuth);
  });
}
