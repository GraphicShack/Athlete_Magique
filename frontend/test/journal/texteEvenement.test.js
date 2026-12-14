import { expect, test, vi } from 'vitest';
import { texteEvenement } from '@/utils/journal/texteEvenement.js';

vi.mock('@/services/regles.js', () => ({ obtenirPiste: () => ({ nombreCases: 30 }) }));
vi.mock('@/utils/journal/nomsJournal.js', () => ({
  nomJoueur: (_, id) => ({ a: 'Zoé', b: 'Max' })[id],
  nomPersonnage: (id) => id === 'lievre' ? 'Lièvre' : id,
}));

function texte(type, details, cause) {
  return texteEvenement({ type, acteur: 'a', cible: 'b', details, cause }, []);
}

test.each([
  ['COURSE_DEBUT', { numero: 2 }, 'La course 2 commence.'],
  ['COURSE_FIN', { numero: 2 }, 'La course 2 est terminée.'],
  ['DE_RELANCE', { relance: 1, maximum: 2, valeur: 5 }, 'Zoé relance le dé (1 sur 2) : 5.'],
  ['DEPLACEMENT', { cases: 1, a: 30 }, 'Zoé avance de 1 case, jusqu’à la case 30.'],
  ['DEPLACEMENT', { cases: 3, a: 31 }, 'Zoé avance de 3 cases, jusqu’à l’arrivée.'],
  ['ECHANGE', undefined, 'Zoé échange sa place avec Max.'],
  ['ELIMINE', undefined, 'Max est éliminé par Zoé.'],
  ['POINTS', { points: 1, raison: 'bonus' }, 'Zoé gagne 1 point (bonus).'],
  ['POINTS', { points: 3, raison: 'course' }, 'Zoé gagne 3 points (course).'],
  ['ARRIVEE', { rang: 1 }, 'Zoé franchit l’arrivée en 1re place.'],
  ['ARRIVEE', { rang: 2 }, 'Zoé franchit l’arrivée en 2e place.'],
  ['INCONNU', undefined, 'Événement : INCONNU.'],
])('le journal décrit %s avec les détails %j', (type, details, attendu) => {
  expect(texte(type, details)).toBe(attendu);
});

test.each([
  ['acteur', 4, 4, 'Zoé'],
  ['cible', 2, 6, 'Max'],
])('le duel attribue les deux cases au gagnant indiqué (%s)', (gagnant, valeurActeur, valeurCible, nom) => {
  const resultat = texte('DUEL', { gagnant, valeurActeur, valeurCible });
  expect(resultat).toBe(`Duel : Zoé ${valeurActeur} contre Max ${valeurCible}. ${nom} avance de 2 cases.`);
});

test.each([
  [{ genre: 'pouvoir', id: 'lievre' }, ' (pouvoir : Lièvre)'],
  [{ genre: 'case', id: 'rocher' }, ' (rocher)'],
  [{ genre: 'case', id: 'etoile' }, ' (case Étoile)'],
  [{ genre: 'case', id: 'autre' }, ''],
])('la cause %j est précisée seulement si elle est reconnue', (cause, suffixe) => {
  expect(texte('TREBUCHE', { case: 8 }, cause)).toBe(`Zoé trébuche sur la case 8${suffixe}.`);
});
