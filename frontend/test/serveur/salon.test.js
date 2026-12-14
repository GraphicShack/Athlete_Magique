import { beforeEach, expect, test, vi } from 'vitest';
import { envoyer } from '@/services/serveur/serveur.js';

const receptions = vi.hoisted(() => new Map());
vi.mock('@/services/serveur/serveur.js', () => ({
  envoyer: vi.fn(),
  ecouter: (nom, recevoir) => receptions.set(nom, recevoir),
}));

let salon;
beforeEach(async () => {
  vi.resetModules();
  receptions.clear();
  envoyer.mockReset().mockResolvedValue(undefined);
  salon = await import('@/services/serveur/salon.js');
});

test('les avis et les mises à jour du salon restent indépendants', () => {
  receptions.get('salon:etat')({ code: 'ABC234' });
  receptions.get('salon:avis')('Zoé arrive');
  expect(salon.salonRecu.lire()).toEqual({ code: 'ABC234' });
  expect(salon.avisRecu.lire()).toBe('Zoé arrive');
});

test('le pseudo nettoyé est réutilisé pour rejoindre un autre salon', async () => {
  await salon.creerSalon('  Zoé  ');
  await salon.rejoindreSalon('ABC234');
  expect(envoyer.mock.calls).toEqual([
    ['salon:creer', { pseudo: 'Zoé' }],
    ['salon:rejoindre', { code: 'ABC234', pseudo: 'Zoé' }],
  ]);
});

test('la création en invité remplace un pseudo vide', async () => {
  await salon.creerSalon('   ', { enInvite: true });
  expect(envoyer).toHaveBeenCalledExactlyOnceWith('salon:creer', { pseudo: 'Invité', enInvite: true });
});

test.each([
  ['changerPlaces', [4], 'salon:places', { placesMax: 4 }],
  ['changerVitesse', ['rapide'], 'salon:vitesse', { vitesse: 'rapide' }],
  ['ajouterBot', [], 'salon:ajouterBot', {}],
  ['retirerJoueur', ['b'], 'salon:retirer', { idJoueur: 'b' }],
  ['lancerPartie', [], 'salon:lancer', {}],
  ['changerPret', [false], 'salon:pret', { pret: false }],
  ['quitterSalon', [], 'salon:quitter', {}],
  ['annulerPartie', [], 'partie:annuler', {}],
])('%s transmet la commande attendue', async (commande, args, message, donnees) => {
  await salon[commande](...args);
  expect(envoyer).toHaveBeenCalledExactlyOnceWith(message, donnees);
});

test('seule la sortie rapide absorbe un échec de départ', async () => {
  const erreur = new Error('Hors ligne');
  envoyer.mockRejectedValue(erreur);
  await expect(salon.quitterSalon()).rejects.toBe(erreur);
  await expect(salon.quitterVite()).resolves.toBeUndefined();
  expect(envoyer.mock.calls).toEqual([['salon:quitter', {}], ['salon:quitter', {}]]);
});
