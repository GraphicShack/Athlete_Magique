// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { io } from 'socket.io-client';

vi.mock('socket.io-client', () => ({ io: vi.fn() }));

let serveur, socket;
beforeEach(async () => {
  vi.resetModules();
  socket = {
    connected: true, on: vi.fn(), off: vi.fn(),
    timeout: vi.fn().mockReturnThis(), emitWithAck: vi.fn().mockResolvedValue({}),
  };
  io.mockReset().mockReturnValue(socket);
  serveur = await import('@/services/serveur/serveurEnLigne.js');
});

afterEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

test('une seule connexion est ouverte à la demande et le désabonnement cible le bon rappel', () => {
  const recevoir = vi.fn();
  expect(io).not.toHaveBeenCalled();
  const arreter = serveur.ecouter('salon:etat', recevoir);
  serveur.ecouter('partie:etat', vi.fn());
  expect(io).toHaveBeenCalledTimes(1);
  expect(socket.on).toHaveBeenCalledWith('salon:etat', recevoir);
  arreter();
  expect(socket.off).toHaveBeenCalledExactlyOnceWith('salon:etat', recevoir);
});

test('une reconnexion relit les identifiants et le dernier jeton du salon', () => {
  serveur.ecouter('salon:etat', vi.fn());
  const { auth } = io.mock.calls[0][1];
  const donner = vi.fn();
  auth(donner);
  const invite = serveur.getGuestSessionId();
  expect(invite).toBeTruthy();
  expect(donner).toHaveBeenCalledWith({ jeton: null, jwt: null, guestSessionId: invite });

  const [, recevoir] = socket.on.mock.calls.find(([nom]) => nom === 'session:jeton');
  recevoir('salon-test');
  serveur.setJwt('compte-test');
  serveur.setGuestSessionId('nouveau');
  auth(donner);
  expect(donner).toHaveBeenLastCalledWith({ jeton: 'salon-test', jwt: 'compte-test', guestSessionId: 'nouveau' });

  recevoir(null);
  serveur.setJwt(null);
  auth(donner);
  expect(donner).toHaveBeenLastCalledWith({ jeton: null, jwt: null, guestSessionId: 'nouveau' });
});

test.each([true, false])('actualisation de session selon la connexion (%s)', async (connected) => {
  socket.connected = connected;
  serveur.setJwt('compte-test');
  serveur.setGuestSessionId('invite-test');
  await serveur.rafraichirAuthentificationSocket();
  if (!connected) expect(socket.emitWithAck).not.toHaveBeenCalled();
  else expect(socket.emitWithAck).toHaveBeenCalledExactlyOnceWith('session:authentifier', {
    jwt: 'compte-test', guestSessionId: 'invite-test',
  });
});
