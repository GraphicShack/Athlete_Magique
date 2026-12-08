export class RegleInvalide extends Error {
  constructor(message, code = 'ACTION_INTERDITE') {
    super(message);
    this.name = 'RegleInvalide';
    this.code = code;
  }
}

export function exiger(condition, message, code = 'ACTION_INTERDITE') {
  if (!condition) throw new RegleInvalide(message, code);
}
