// Le contrôleur utilise le membre de la session pour transmettre les demandes.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ControleurPartie } from '../src/controllers/ControleurPartie.js';

const session = { estDansUnSalon: true, code: 'ABCDEF', idMembre: 'j2' };

function preparer(t, methode) {
  const appel = t.mock.fn();
  const registre = { trouver: (code) => code === 'ABCDEF' ? { [methode]: appel } : undefined };
  return { controleur: new ControleurPartie({ registre }), appel };
}

for (const [methode, demande, attendus] of [
  ['choisirPersonnage', { idPersonnage: 'banana' }, ['j2', 'banana']],
  ['jouerAction', { type: 'ECHANGER', cible: 'j3', idMembre: 'j1' }, ['j2', 'ECHANGER', 'j3']],
  ['jouerAction', { type: 'AVANCER' }, ['j2', 'AVANCER', undefined]],
  ['repondreDuel', { accepter: false }, ['j2', false]],
  ['courseSuivante', {}, []],
  ['annuler', {}, ['j2']],
]) {
  test(`${methode} ${demande.type ?? ''} : transmission au salon`, (t) => {
    const { controleur, appel } = preparer(t, methode === 'annuler' ? 'annulerPartie' : methode);
    controleur[methode](session, demande);
    assert.equal(appel.mock.callCount(), 1);
    assert.deepEqual(appel.mock.calls[0].arguments, attendus);
  });
}

for (const [methode, demande, cas] of [
  ['choisirPersonnage', {}, 'personnage absent'],
  ['jouerAction', { type: '' }, 'action vide'],
  ['jouerAction', { type: 'ECHANGER', cible: 3 }, 'cible numérique'],
  ['repondreDuel', { accepter: 'false' }, 'réponse textuelle'],
]) {
  test(`${cas} : refus avant tout appel au salon`, (t) => {
    const { controleur, appel } = preparer(t, methode);
    assert.throws(() => controleur[methode](session, demande), { code: 'DONNEES_INVALIDES' });
    assert.equal(appel.mock.callCount(), 0);
  });
}

test('une session sans salon ne peut pas passer à la course suivante', (t) => {
  const { controleur, appel } = preparer(t, 'courseSuivante');
  assert.throws(() => controleur.courseSuivante({ estDansUnSalon: false }), { code: 'AUCUN_SALON' });
  assert.equal(appel.mock.callCount(), 0);
});
