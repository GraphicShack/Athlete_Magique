import { expect, test, vi } from 'vitest';
import { nomJoueur, nomPersonnage } from '@/utils/journal/nomsJournal.js';

vi.mock('@/services/personnages.js', () => ({
  obtenirPersonnage: (id) => id === 'lievre' ? { nom: 'Lièvre' } : undefined,
}));

const joueurs = [
  { id: 'a:1', nom: 'Zoé', personnage: { nom: 'Lièvre' } },
  { id: 'a:2', nom: 'Zoé', personnage: { nom: 'Magicien' } },
];

test('le nom du personnage distingue les deux pions du même propriétaire', () => {
  expect(nomJoueur(joueurs, 'a:1')).toBe('Zoé (Lièvre)');
  expect(nomJoueur(joueurs, 'a:2')).toBe('Zoé (Magicien)');
});

test('un pion absent reçoit un nom générique', () => {
  expect(nomJoueur(joueurs, 'b:1')).toBe('Un joueur');
});

test('le journal affiche le nom du personnage connu', () => {
  expect(nomPersonnage('lievre')).toBe('Lièvre');
});

test('le journal conserve l’identifiant d’un personnage inconnu', () => {
  expect(nomPersonnage('inconnu')).toBe('inconnu');
});
