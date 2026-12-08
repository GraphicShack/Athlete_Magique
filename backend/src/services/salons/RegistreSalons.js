// Les salons ouverts, trouvés par leur code.

import { Salon } from './Salon.js';
import { ObservateurSalon } from './ObservateurSalon.js';
import { genererCode } from './codeSalon.js';

export class RegistreSalons extends ObservateurSalon {
  #salons = new Map(); // code → Salon
  #deps;
  #observateurs;

  constructor({ dependances, observateurs = [] }) {
    super();
    this.#deps = dependances;
    this.#observateurs = observateurs;
  }

  creer(pseudoHote, identiteHote = {}) {
    const salon = new Salon({ code: this.#nouveauCode(), pseudoHote, identiteHote, ...this.#deps });
    [this, ...this.#observateurs].forEach((observateur) => salon.abonner(observateur));
    this.#salons.set(salon.code, salon);
    return salon;
  }

  trouver(code) {
    return this.#salons.get(code);
  }

  get nombre() {
    return this.#salons.size;
  }

  salonFerme(salon) {
    this.#salons.delete(salon.code);
  }

  #nouveauCode() {
    let code;
    do {
      code = genererCode(this.#deps.tirer);
    } while (this.#salons.has(code));
    return code;
  }
}
