import { expect, test } from 'vitest';
import { boutonsDuel, messageDuel } from '@/utils/duel/textesDuel.js';

const duelliste = { id: 'a', nom: 'Zoé' };
const cible = { id: 'b', nom: 'Max', bot: true };

test('la question nomme la cible, explique les égalités et propose les deux réponses', () => {
  const question = messageDuel('question', { cible });

  expect(question).toContain('Max (bot)');
  expect(question).toContain('Tu gagnes les égalités.');
  expect(boutonsDuel('question')).toEqual([
    { id: 'accepter', libelle: 'Déclarer le duel', principal: true },
    { id: 'fermer', libelle: 'Passer' },
  ]);
});

test('aucun bouton de réponse ne reste visible pendant le lancer', () => {
  expect(messageDuel('des')).toBe('Les dés roulent…');
  expect(boutonsDuel('des')).toEqual([]);
});

test.each([
  ['a', { a: 6, b: 3 }, 'Zoé gagne 6 contre 3 et avance de 2 cases.'],
  ['b', { a: 1, b: 5 }, 'Max (bot) gagne 5 contre 1 et avance de 2 cases.'],
  ['a', { a: 4, b: 4 }, 'Égalité ! Zoé gagne et avance de 2 cases.'],
])('le résultat annonce le gagnant %s avec les dés %j', (gagnant, valeurs, attendu) => {
  const duel = { duelliste, cible, gagnant, valeurs };
  expect(messageDuel('resultat', duel)).toBe(attendu);
});

test('après le résultat, la seule action est de continuer', () => {
  expect(boutonsDuel('resultat')).toEqual([
    { id: 'fermer', libelle: 'Continuer', principal: true },
  ]);
});
