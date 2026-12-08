import { RELANCES_MAX } from '../../rules/constantes.js';
import { Pouvoir } from './pouvoir.js';

export class PouvoirMagicien extends Pouvoir {
  constructor() { super('magicien', 'lancer'); }

  actionsLancer({ de }) {
    return de.lancers > 0 && de.lancers <= RELANCES_MAX
      ? [{ type: 'RELANCER', relance: de.lancers, relancesMax: RELANCES_MAX }, { type: 'GARDER' }]
      : null;
  }

  attendChoixDuDe(_partie, relance) { return relance < RELANCES_MAX; }
}
