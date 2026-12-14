import { expect, test, vi } from 'vitest';
import { lireSelection } from '@/utils/selection/lireSelection.js';

vi.mock('@/services/personnages.js', () => ({
  obtenirPersonnage: (id) => ({ id, image: id + '.png' }),
}));

function selection() {
  return {
    idMoi: 'a', idChoisit: 'b',
    joueurs: [{ id: 'a', nom: 'Alice' }, { id: 'b', nom: 'Bob' }],
    personnagesTires: ['lievre', 'banana', 'bouche', 'centaure', 'magicien', 'duelliste'],
    choix: [{ idJoueur: 'a', idPersonnage: 'banana' }],
  };
}

test('le joueur attendu est identifié même si ce n’est pas mon tour', () => {
  const vue = lireSelection(selection());
  expect(vue.choisit).toEqual({ id: 'b', nom: 'Bob' });
  expect(vue.monTour).toBe(false);
});

test('je peux choisir quand mon identifiant est celui du joueur attendu', () => {
  const vue = lireSelection({ ...selection(), idChoisit: 'a' });
  expect(vue.monTour).toBe(true);
  expect(vue.choisit.id).toBe('a');
});

test('les personnages gardent l’ordre du tirage et leur image', () => {
  const p = selection();
  const vue = lireSelection(p);
  expect(vue.personnages.map((c) => c.id)).toEqual(p.personnagesTires);
  expect(vue.personnages[1].image).toBe('banana.png');
});

test('un personnage libre se distingue de celui que j’ai déjà choisi', () => {
  const [libre, pris] = lireSelection(selection()).personnages;
  expect(libre).toMatchObject({ prisPar: null, choisiParMoi: false });
  expect(pris).toMatchObject({ prisPar: { id: 'a' }, choisiParMoi: true });
});

test('les deux personnages de mon adversaire sont exclus de mes choix', () => {
  const p = selection();
  p.choix.push(
    { idJoueur: 'b', idPersonnage: 'lievre' },
    { idJoueur: 'b', idPersonnage: 'bouche' },
    { idJoueur: 'a', idPersonnage: 'magicien' },
  );
  p.idChoisit = null;
  const avant = structuredClone(p);

  const vue = lireSelection(p);

  expect(vue.mesPersonnages.map((c) => c.id)).toEqual(['banana', 'magicien']);
  expect(vue.personnages[0]).toMatchObject({ prisPar: { id: 'b' }, choisiParMoi: false });
  expect(p).toEqual(avant);
});

test('avant le premier choix, tous les personnages sont libres', () => {
  const vue = lireSelection({ ...selection(), choix: [], idChoisit: 'a' });
  expect(vue.mesPersonnages).toEqual([]);
  expect(vue.personnages.every((c) => c.prisPar === null)).toBe(true);
});

test('une sélection terminée ne désigne plus personne', () => {
  const vue = lireSelection({ ...selection(), idChoisit: null });
  expect(vue.choisit).toBeNull();
  expect(vue.monTour).toBe(false);
});
