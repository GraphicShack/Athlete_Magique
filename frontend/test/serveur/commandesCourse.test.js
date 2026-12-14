import { beforeEach, expect, test, vi } from 'vitest';
import { envoyer } from '@/services/serveur/serveur.js';
import { choisirPersonnage, selectionRecue } from '@/services/serveur/selection.js';
import { faireAction, repondreDuel, partieRecue } from '@/services/serveur/partie.js';
import { courseSuivante, finRecue } from '@/services/serveur/finCourse.js';

const receptions = vi.hoisted(() => new Map());
vi.mock('@/services/serveur/serveur.js', () => ({
  envoyer: vi.fn(),
  ecouter: (nom, recevoir) => receptions.set(nom, recevoir),
}));

beforeEach(() => {
  envoyer.mockReset().mockResolvedValue(undefined);
  selectionRecue.changer(null);
  partieRecue.changer(null);
  finRecue.changer(null);
});

test('chaque événement met à jour la bonne boîte et remplace l’état précédent', () => {
  receptions.get('selection:etat')({ idChoisit: 'a' });
  receptions.get('partie:etat')({ tour: 1 });
  receptions.get('partie:etat')({ tour: 2 });
  receptions.get('course:fin')({ numero: 3 });

  expect(selectionRecue.lire()).toEqual({ idChoisit: 'a' });
  expect(partieRecue.lire()).toEqual({ tour: 2 });
  expect(finRecue.lire()).toEqual({ numero: 3 });
  expect(envoyer).not.toHaveBeenCalled();
});

test('le choix transmet l’identifiant du personnage', async () => {
  await choisirPersonnage('lievre');
  expect(envoyer).toHaveBeenCalledExactlyOnceWith('selection:choisir', { idPersonnage: 'lievre' });
});

test.each([['LANCER', undefined], ['ECHANGER', 'b:2']])('action %s avec sa cible éventuelle', async (type, cible) => {
  await faireAction(type, cible);
  expect(envoyer).toHaveBeenCalledExactlyOnceWith('tour:action', { type, cible });
});

test.each([true, false])('la réponse au duel conserve la décision %s', async (accepter) => {
  await repondreDuel('d1', accepter);
  expect(envoyer).toHaveBeenCalledExactlyOnceWith('duel:repondre', { id: 'd1', accepter });
});

test('la demande de course suivante ne requiert aucun paramètre', async () => {
  await courseSuivante();
  expect(envoyer).toHaveBeenCalledExactlyOnceWith('course:suivante', {});
});

test('un refus du serveur parvient au joueur qui tente une action', async () => {
  const erreur = new Error('Action indisponible');
  envoyer.mockRejectedValueOnce(erreur);
  await expect(faireAction('LANCER')).rejects.toBe(erreur);
});
