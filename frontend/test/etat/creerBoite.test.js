import { expect, test, vi } from 'vitest';
import { creerBoite } from '@/utils/creerBoite.js';

test('chaque boîte conserve son propre état', () => {
  const salon = creerBoite(null);
  const avis = creerBoite('Bienvenue');
  expect(salon.lire()).toBeNull();

  salon.changer({ code: 'ABC234' });

  expect(salon.lire()).toEqual({ code: 'ABC234' });
  expect(avis.lire()).toBe('Bienvenue');
});

test('les abonnés lisent la nouvelle valeur dès la notification', () => {
  const boite = creerBoite(null);
  const valeurs = [];
  const autre = vi.fn();
  boite.abonner(() => valeurs.push(boite.lire()));
  boite.abonner(autre);
  expect(autre).not.toHaveBeenCalled();

  boite.changer('début');
  boite.changer(null);

  expect(valeurs).toEqual(['début', null]);
  expect(autre).toHaveBeenCalledTimes(2);
});

test('se désabonner deux fois laisse les autres abonnés actifs', () => {
  const boite = creerBoite(0);
  const premier = vi.fn();
  const second = vi.fn();
  const arreter = boite.abonner(premier);
  boite.abonner(second);

  boite.changer(1);
  arreter();
  arreter();
  boite.changer(2);

  expect(premier).toHaveBeenCalledTimes(1);
  expect(second).toHaveBeenCalledTimes(2);
});

test('abonner deux fois la même fonction produit une seule notification par changement', () => {
  const boite = creerBoite(false);
  const recevoir = vi.fn();
  boite.abonner(recevoir);
  boite.abonner(recevoir);
  boite.changer(true);
  expect(recevoir).toHaveBeenCalledTimes(1);
});
