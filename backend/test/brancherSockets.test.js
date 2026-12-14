// Messages traités en mémoire, sans serveur ni connexion réseau.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { brancherSockets } from '../src/sockets/brancherSockets.js';
import { ErreurJeu } from '../src/services/erreurs/ErreurJeu.js';
import { FauxSocket } from './outils/FauxSocket.js';

function preparer(t, services = {}) {
  const io = new FauxSocket();
  io.use = (traiter) => io.on('identification', traiter);
  const session = { jeton: 'nouveau', estDansUnSalon: false };
  const sessions = {
    ouvrir: t.mock.fn(() => session), estActive: () => true, deconnecter: t.mock.fn(),
  };
  const salon = { reconnecter: t.mock.fn(), deconnecter: t.mock.fn() };
  const partie = {};
  brancherSockets(io, { sessions, controleurs: { salon, partie }, ...services });
  const socket = new FauxSocket({ jeton: 'ancien' });
  return { io, session, sessions, salon, partie, socket };
}

async function identifier(t, auth, services) {
  const { io } = preparer(t, services);
  const socket = new FauxSocket(auth);
  const suite = t.mock.fn();
  await io.recevoir('identification', socket, suite);
  assert.equal(suite.mock.callCount(), 1);
  return socket.data.identite;
}

test('un compte reconnu est prioritaire sur le pseudo invité', async (t) => {
  const verifierJeton = t.mock.fn(async () => ({ userId: 17, pseudo: 'Clara' }));
  const identite = await identifier(t, { jwt: ' jeton ', guestSessionId: 'guest-123' }, {
    serviceAuth: { verifierJeton },
  });
  assert.deepEqual(verifierJeton.mock.calls[0].arguments, ['jeton']);
  assert.deepEqual(identite, { type: 'compte', userId: 17, guestSessionId: 'guest-123', pseudo: 'Clara' });
});

test('après un jeton expiré, le socket peut reprendre une session invitée', async (t) => {
  const trouverSession = t.mock.fn(async () => ({ pseudo: 'Max' }));
  const identite = await identifier(t, { jwt: 'expiré', guestSessionId: 'guest-123' }, {
    serviceAuth: { verifierJeton: async () => { throw new Error('Expiré'); } },
    serviceInvite: { trouverSession },
  });
  assert.deepEqual(trouverSession.mock.calls[0].arguments, ['guest-123']);
  assert.deepEqual(identite, { type: 'invite', userId: null, guestSessionId: 'guest-123', pseudo: 'Max' });
});

test('un jeton refusé sans identifiant invité laisse la connexion anonyme', async (t) => {
  const identite = await identifier(t, { jwt: 'refusé' }, {
    serviceAuth: { verifierJeton: async () => { throw new Error('Refusé'); } },
  });
  assert.equal(identite, null);
});

test('la connexion reprend la session et indique au joueur qu’il n’a plus de salon', (t) => {
  const { io, socket, session, sessions, salon } = preparer(t);
  socket.data.identite = { type: 'compte', userId: 17 };
  io.recevoir('connection', socket);

  assert.deepEqual(sessions.ouvrir.mock.calls[0].arguments, [socket, 'ancien', socket.data.identite]);
  assert.deepEqual(salon.reconnecter.mock.calls[0].arguments, [session]);
  assert.deepEqual(socket.messages, [['session:jeton', 'nouveau'], ['salon:etat', null]]);
});

test('une authentification après connexion met à jour la session existante', async (t) => {
  const { io, socket, session } = preparer(t, {
    serviceAuth: { verifierJeton: async () => ({ userId: 12, pseudo: 'Zoé' }) },
  });
  io.recevoir('connection', socket);
  const repondre = t.mock.fn();
  await socket.recevoir('session:authentifier', { jwt: 'valide' }, repondre);

  assert.equal(session.identite.userId, 12);
  assert.equal(session.identite.type, 'compte');
  assert.equal(repondre.mock.callCount(), 1);
  assert.deepEqual(repondre.mock.calls[0].arguments, []);
});

test('une demande de jeu est transmise au contrôleur puis confirmée au joueur', async (t) => {
  const { io, socket, partie, session } = preparer(t);
  const appels = [];
  partie.jouerAction = async (origine, action) => { appels.push([origine, action]); };
  io.recevoir('connection', socket);
  const demande = { type: 'ECHANGER', cible: 'j3' };
  await socket.recevoir('tour:action', demande, (...args) => appels.push(args));
  assert.deepEqual(appels, [[session, demande], []]);
});

test('un refus du salon conserve le code et le message métier', async (t) => {
  const { io, socket, salon } = preparer(t);
  salon.rejoindre = async () => { throw new ErreurJeu('SALON_PLEIN', 'Salon complet'); };
  io.recevoir('connection', socket);
  const repondre = t.mock.fn();
  await socket.recevoir('salon:rejoindre', { code: 'ABCDEF' }, repondre);

  assert.equal(repondre.mock.callCount(), 1);
  assert.deepEqual(repondre.mock.calls[0].arguments, [{ erreur: { code: 'SALON_PLEIN', message: 'Salon complet' } }]);
});

test('une erreur imprévue reste dans le journal du serveur', async (t) => {
  const { io, socket, salon } = preparer(t);
  const journal = t.mock.method(console, 'error', () => {});
  const erreur = new Error('Détail interne');
  salon.lancer = () => { throw erreur; };
  io.recevoir('connection', socket);
  const repondre = t.mock.fn();
  await socket.recevoir('salon:lancer', {}, repondre);

  assert.ok(journal.mock.calls[0].arguments.includes(erreur));
  const [reponse] = repondre.mock.calls[0].arguments;
  assert.equal(reponse.erreur.code, 'ERREUR_INTERNE');
  assert.doesNotMatch(reponse.erreur.message, /Détail interne/);
});

for (const actif of [true, false]) {
  test(actif ? 'la déconnexion active avertit le salon' : 'fermer un ancien onglet laisse le nouveau connecté', (t) => {
    const { io, socket, sessions, salon, session } = preparer(t);
    sessions.estActive = (courante, connexion) => courante === session && connexion === socket && actif;
    io.recevoir('connection', socket);
    socket.recevoir('disconnect');

    for (const methode of [sessions.deconnecter, salon.deconnecter]) {
      assert.deepEqual(methode.mock.calls.map((appel) => appel.arguments), actif ? [[session]] : []);
    }
  });
}
