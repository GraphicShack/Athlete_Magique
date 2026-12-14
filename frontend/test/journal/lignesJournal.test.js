import { expect, test, vi } from 'vitest';
import { lignesJournal } from '@/utils/journal/lignesJournal.js';

vi.mock('@/utils/journal/texteEvenement.js', () => ({
  texteEvenement: (evenement, joueurs) => joueurs.find((j) => j.id === evenement.acteur).nom,
}));

test('un journal vide ne produit aucune ligne', () => {
  expect(lignesJournal([], [])).toEqual([]);
});

test('le plus récent apparaît en premier, même à tour égal, sans réordonner les événements reçus', () => {
  const joueurs = [{ id: 'a', nom: 'Zoé' }, { id: 'b', nom: 'Max' }];
  const evenements = [
    { id: 8, tour: 2, acteur: 'a' },
    { id: 9, tour: 3, acteur: 'b' },
    { id: 10, tour: 3, acteur: 'a' },
  ];
  const original = structuredClone(evenements);

  const lignes = lignesJournal(evenements, joueurs);

  expect(lignes).toEqual([
    { id: 10, tour: 3, texte: 'Zoé' },
    { id: 9, tour: 3, texte: 'Max' },
    { id: 8, tour: 2, texte: 'Zoé' },
  ]);
  expect(evenements).toEqual(original);
});
