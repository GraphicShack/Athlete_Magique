// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest';
import { getGuestSessionId, getJwt, setGuestSessionId, setJwt } from '@/services/serveur/serveurEnLigne.js';

vi.mock('socket.io-client', () => ({ io: vi.fn() }));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

test('l’identifiant invité est généré une fois et réutilisé jusqu’à sa suppression', () => {
  const randomUUID = vi.fn().mockReturnValueOnce('premier').mockReturnValueOnce('second');
  vi.stubGlobal('crypto', { randomUUID });

  expect(getGuestSessionId()).toBe('premier');
  expect(getGuestSessionId()).toBe('premier');
  setGuestSessionId(null);
  expect(getGuestSessionId()).toBe('second');
  expect(randomUUID).toHaveBeenCalledTimes(2);
});

test('sans générateur UUID, un identifiant invité stable est tout de même créé', () => {
  vi.stubGlobal('crypto', {});
  const id = getGuestSessionId();
  expect(id).toMatch(/^guest-/);
  expect(getGuestSessionId()).toBe(id);
});

test('la suppression du jeton de compte préserve la session invitée', () => {
  setGuestSessionId('invite-test');
  setJwt('compte-test');
  expect(getJwt()).toBe('compte-test');
  setJwt(null);
  expect(getJwt()).toBeNull();
  expect(getGuestSessionId()).toBe('invite-test');
});

test('le blocage du stockage ne fait pas échouer la lecture, l’écriture ou la suppression', () => {
  const refuser = () => { throw new Error('Stockage inaccessible'); };
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(refuser);
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(refuser);
  vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(refuser);

  expect(getJwt()).toBeNull();
  expect(() => setJwt('compte-test')).not.toThrow();
  expect(() => setJwt(null)).not.toThrow();
  expect(getGuestSessionId()).toBeTruthy();
});
