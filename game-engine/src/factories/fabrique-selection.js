import { Selection } from '../models/selection.js';

/** Centralise la fabrication d'une sélection avec ses dépendances. */
export class FabriqueSelection {
  creer(numero, joueurs, idMoi = null, options = {}) {
    return Selection.creer(numero, joueurs, idMoi, options).toJSON();
  }
}
