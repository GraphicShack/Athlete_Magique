import { enCourse, noter, parPouvoir, trouver, voisins } from '../models/etat.js';
import { lancerUnDe } from '../utils/aleatoire.js';
import { exiger } from '../utils/erreurs.js';
import { deplacer } from './deplacement.js';

function ouvrirProchain(partie) {
  if (partie.finie) return { ...partie, duel: null, duelsEnAttente: [] };
  let suite = { ...partie, duel: null };
  while (suite.duelsEnAttente.length) {
    const [prochain, ...reste] = suite.duelsEnAttente;
    suite = { ...suite, duelsEnAttente: reste };
    const { idDuelliste, idCible } = prochain;
    if (enCourse(trouver(suite, idDuelliste)) &&
      voisins(suite, idDuelliste).some((p) => p.id === idCible)) {
      const nombreDuels = suite.nombreDuels + 1;
      return {
        ...suite,
        nombreDuels,
        duel: { id: `d${nombreDuels}`, idDuelliste, idCible, valeurs: null, gagnant: null },
      };
    }
  }
  return suite;
}

/** Un duel ne démarre jamais avant la fin complète d'une action. */
export function proposerDuels(partie) {
  if (partie.duel || partie.finie) return partie;
  const bouges = new Set(partie.bouges);
  const paires = [];
  for (const duelliste of partie.joueurs) {
    if (duelliste.idPersonnage !== 'duelliste' || !enCourse(duelliste)) continue;
    for (const autre of voisins(partie, duelliste.id)) {
      if (bouges.has(duelliste.id) || bouges.has(autre.id)) {
        paires.push({ idDuelliste: duelliste.id, idCible: autre.id });
      }
    }
  }
  const existantes = new Set(partie.duelsEnAttente.map((d) => `${d.idDuelliste}/${d.idCible}`));
  const nouveaux = paires.filter((d) => !existantes.has(`${d.idDuelliste}/${d.idCible}`));
  return ouvrirProchain({
    ...partie,
    bouges: [],
    duelsEnAttente: [...partie.duelsEnAttente, ...nouveaux],
  });
}

export function repondreAuDuel(partie, accepter, {
  id = partie.duel?.id, aleatoire = Math.random,
} = {}) {
  exiger(!!partie.duel && partie.duel.valeurs === null,
    "Il n'y a pas de duel à décider.", 'DUEL_INVALIDE');
  exiger(id === partie.duel.id, 'Ce duel n’est plus actif.', 'DUEL_PERIME');
  exiger(typeof accepter === 'boolean', 'La réponse au duel doit être un booléen.', 'DUEL_INVALIDE');
  const { idDuelliste, idCible } = partie.duel;
  const adversaires = { acteur: idDuelliste, cible: idCible };
  if (!accepter) return ouvrirProchain(noter(partie, 'DUEL_PASSE', adversaires));
  const notee = noter(partie, 'DUEL_DECLARE', { ...adversaires, cause: parPouvoir('duelliste') });
  const valeurs = { [idDuelliste]: lancerUnDe(aleatoire), [idCible]: lancerUnDe(aleatoire) };
  const gagnant = valeurs[idDuelliste] >= valeurs[idCible] ? idDuelliste : idCible;
  return { ...notee, duel: { ...partie.duel, valeurs, gagnant } };
}

/** Le backend appelle cette fonction après avoir laissé afficher les deux dés. */
export function finirDuel(partie) {
  exiger(!!partie.duel && !!partie.duel.valeurs && !!partie.duel.gagnant,
    'Aucun duel résolu à terminer.', 'DUEL_INVALIDE');
  const { idDuelliste, idCible, valeurs, gagnant } = partie.duel;
  const notee = noter({ ...partie, duel: null }, 'DUEL', {
    acteur: idDuelliste, cible: idCible, cause: parPouvoir('duelliste'),
    details: {
      valeurActeur: valeurs[idDuelliste], valeurCible: valeurs[idCible],
      gagnant: gagnant === idDuelliste ? 'acteur' : 'cible',
    },
  });
  return deplacer(notee, gagnant, 2, { cause: parPouvoir('duelliste'), muet: true });
}
