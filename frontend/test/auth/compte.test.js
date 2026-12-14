import { beforeEach, expect, test, vi } from 'vitest';
import {
  inscrireCompte, connecterCompte, deconnecterCompte, utilisateurRecu, profilChargeRecu,
} from '@/services/serveur/auth.js';
import { demander, setJwtClient, rafraichirAuthentificationSocket } from '@/services/serveur/serveur.js';

vi.mock('@/services/serveur/serveur.js', () => ({
  demander: vi.fn(), setJwtClient: vi.fn(), rafraichirAuthentificationSocket: vi.fn(),
}));

beforeEach(() => {
  vi.resetAllMocks();
  utilisateurRecu.changer(null);
  profilChargeRecu.changer(false);
});

const identifiants = { courriel: 'zoe@example.test', motDePasse: 'exemple-test' };
const inscription = { ...identifiants, pseudo: 'Zoé' };
const utilisateur = { id: 7, pseudo: 'Zoé' };

test.each([
  ['inscription', inscrireCompte, '/api/comptes', inscription],
  ['connexion', connecterCompte, '/api/connexion', identifiants],
])('%s réussie, le compte est publié et la connexion temps réel est actualisée', async (_, action, route, body) => {
  demander.mockResolvedValueOnce({ jeton: 'jeton-test', utilisateur });

  const compte = await action(inscription);

  expect(demander).toHaveBeenCalledExactlyOnceWith(route, { method: 'POST', body });
  expect(setJwtClient).toHaveBeenCalledExactlyOnceWith('jeton-test');
  expect(compte).toEqual(utilisateur);
  expect(utilisateurRecu.lire()).toEqual(utilisateur);
  expect(profilChargeRecu.lire()).toBe(true);
  expect(rafraichirAuthentificationSocket).toHaveBeenCalledTimes(1);
  expect(setJwtClient).toHaveBeenCalledBefore(rafraichirAuthentificationSocket);
});

test.each([
  ['inscription', inscrireCompte],
  ['connexion', connecterCompte],
])('%s refusée, aucune session n’est créée', async (_, action) => {
  const erreur = new Error('Demande refusée');
  demander.mockRejectedValueOnce(erreur);

  await expect(action(inscription)).rejects.toBe(erreur);

  expect(utilisateurRecu.lire()).toBeNull();
  expect(setJwtClient).not.toHaveBeenCalled();
  expect(rafraichirAuthentificationSocket).not.toHaveBeenCalled();
});

test.each(['disponible', 'indisponible'])('déconnexion locale avec serveur %s', async (etat) => {
  utilisateurRecu.changer(utilisateur);
  if (etat === 'indisponible') demander.mockRejectedValueOnce(new Error('Hors ligne'));

  await deconnecterCompte();

  expect(demander).toHaveBeenCalledExactlyOnceWith('/api/deconnexion', { method: 'POST' });
  expect(setJwtClient).toHaveBeenCalledExactlyOnceWith(null);
  expect(utilisateurRecu.lire()).toBeNull();
  expect(profilChargeRecu.lire()).toBe(true);
  expect(rafraichirAuthentificationSocket).toHaveBeenCalledTimes(1);
  expect(setJwtClient).toHaveBeenCalledBefore(rafraichirAuthentificationSocket);
});
