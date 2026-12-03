// Tests : le vrai serveur avec 2 vrais clients Socket.IO.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { io as connecter } from 'socket.io-client';
import { creerApplication } from '../src/application.js';
import { HorlogeManuelle } from './outils/HorlogeManuelle.js';

const horloge = new HorlogeManuelle();
let application;
let adresse;
const clients = [];

before(async () => {
  application = creerApplication({
    config: { port: 0, hote: '127.0.0.1', originesPermises: true, delaiGrace: 20_000, dossierInterface: '/aucun-dossier' },
    horloge,
  });
  adresse = `http://127.0.0.1:${await application.demarrer()}`;
});

after(async () => {
  clients.forEach(({ socket }) => socket.close());
  await application.arreter();
});

// Garde tout ce qu'il reçoit, pour ne rien manquer.
function nouveauClient(jeton) {
  const socket = connecter(adresse, { auth: { jeton }, transports: ['websocket'], forceNew: true });
  const recus = [];
  const enAttente = [];
  socket.onAny((message, donnees) => {
    recus.push({ message, donnees });
    enAttente.filter((attente) => attente.verifier()).forEach((attente) => enAttente.splice(enAttente.indexOf(attente), 1));
  });
  const client = {
    socket,
    recus,
    attendre(message, condition = () => true) {
      return new Promise((resoudre, rejeter) => {
        const chercher = () => recus.findLast((recu) => recu.message === message && condition(recu.donnees));
        const attente = {
          verifier: () => {
            const trouve = chercher();
            if (trouve) resoudre(trouve.donnees);
            return Boolean(trouve);
          },
        };
        if (attente.verifier()) return;
        enAttente.push(attente);
        setTimeout(() => rejeter(new Error(`« ${message} » jamais reçu`)), 2000);
      });
    },
    demander: (message, donnees = {}) => socket.timeout(2000).emitWithAck(message, donnees),
  };
  clients.push(client);
  return client;
}

test('connexion : le serveur donne un jeton', async () => {
  const client = nouveauClient();
  const jeton = await client.attendre('session:jeton');
  assert.match(jeton, /^[0-9a-f-]{36}$/);
});

test('une demande sans salon est refusée avec { erreur: { code, message } }', async () => {
  const client = nouveauClient();
  const reponse = await client.demander('salon:lancer');
  assert.equal(reponse.erreur.code, 'AUCUN_SALON');
  assert.equal(typeof reponse.erreur.message, 'string');
});

test('un mauvais code est refusé avec un message clair', async () => {
  const client = nouveauClient();
  const reponse = await client.demander('salon:rejoindre', { code: 'ZZZZZZ', pseudo: 'Zoé' });
  assert.deepEqual(reponse.erreur, { code: 'SALON_INTROUVABLE', message: 'Aucune partie avec le code ZZZZZZ.' });
});

test('2 navigateurs : créer, rejoindre, lancer, pis chacun reçoit SON idMoi', async () => {
  const alec = nouveauClient();
  assert.equal(await alec.demander('salon:creer', { pseudo: 'Alec' }), undefined); // accepté : réponse vide
  const salonAlec = await alec.attendre('salon:etat', (salon) => salon?.joueurs.length === 1);

  const zoe = nouveauClient();
  await zoe.demander('salon:rejoindre', { code: salonAlec.code.toLowerCase(), pseudo: '  Zoé  ' });
  const salonZoe = await zoe.attendre('salon:etat', (salon) => salon?.joueurs.length === 2);
  const salonAlec2 = await alec.attendre('salon:etat', (salon) => salon?.joueurs.length === 2);

  assert.equal(salonZoe.idMoi, 'j2');
  assert.equal(salonAlec2.idMoi, 'j1');
  assert.equal(salonZoe.idHote, 'j1');
  assert.equal(salonZoe.joueurs[1].nom, 'Zoé'); // pseudo nettoyé

  await zoe.demander('salon:places', { placesMax: 3 });
  await zoe.demander('salon:lancer'); // n'importe qui du salon peut lancer
  const selection = await alec.attendre('selection:etat');
  await alec.attendre('salon:etat', (salon) => salon?.statut === 'selection');
  assert.equal(selection.joueurs.length, 3);
  assert.equal(selection.idMoi, 'j1');
  assert.equal((await zoe.attendre('selection:etat')).idMoi, 'j2');

  // Choisir quand ce n'est pas son tour : refusé.
  const pasLui = selection.idChoisit === 'j1' ? zoe : alec;
  const refus = await pasLui.demander('selection:choisir', { idPersonnage: selection.personnagesTires[0] });
  assert.equal(refus.erreur.code, 'PAS_TON_TOUR');
});

test('recharger la page : même jeton → même joueur, même salon, tout est renvoyé', async () => {
  const alec = nouveauClient();
  await alec.demander('salon:creer', { pseudo: 'Alec' });
  const zoe = nouveauClient();
  const jetonZoe = await zoe.attendre('session:jeton');
  const { code } = await alec.attendre('salon:etat');
  await zoe.demander('salon:rejoindre', { code, pseudo: 'Zoé' });
  await alec.demander('salon:lancer');
  await zoe.attendre('selection:etat');

  zoe.socket.close(); // Zoé ferme l'onglet…
  await alec.attendre('salon:etat', (salon) => salon?.joueurs[1]?.connecte === false);

  const zoeDeRetour = nouveauClient(jetonZoe); // …pis revient
  assert.equal(await zoeDeRetour.attendre('session:jeton'), jetonZoe);
  const salon = await zoeDeRetour.attendre('salon:etat');
  assert.equal(salon.idMoi, 'j2');
  assert.equal(salon.statut, 'selection');
  assert.ok(await zoeDeRetour.attendre('selection:etat')); // la page de sélection reçoit ses données
  await alec.attendre('salon:etat', (etat) => etat?.joueurs[1]?.connecte === true);
});

test("l'hôte quitte : les autres reçoivent l'avis, pis « aucun salon »", async () => {
  const alec = nouveauClient();
  await alec.demander('salon:creer', { pseudo: 'Alec' });
  const { code } = await alec.attendre('salon:etat');
  const zoe = nouveauClient();
  await zoe.demander('salon:rejoindre', { code, pseudo: 'Zoé' });

  await alec.demander('salon:quitter');
  assert.equal((await alec.attendre('salon:avis')).type, 'quitte'); // l'hôte n'est pas un gagnant
  const avis = await zoe.attendre('salon:avis');
  assert.equal(avis.raison, 'hote-parti');
  assert.equal(await zoe.attendre('salon:etat', (etat) => etat === null), null);
  assert.equal(application.registre.trouver(code), undefined);
});

test('REST : le tableau d’honneur répond en JSON, avec CORS', async () => {
  const reponse = await fetch(`${adresse}/api/honneur?filtre=tous`, { headers: { Origin: 'http://localhost:5173' } });
  assert.equal(reponse.status, 200);
  assert.equal(reponse.headers.get('access-control-allow-origin'), 'http://localhost:5173');
  assert.ok(Array.isArray(await reponse.json()));
});
