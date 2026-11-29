// Outils pour imiter une interface en JS (classe abstraite).

export function interdireInstance(instance, Interface) {
  if (instance.constructor === Interface) {
    throw new TypeError(`${Interface.name} est une interface : crée une classe qui en hérite.`);
  }
}

export function aImplementer(instance, nomMethode) {
  throw new Error(`${instance.constructor.name} doit implémenter ${nomMethode}().`);
}
