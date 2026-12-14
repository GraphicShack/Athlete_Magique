import { expect, test } from 'vitest';
import { pageDuStatut } from '@/utils/salon/pageDuStatut.js';
import { estVictoireForfait, texteGagnants } from '@/utils/salon/victoireForfait.js';

test.each([
  ['selection', '/selection'],
  ['course', '/course'],
  ['fin', '/fin-course'],
])('le statut %s dirige vers %s', (statut, page) => {
  expect(pageDuStatut(statut)).toBe(page);
});

test('un statut inconnu ou absent ne déclenche aucune navigation', () => {
  expect(pageDuStatut('inconnu')).toBeUndefined();
  expect(pageDuStatut(undefined)).toBeUndefined();
});

test('seul un avis de victoire signale un forfait gagné', () => {
  expect(estVictoireForfait({ type: 'victoire' })).toBe(true);
  expect(estVictoireForfait({ type: 'depart' })).toBe(false);
  expect(estVictoireForfait(null)).toBe(false);
});

test('un gagnant unique reçoit un message individuel', () => {
  expect(texteGagnants(['Zoé'])).toContain('Tu gagnes');
});

test('la victoire partagée indique le nombre de gagnants et leurs noms dans l’ordre', () => {
  expect(texteGagnants(['Zoé', 'Max'])).toContain('2 : Zoé et Max');
  expect(texteGagnants(['Zoé', 'Max', 'Léa'])).toContain('3 : Zoé, Max et Léa');
});
