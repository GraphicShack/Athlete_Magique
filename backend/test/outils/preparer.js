// Un salon isolé avec une horloge manuelle et un espion.
import { Salon } from '../../src/services/salons/Salon.js';
import { Partie } from '../../src/services/partie/Partie.js';
import { HorlogeManuelle } from './HorlogeManuelle.js';

export const GRACE = 3000;

class Espion {
  evenements = [];

  salonChange(salon) {
    this.evenements.push({ type: 'salon', statut: salon.statut });
  }

  avis(salon, avis) {
    this.evenements.push({ type: 'avis', avis });
  }

  membreRetire(salon, idMembre, avis) {
    this.evenements.push({ type: 'retire', idMembre, avis });
  }

  salonFerme(salon, avis) {
    this.evenements.push({ type: 'ferme', avis });
  }

  de(type) {
    return this.evenements.filter((evenement) => evenement.type === type);
  }
}

export function preparerSalon({ pseudoHote = 'Alec' } = {}) {
  const horloge = new HorlogeManuelle();
  const espion = new Espion();
  const salon = new Salon({ code: 'ABCDEF', pseudoHote, horloge, delaiGrace: GRACE });
  salon.abonner(espion);
  return { salon, horloge, espion };
}

// Le salon construit lui-même la partie. On simule son démarrage pour ne jouer aucun tour.
export function simulerPartie(t, statut) {
  t.mock.method(Partie.prototype, 'demarrer', function () {
    Object.defineProperty(this, 'statut', { value: statut });
    this.controleChange = t.mock.fn();
    this.arreter = t.mock.fn();
    this.observateur.statutChange();
  });
}
