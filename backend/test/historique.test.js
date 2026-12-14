// Historique personnel, pagination et détail des courses.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DepotMemoire } from '../src/adaptateurs/DepotMemoire.js';
import { creerRoutesHistorique } from '../src/routes/routesHistorique.js';
import { isolerRoute } from './outils/routeSimulee.js';

async function preparerHistorique() {
  const depot = new DepotMemoire();
  const zoe = { nom: 'Zoé', type: 'compte', userId: 17, total: 11, rang: 1, victoires: 2 };
  const max = { nom: 'Max', type: 'compte', userId: 42, total: 7, rang: 2 };
  const invite = { nom: 'Alec', type: 'invite', guestSessionId: 'invite-123', total: 4, rang: 3 };
  await depot.enregistrerPartie({ code: 'ABCDEF', joueurs: [max, zoe, invite] });
  await depot.enregistrerPartie({ code: 'GHJKLM', joueurs: [max, invite] });
  await depot.enregistrerPartie({ code: 'NPQRST', joueurs: [zoe, invite] });
  return depot;
}

test('un compte sans partie a un historique vide', async () => {
  const depot = await preparerHistorique();
  assert.deepEqual(await depot.historiqueUtilisateur(99), { total: 0, parties: [] });
});

test('les parties du membre sont présentées de la plus récente à la plus ancienne', async () => {
  const depot = await preparerHistorique();
  const { total, parties } = await depot.historiqueUtilisateur(17);
  assert.equal(total, 2);
  assert.deepEqual(parties.map((p) => p.code), ['NPQRST', 'ABCDEF']);
});

test('la pagination intervient après le filtrage et conserve le total', async () => {
  const depot = await preparerHistorique();
  const page = await depot.historiqueUtilisateur(17, { limite: 1, decalage: 1 });
  assert.equal(page.total, 2);
  assert.deepEqual(page.parties.map((p) => p.id), [1]);
  assert.deepEqual(await depot.historiqueUtilisateur(17, { decalage: 2 }), { total: 2, parties: [] });
});

test('le détail identifie le joueur et présente ses propres résultats sans exposer les identifiants', async () => {
  const depot = await preparerHistorique();
  const partie = await depot.detailPartieUtilisateur(17, '1');

  assert.equal(partie.code, 'ABCDEF');
  assert.equal(partie.monScore, 11);
  assert.equal(partie.mesVictoires, 2);
  assert.equal(partie.monRang, 1);
  assert.equal(partie.gagnant, true);
  assert.deepEqual(partie.joueurs.filter((j) => j.vous).map((j) => j.pseudo), ['Zoé']);
  for (const joueur of partie.joueurs) {
    assert.equal('userId' in joueur, false);
    assert.equal('guestSessionId' in joueur, false);
  }
});

test('une partie étrangère et une partie inconnue produisent la même erreur', async () => {
  const depot = await preparerHistorique();
  for (const id of [2, 99]) {
    await assert.rejects(depot.detailPartieUtilisateur(17, id), { code: 'INTROUVABLE', statutHttp: 404 });
  }
});

test('le détail exige un identifiant entier strictement positif', async () => {
  const depot = new DepotMemoire();
  for (const id of [0, -1, 1.5, 'abc']) {
    await assert.rejects(depot.detailPartieUtilisateur(17, id), { code: 'DONNEES_INVALIDES', statutHttp: 400 });
  }
});

test('la route de liste convertit la pagination et utilise le compte authentifié', async (t) => {
  const resultat = { total: 8, parties: [] };
  const historiqueUtilisateur = t.mock.fn(async () => resultat);
  const traiter = isolerRoute(t, creerRoutesHistorique, { historiqueUtilisateur }, 'get', '/historique');
  const json = t.mock.fn();
  await traiter({ acteur: { userId: 17 }, query: { userId: 42, limite: '5', decalage: '10' } }, { json }, assert.fail);

  assert.deepEqual(historiqueUtilisateur.mock.calls[0].arguments, [17, { limite: 5, decalage: 10 }]);
  assert.deepEqual(json.mock.calls[0].arguments, [resultat]);
});

test('la route de détail restitue les participants, les pions et le journal fournis par le dépôt', async (t) => {
  const detail = {
    id: 3, joueurs: [{ pseudo: 'Zoé', vous: true }],
    courses: [{ numero: 1, pions: [{ idPersonnage: 'banana' }], journal: [{ type: 'AVANCER' }] }],
  };
  const detailPartieUtilisateur = t.mock.fn(async () => structuredClone(detail));
  const traiter = isolerRoute(t, creerRoutesHistorique, { detailPartieUtilisateur }, 'get', '/historique/:idPartie');
  const json = t.mock.fn();
  await traiter({ acteur: { userId: 17 }, params: { idPartie: '3' } }, { json }, assert.fail);

  assert.deepEqual(detailPartieUtilisateur.mock.calls[0].arguments, [17, '3']);
  assert.deepEqual(json.mock.calls[0].arguments, [detail]);
});
