// @vitest-environment jsdom
import { beforeEach, expect, test, vi } from 'vitest';
import { envoyer } from '@/services/serveur/serveurEnLigne.js';

const socket = vi.hoisted(() => ({
  on: vi.fn(), timeout: vi.fn().mockReturnThis(), emitWithAck: vi.fn(),
}));
vi.mock('socket.io-client', () => ({ io: () => socket }));

beforeEach(() => {
  socket.timeout.mockClear();
  socket.emitWithAck.mockReset();
});

test('une commande attend la confirmation du serveur avec un délai de cinq secondes', async () => {
  let confirmer;
  socket.emitWithAck.mockReturnValueOnce(new Promise((resolve) => { confirmer = resolve; }));
  const succes = vi.fn();

  const envoi = envoyer('salon:pret', { pret: true }).then(succes);

  expect(socket.timeout).toHaveBeenCalledExactlyOnceWith(5000);
  expect(socket.emitWithAck).toHaveBeenCalledExactlyOnceWith('salon:pret', { pret: true });
  await Promise.resolve();
  expect(succes).not.toHaveBeenCalled();
  confirmer({});
  await envoi;
  expect(succes).toHaveBeenCalledTimes(1);
});

test('un refus explicite conserve le motif fourni par le serveur', async () => {
  socket.emitWithAck.mockResolvedValueOnce({ erreur: { message: 'Salon complet' } });
  await expect(envoyer('salon:rejoindre', { code: 'ABC234' })).rejects.toThrow('Salon complet');
});

test('un délai dépassé signale que le serveur ne répond pas', async () => {
  socket.emitWithAck.mockRejectedValueOnce(new Error('timeout'));
  await expect(envoyer('salon:quitter', {})).rejects.toThrow('Le serveur ne répond pas.');
});
