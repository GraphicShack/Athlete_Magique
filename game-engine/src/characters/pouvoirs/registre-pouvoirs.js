import { PouvoirBanana } from './pouvoir-banana.js';
import { PouvoirLievre } from './pouvoir-lievre.js';
import { PouvoirCentaure } from './pouvoir-centaure.js';
import { PouvoirFlipflop } from './pouvoir-flipflop.js';
import { PouvoirHypnotiste } from './pouvoir-hypnotiste.js';
import { PouvoirPartyanimal } from './pouvoir-partyanimal.js';
import { PouvoirMagicien } from './pouvoir-magicien.js';
import { PouvoirScientifique } from './pouvoir-scientifique.js';
import { PouvoirBouche } from './pouvoir-bouche.js';
import { PouvoirDuelliste } from './pouvoir-duelliste.js';
import { exiger } from '../../utils/erreurs.js';

/** Permet d'ajouter un pouvoir sans modifier l'orchestrateur ni le déplacement. */
export class RegistrePouvoirs {
  constructor(pouvoirs = [
    new PouvoirBanana(), new PouvoirLievre(), new PouvoirCentaure(),
    new PouvoirFlipflop(), new PouvoirHypnotiste(), new PouvoirPartyanimal(),
    new PouvoirMagicien(), new PouvoirScientifique(), new PouvoirBouche(),
    new PouvoirDuelliste(),
  ]) {
    this.pouvoirs = new Map(pouvoirs.map((pouvoir) => [pouvoir.id, pouvoir]));
  }

  obtenir(id) {
    const pouvoir = this.pouvoirs.get(id);
    exiger(!!pouvoir, `Pouvoir inconnu : ${id}`, 'PERSONNAGE_INCONNU');
    return pouvoir;
  }
}
