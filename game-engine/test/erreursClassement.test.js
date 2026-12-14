import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CalculateurClassement } from '../src/engine/calculateur-classement.js';
import { RegleInvalide } from '../src/utils/erreurs.js';

const calcul = new CalculateurClassement();

for (const [numero, finie] of [[2, true], [3, false]]) {
  test(`classement indisponible pour la course ${numero} — erreur métier identifiable`, () => {
    const partie = { course: { numero }, finie, joueurs: [] };
    assert.throws(() => calcul.classementFinal(partie),
      (e) => e instanceof RegleInvalide && e.code === 'CLASSEMENT_INDISPONIBLE');
  });
}

for (const [numero, finie] of [[2, false], [3, true]]) {
  test(`course suivante indisponible depuis la course ${numero} — erreur métier identifiable`, () => {
    const partie = { course: { numero }, finie, joueurs: [] };
    assert.throws(() => calcul.joueursPourCourseSuivante(partie),
      (e) => e instanceof RegleInvalide && e.code === 'COURSE_SUIVANTE_INDISPONIBLE');
  });
}
