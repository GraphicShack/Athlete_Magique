// Chaque joueur reçoit sa propre vue, même après une reconnexion.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DiffuseurSocket } from '../src/sockets/DiffuseurSocket.js';
import { FauxSocket } from './outils/FauxSocket.js';

function preparer(t) {
  const salon = {
    code: 'ABCDEF',
    membres: [{ id: 'j1' }, { id: 'j2' }, { id: 'j3', bot: true }, { id: 'j4' }],
    vueSalon: (idMoi) => ({ idMoi, statut: salon.statut }),
    vueSelection: (idMoi) => ({ idMoi, choix: [] }),
    vueCourse: (idMoi) => ({ idMoi, tour: 2 }),
    resultatCourse: () => ({ numero: 2 }),
  };
  const joueurs = {
    j1: { socket: new FauxSocket() }, j2: { socket: new FauxSocket() },
    j3: { socket: new FauxSocket() }, j4: { socket: null },
  };
  const sessions = {
    trouver: (code, id) => code === salon.code ? joueurs[id] : undefined,
    delier: t.mock.fn(),
  };
  return { salon, joueurs, sessions, diffuseur: new DiffuseurSocket(sessions) };
}

for (const [methode, message, vue] of [
  ['salonChange', 'salon:etat', 'vueSalon'],
  ['selectionChangee', 'selection:etat', 'vueSelection'],
  ['courseChangee', 'partie:etat', 'vueCourse'],
]) {
  test(`${message} : vue personnalisée pour chaque humain connecté, aucun envoi au bot`, (t) => {
    const { diffuseur, salon, joueurs } = preparer(t);
    diffuseur[methode](salon);

    for (const id of ['j1', 'j2']) {
      assert.deepEqual(joueurs[id].socket.messages, [[message, salon[vue](id)]]);
    }
    assert.deepEqual(joueurs.j3.socket.messages, []);
  });
}

for (const [statut, message, contenu] of [
  ['selection', 'selection:etat', { idMoi: 'j2', choix: [] }],
  ['course', 'partie:etat', { idMoi: 'j2', tour: 2 }],
  ['fin', 'course:fin', { numero: 2 }],
]) {
  test(`reconnexion en phase ${statut} : la vue précède le changement de page`, (t) => {
    const { diffuseur, salon, joueurs } = preparer(t);
    salon.statut = statut;
    diffuseur.envoyerTout(salon, 'j2');

    assert.deepEqual(joueurs.j2.socket.messages, [[message, contenu], ['salon:etat', { idMoi: 'j2', statut }]]);
    assert.deepEqual(joueurs.j1.socket.messages, []);
  });
}

test('les humains connectés reçoivent le même résultat et le même avis', (t) => {
  const { diffuseur, salon, joueurs } = preparer(t);
  const resultat = { numero: 3, ordreChoix: [] };
  const avis = { type: 'victoire' };
  diffuseur.courseFinie(salon, resultat);
  diffuseur.avis(salon, avis);

  for (const id of ['j1', 'j2']) {
    assert.deepEqual(joueurs[id].socket.messages, [['course:fin', resultat], ['salon:avis', avis]]);
  }
  assert.deepEqual(joueurs.j3.socket.messages, []);
});

test('la fermeture prévient les joueurs et délie aussi le membre déconnecté', (t) => {
  const { diffuseur, salon, sessions, joueurs } = preparer(t);
  salon.membres = salon.membres.filter((membre) => !membre.bot);
  const avis = { type: 'ferme' };
  diffuseur.salonFerme(salon, avis);

  for (const id of ['j1', 'j2']) {
    assert.deepEqual(joueurs[id].socket.messages, [['salon:avis', avis], ['salon:etat', null]]);
  }
  assert.deepEqual(sessions.delier.mock.calls.map((appel) => appel.arguments[0]), [joueurs.j1, joueurs.j2, joueurs.j4]);
});
