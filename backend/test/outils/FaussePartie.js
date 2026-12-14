// Contexte des phases : on garde la prochaine phase sans la démarrer.
import { Selection } from '../../src/services/partie/Selection.js';
import { HorlogeManuelle } from './HorlogeManuelle.js';

export function creerFaussePartie(t, pions = [
  { id: 'j1', idMembre: 'j1', nom: 'Alec', numero: 1 },
  { id: 'j2', idMembre: 'j2', nom: 'Zoé', numero: 2 },
  { id: 'j3', idMembre: 'j3', nom: 'Max', numero: 3 },
]) {
  const horloge = new HorlogeManuelle();
  return {
    horloge,
    pions,
    pion: (id) => pions.find((pion) => pion.id === id),
    pionsDe: (id) => pions.filter((pion) => pion.idMembre === id),
    vuePion: ({ id, idMembre, nom, numero }) => ({ id, idJoueur: idMembre, nom, numero }),
    getIdMoi: t.mock.fn((id) => id),
    verifierTour: t.mock.fn(),
    tirer: () => 0,
    estAuto: () => false,
    pauseBots: () => 2000,
    planifier: (delai, action) => horloge.plusTard(delai, action),
    changerPhase: t.mock.fn(),
    annoncerFin: t.mock.fn(),
    retourSalon: t.mock.fn(),
    observateur: {
      selectionChangee: t.mock.fn(),
      courseChangee: t.mock.fn(),
      courseTermineeDetail: t.mock.fn(),
      courseFinie: t.mock.fn(),
    },
    classement: {
      ordrePoints: t.mock.fn(() => ['j3', 'j2', 'j1']),
      ordreRang: () => ['j1', 'j2', 'j3'],
      rangDe: (id) => ({ j1: 1, j2: 2, j3: 3 })[id],
      pointsDe: (id) => ({ j1: 5, j2: 2, j3: 0 })[id],
      victoiresDe: (id) => id === 'j1' ? 1 : 0,
      etoilesDe: (id) => ({ j1: 2, j2: 1, j3: 0 })[id],
      enregistrerCourse: t.mock.fn(),
    },
  };
}

// Lire le numéro et l’ordre transmis à la sélection sans tirer de personnages.
export function lireTransitionSelection(t, phase) {
  const preparer = t.mock.method(Selection, 'preparer', () => ({
    ordre: [], personnagesTires: [], choix: [], idChoisit: null,
  }));
  phase.entrer();
  return {
    numero: phase.vueSelection('j1').course.numero,
    ordre: preparer.mock.calls[0].arguments[0].ordreMembres,
  };
}
