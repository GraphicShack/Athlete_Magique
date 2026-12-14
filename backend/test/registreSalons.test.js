// Codes et recherche des salons ouverts.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RegistreSalons } from '../src/services/salons/RegistreSalons.js';
import { genererCode } from '../src/services/salons/codeSalon.js';

test('les codes comportent six caractères sans I, O, 0 ni 1', () => {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (const [i, caractere] of [...alphabet].entries()) {
    assert.equal(genererCode(() => i / alphabet.length), caractere.repeat(6));
  }
});

test('un salon créé est compté et retrouvé par son code', () => {
  const registre = new RegistreSalons({ dependances: { tirer: () => 0 } });
  assert.equal(registre.nombre, 0);
  const salon = registre.creer('Alec');

  assert.equal(registre.nombre, 1);
  assert.equal(registre.trouver(salon.code), salon);
  assert.equal(registre.trouver('ZZZZZZ'), undefined);
});

test('une collision provoque un nouveau tirage sans écraser le premier salon', () => {
  let tirages = 0;
  const tirer = () => {
    tirages += 1;
    assert.ok(tirages <= 18, 'Le troisième code est libre');
    return tirages <= 12 ? 0 : 0.99;
  };
  const registre = new RegistreSalons({ dependances: { tirer } });
  const premier = registre.creer('Alec');
  const second = registre.creer('Zoé');

  assert.equal(registre.nombre, 2);
  assert.equal(premier.code, 'AAAAAA');
  assert.equal(second.code, '999999');
  assert.equal(registre.trouver(premier.code), premier);
  assert.equal(registre.trouver(second.code), second);
});

test('la fermeture libère le code du salon et met le compteur à jour', () => {
  let tirages = 0;
  const tirer = () => {
    assert.ok(++tirages <= 12, 'Le code fermé doit être disponible dès le premier essai');
    return 0;
  };
  const registre = new RegistreSalons({ dependances: { tirer } });
  const salon = registre.creer('Alec');
  registre.salonFerme(salon);

  assert.equal(registre.nombre, 0);
  assert.equal(registre.trouver(salon.code), undefined);
  const suivant = registre.creer('Max');
  assert.equal(suivant.code, salon.code);
  assert.equal(registre.trouver(salon.code), suivant);
});
