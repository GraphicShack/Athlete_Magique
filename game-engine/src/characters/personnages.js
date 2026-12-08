/** Identifiants identiques au frontend */
export const PERSONNAGES = Object.freeze([
  'banana', 'lievre', 'centaure', 'flipflop', 'hypnotiste',
  'partyanimal', 'magicien', 'scientifique', 'bouche', 'duelliste',
]);

export function personnageValide(id) {
  return PERSONNAGES.includes(id);
}
