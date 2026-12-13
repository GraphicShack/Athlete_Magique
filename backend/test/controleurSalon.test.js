// Entrée, changement de salon et reconnexion avec des services simulés.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ControleurSalon } from '../src/controllers/ControleurSalon.js';
import { ErreurJeu } from '../src/services/erreurs/ErreurJeu.js';

function preparer(t) {
  const salon = {
    code: 'ABCDEF', idHote: 'j1',
    ajouterHumain: t.mock.fn(() => ({ id: 'j2' })),
    membre: (id) => id === 'j2' ? { id } : undefined,
    reconnecter: t.mock.fn(),
  };
  const ancien = { code: 'GHJKLM', quitter: t.mock.fn() };
  const registre = {
    creer: t.mock.fn(() => salon),
    trouver: (code) => [salon, ancien].find((s) => s.code === code),
  };
  const sessions = { lier: t.mock.fn(), delier: t.mock.fn() };
  const diffuseur = { envoyerTout: t.mock.fn() };
  const serviceInvite = {
    creerOuMajSession: t.mock.fn(async ({ pseudo }) => ({ pseudo, guestSessionId: 'invite-123' })),
  };
  const controleur = new ControleurSalon({ registre, sessions, diffuseur, serviceInvite });
  return { controleur, salon, ancien, registre, sessions, diffuseur, serviceInvite };
}

function compte() {
  return { identite: { type: 'compte', userId: 17, pseudo: 'Clara' } };
}

test('création avec un compte : le pseudo du compte est prioritaire', async (t) => {
  const { controleur, registre, sessions, serviceInvite } = preparer(t);
  const session = compte();
  await controleur.creer(session, { pseudo: 'Autre' });

  assert.deepEqual(registre.creer.mock.calls[0].arguments, [
    'Clara', { type: 'compte', userId: 17, guestSessionId: null },
  ]);
  assert.equal(serviceInvite.creerOuMajSession.mock.callCount(), 0);
  assert.deepEqual(sessions.lier.mock.calls[0].arguments, [session, 'ABCDEF', 'j1']);
});

test('création en invité : le pseudo nettoyé et la session sont conservés', async (t) => {
  const { controleur, registre } = preparer(t);
  const session = {};
  await controleur.creer(session, { pseudo: '  Zoé  ' });

  assert.deepEqual(registre.creer.mock.calls[0].arguments, [
    'Zoé', { type: 'invite', userId: null, guestSessionId: 'invite-123' },
  ]);
  assert.equal(session.identite.pseudo, 'Zoé');
  assert.equal(session.identite.guestSessionId, 'invite-123');
});

test('un joueur connecté peut jouer en invité sans perdre son compte', async (t) => {
  const { controleur, salon } = preparer(t);
  const session = compte();
  await controleur.rejoindre(session, { code: salon.code, enInvite: true, pseudo: 'Max' });

  assert.deepEqual(salon.ajouterHumain.mock.calls[0].arguments, [
    'Max', { type: 'invite', userId: null, guestSessionId: 'invite-123' },
  ]);
  assert.equal(session.identite.type, 'compte');
  assert.equal(session.identite.userId, 17);
  assert.equal(session.identite.pseudo, 'Clara');
});

test('changer de salon nettoie le code et associe la session au nouveau membre', async (t) => {
  const { controleur, ancien, salon, sessions, diffuseur } = preparer(t);
  const session = { ...compte(), estDansUnSalon: true, code: ancien.code, idMembre: 'j3' };
  await controleur.rejoindre(session, { code: ' abcdef ' });

  assert.deepEqual(ancien.quitter.mock.calls[0].arguments, ['j3']);
  assert.deepEqual(sessions.delier.mock.calls[0].arguments, [session]);
  assert.deepEqual(sessions.lier.mock.calls[0].arguments, [session, 'ABCDEF', 'j2']);
  assert.deepEqual(diffuseur.envoyerTout.mock.calls[0].arguments, [salon, 'j2']);
});

for (const code of ['SALON_INTROUVABLE', 'SALON_PLEIN', 'PARTIE_COMMENCEE']) {
  test(`rejoindre : ${code} laisse le membre dans son ancien salon`, async (t) => {
    const { controleur, ancien, salon, sessions } = preparer(t);
    const session = { ...compte(), estDansUnSalon: true, code: ancien.code, idMembre: 'j3' };
    const cible = code === 'SALON_INTROUVABLE' ? 'ZZZZZZ' : salon.code;
    salon.ajouterHumain = () => { throw new ErreurJeu(code, 'Entrée refusée'); };

    await assert.rejects(controleur.rejoindre(session, { code: cible }), { code });
    assert.equal(ancien.quitter.mock.callCount(), 0);
    assert.equal(sessions.delier.mock.callCount(), 0);
    assert.equal(sessions.lier.mock.callCount(), 0);
  });
}

test('rejoindre deux fois le même salon renvoie la vue sans ajouter de membre', async (t) => {
  const { controleur, salon, diffuseur, sessions } = preparer(t);
  const session = { estDansUnSalon: true, code: salon.code, idMembre: 'j2' };
  await controleur.rejoindre(session, { code: salon.code });

  assert.equal(salon.ajouterHumain.mock.callCount(), 0);
  assert.equal(sessions.lier.mock.callCount(), 0);
  assert.deepEqual(diffuseur.envoyerTout.mock.calls[0].arguments, [salon, 'j2']);
});

test('un membre qui revient reçoit son état complet', (t) => {
  const { controleur, salon, diffuseur } = preparer(t);
  controleur.reconnecter({ estDansUnSalon: true, code: salon.code, idMembre: 'j2' });

  assert.deepEqual(salon.reconnecter.mock.calls[0].arguments, ['j2']);
  assert.deepEqual(diffuseur.envoyerTout.mock.calls[0].arguments, [salon, 'j2']);
});

for (const code of ['ABCDEF', 'ZZZZZZ']) {
  test(`reconnexion après ${code === 'ABCDEF' ? 'un retrait' : 'une fermeture'} : la session est déliée`, (t) => {
    const { controleur, sessions, diffuseur } = preparer(t);
    const session = { estDansUnSalon: true, code, idMembre: 'j4' };
    controleur.reconnecter(session);

    assert.deepEqual(sessions.delier.mock.calls[0].arguments, [session]);
    assert.equal(diffuseur.envoyerTout.mock.callCount(), 0);
  });
}
