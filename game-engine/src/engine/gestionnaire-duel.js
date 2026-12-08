import { enCourse, noter, parPouvoir, trouver, voisins } from '../models/etat.js';
import { Duel } from '../models/duel.js';
import { lancerUnDe } from '../utils/aleatoire.js';
import { exiger } from '../utils/erreurs.js';

/** Les duels sont proposés après la fin de l'action, jamais pendant un déplacement. */
export class GestionnaireDuel {
  constructor({ pouvoirs, deplacement }) {
    this.pouvoirs = pouvoirs;
    this.deplacement = deplacement;
  }

  ouvrirProchain(partie) {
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
          ...suite, nombreDuels,
          duel: Duel.ouvrir(nombreDuels, idDuelliste, idCible).toJSON(),
        };
      }
    }
    return suite;
  }

  proposerDuels(partie) {
    if (partie.duel || partie.finie) return partie;
    const bouges = new Set(partie.bouges);
    const paires = [];
    for (const pion of partie.joueurs) {
      if (!enCourse(pion)) continue;
      paires.push(...this.pouvoirs.obtenir(pion.idPersonnage).duelsPossibles(partie, pion, bouges));
    }
    const existantes = new Set(partie.duelsEnAttente.map((d) => `${d.idDuelliste}/${d.idCible}`));
    const nouveaux = paires.filter((d) => !existantes.has(`${d.idDuelliste}/${d.idCible}`));
    return this.ouvrirProchain({
      ...partie, bouges: [], duelsEnAttente: [...partie.duelsEnAttente, ...nouveaux],
    });
  }

  repondreAuDuel(partie, accepter, { id = partie.duel?.id, aleatoire = Math.random } = {}) {
    exiger(!!partie.duel && partie.duel.valeurs === null,
      "Il n'y a pas de duel à décider.", 'DUEL_INVALIDE');
    exiger(id === partie.duel.id, 'Ce duel n’est plus actif.', 'DUEL_PERIME');
    exiger(typeof accepter === 'boolean', 'La réponse au duel doit être un booléen.', 'DUEL_INVALIDE');
    const { idDuelliste, idCible } = partie.duel;
    const adversaires = { acteur: idDuelliste, cible: idCible };
    if (!accepter) return this.ouvrirProchain(noter(partie, 'DUEL_PASSE', adversaires));
    const notee = noter(partie, 'DUEL_DECLARE', { ...adversaires, cause: parPouvoir('duelliste') });
    const valeurs = { [idDuelliste]: lancerUnDe(aleatoire), [idCible]: lancerUnDe(aleatoire) };
    const gagnant = valeurs[idDuelliste] >= valeurs[idCible] ? idDuelliste : idCible;
    return { ...notee, duel: new Duel(partie.duel).avec({ valeurs, gagnant }).toJSON() };
  }

  /** Le backend appelle cette méthode après avoir laissé afficher les deux dés. */
  finirDuel(partie) {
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
    return this.deplacement.deplacer(notee, gagnant, 2, { cause: parPouvoir('duelliste'), muet: true });
  }
}
