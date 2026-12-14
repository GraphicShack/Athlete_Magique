import { expect, test } from 'vitest';
import { jetonsDesJoueurs } from '@/utils/piste/jetons.js';

function pions() {
  return [
    { id: 'a', position: 8, couleur: 'bleu', personnage: { initiales: 'BA', image: 'banana.png' } },
    { id: 'b', position: 8, couleur: 'vert', personnage: { initiales: 'LI', image: 'lievre.png' } },
  ];
}

test('deux pions sur la même case restent distincts et seul le pion actif est marqué', () => {
  const joueurs = pions();
  const avant = structuredClone(joueurs);

  const jetons = jetonsDesJoueurs(joueurs, 'b');

  expect(jetons).toHaveLength(2);
  expect(jetons[0]).toMatchObject({
    id: 'a', position: 8, couleur: 'bleu', initiales: 'BA', image: 'banana.png', actif: false,
  });
  expect(jetons[1]).toMatchObject({ id: 'b', position: 8, actif: true });
  expect(joueurs).toEqual(avant);
});

test('un pion éliminé est retiré de la piste', () => {
  const joueurs = pions();
  joueurs[0].etat = 'elimine';
  expect(jetonsDesJoueurs(joueurs, 'b').map((j) => j.id)).toEqual(['b']);
});

test('un pion tombé reste visible et se distingue du pion debout', () => {
  const joueurs = pions();
  joueurs[1].etat = 'tombe';
  expect(jetonsDesJoueurs(joueurs, 'a').map((j) => j.tombe)).toEqual([false, true]);
});

test('seul le pion déplacé reçoit un saut, même pendant le tour d’un autre joueur', () => {
  const jetons = jetonsDesJoueurs(pions(), 'a', { id: 'b', depuis: 7 });
  expect(jetons[0].saut).toBeNull();
  expect(jetons[1].saut).toEqual({ dx: 0, dy: -1 });
});

test('un fondu reste associé au bon pion sans créer de saut', () => {
  const jetons = jetonsDesJoueurs(pions(), 'b', null, { a: 'sortie' });
  expect(jetons.map((j) => j.fondu)).toEqual(['sortie', null]);
  expect(jetons.map((j) => j.saut)).toEqual([null, null]);
});

test('aucun jeton n’est créé sur une piste vide', () => {
  expect(jetonsDesJoueurs([], null)).toEqual([]);
});
