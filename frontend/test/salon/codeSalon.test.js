import { test, expect, vi } from 'vitest';
import { genererCode } from '@/utils/salon/genererCode.js';
import { nettoyerCode } from '@/utils/salon/nettoyerCode.js';

test.each([
  ['convertit les lettres en majuscules', 'kz4p7q', 'KZ4P7Q'],
  ['supprime les espaces et la ponctuation', ' k-z 4.p7!q ', 'KZ4P7Q'],
  ['écarte les caractères ambigus', '0o1iAB29', 'AB29'],
  ['conserve les six premiers caractères valides', '0-AB2!3CDEF', 'AB23CD'],
  ['accepte une saisie partielle', 'z9', 'Z9'],
  ['conserve une entrée vide', '', ''],
  ['retire une entrée entièrement invalide', '?! 01IO', ''],
])('le nettoyage %s', (_, saisie, attendu) => {
  expect(nettoyerCode(saisie)).toBe(attendu);
});

test('le générateur produit six caractères et peut tirer les deux extrêmes de l’alphabet', () => {
  vi.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValue(1 - Number.EPSILON);

  expect(genererCode()).toBe('A99999');
});

test('le générateur respecte la longueur demandée et les caractères acceptés par le serveur', () => {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const hasard = vi.spyOn(Math, 'random');
  for (let i = 0; i < alphabet.length; i++) {
    hasard.mockReturnValueOnce((i + 0.5) / alphabet.length);
  }

  const code = genererCode(alphabet.length);

  expect([...code].sort()).toEqual([...alphabet].sort());
});
