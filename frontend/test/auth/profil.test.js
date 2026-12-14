import { beforeEach, expect, test, vi } from 'vitest';
import { chargerProfil, profilChargeRecu, utilisateurRecu } from '@/services/serveur/auth.js';
import { demander, getJwtClient, setJwtClient } from '@/services/serveur/serveur.js';

vi.mock('@/services/serveur/serveur.js', () => ({
  demander: vi.fn(), getJwtClient: vi.fn(), setJwtClient: vi.fn(),
}));

beforeEach(() => {
  vi.resetAllMocks();
  utilisateurRecu.changer({ pseudo: 'Ancien' });
  profilChargeRecu.changer(false);
});

test('sans jeton, le chargement efface le profil précédent sans requête', async () => {
  getJwtClient.mockResolvedValueOnce(null);

  const profil = await chargerProfil();

  expect(profil).toBeNull();
  expect(utilisateurRecu.lire()).toBeNull();
  expect(profilChargeRecu.lire()).toBe(true);
  expect(demander).not.toHaveBeenCalled();
});

test('un jeton valide rétablit le profil reçu sans remplacer le jeton', async () => {
  const utilisateur = { id: 7, pseudo: 'Zoé' };
  getJwtClient.mockResolvedValueOnce('jeton-test');
  demander.mockResolvedValueOnce({ authentifie: true, utilisateur });

  const profil = await chargerProfil();

  expect(demander).toHaveBeenCalledExactlyOnceWith('/api/profil');
  expect(profil).toEqual(utilisateur);
  expect(utilisateurRecu.lire()).toEqual(utilisateur);
  expect(profilChargeRecu.lire()).toBe(true);
  expect(setJwtClient).not.toHaveBeenCalled();
});

test.each([
  { authentifie: false, utilisateur: { pseudo: 'Max' } },
  { authentifie: true, utilisateur: null },
  null,
])('un profil non confirmé supprime la session précédente (%j)', async (reponse) => {
  getJwtClient.mockResolvedValueOnce('jeton-test');
  demander.mockResolvedValueOnce(reponse);

  const profil = await chargerProfil();

  expect(profil).toBeNull();
  expect(setJwtClient).toHaveBeenCalledExactlyOnceWith(null);
  expect(utilisateurRecu.lire()).toBeNull();
  expect(profilChargeRecu.lire()).toBe(true);
});
