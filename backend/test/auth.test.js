// Tests unitaires et d'intégration autonomes (sans MySQL requis) :
// Auth JWT, Mode invité, Middleware, Routes REST, Parseur SQL, Persistance mémoire, PhaseCourse B.O.U.C.H.E. & Socket.IO.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { io as connecter } from 'socket.io-client';

import {
  ServiceAuthMemoire,
  validerCourriel,
  validerMotDePasse,
  validerPseudoCompte,
} from '../src/services/auth/ServiceAuth.js';
import {
  ServiceInviteMemoire,
  nettoyerIdSessionInvite,
  nettoyerPseudoInvite,
} from '../src/services/auth/ServiceInvite.js';
import { DepotMemoire } from '../src/adaptateurs/DepotMemoire.js';
import { decouperInstructionsSql } from '../src/database/executerMigrations.js';
import { creerApplication } from '../src/application.js';
import { Salon } from '../src/services/salons/Salon.js';
import { EnregistreurParties } from '../src/services/salons/EnregistreurParties.js';
import { FabriqueMoteurCourse, MoteurCourse } from '../src/contrats/MoteurCourse.js';
import { HorlogeManuelle } from './outils/HorlogeManuelle.js';

let application = null;
let adresse = null;
let serviceAuth = null;
let serviceInvite = null;
let depot = null;
const socketsOuverts = [];

function connecterSocket({ jeton = null, jwt = null, guestSessionId = null } = {}) {
  const socket = connecter(adresse, {
    auth: { jeton, jwt, guestSessionId },
    transports: ['websocket'],
    forceNew: true,
  });
  const recus = [];
  const attentes = [];

  socket.onAny((message, donnees) => {
    recus.push({ message, donnees });
    attentes
      .filter((a) => a.verifier())
      .forEach((a) => {
        const idx = attentes.indexOf(a);
        if (idx >= 0) attentes.splice(idx, 1);
      });
  });

  const client = {
    socket,
    recus,
    dernier(message) {
      return recus.findLast((r) => r.message === message)?.donnees;
    },
    attendre(message, condition = () => true, delaiMs = 3000) {
      return new Promise((resoudre, rejeter) => {
        const attente = {
          verifier: () => {
            const trouve = recus.findLast((r) => r.message === message && condition(r.donnees));
            if (trouve) resoudre(trouve.donnees);
            return Boolean(trouve);
          },
        };
        if (attente.verifier()) return;
        attentes.push(attente);
        setTimeout(() => rejeter(new Error(`Timeout attente « ${message} »`)), delaiMs);
      });
    },
    demander(message, donnees = {}) {
      return socket.timeout(3000).emitWithAck(message, donnees);
    },
  };
  socketsOuverts.push(client);
  return client;
}

before(async () => {
  depot = new DepotMemoire();
  serviceAuth = new ServiceAuthMemoire({ jwtSecret: 'test_unitaire_secret_auth', jwtExpiresIn: '1h' });
  serviceInvite = new ServiceInviteMemoire();

  application = creerApplication({
    config: {
      port: 0,
      hote: '127.0.0.1',
      originesPermises: true,
      delaiGrace: 500,
      dossierInterface: '/aucun-dossier',
    },
    depot,
    serviceAuth,
    serviceInvite,
    horloge: {
      plusTard: (delai, fn) => {
        const t = setTimeout(fn, Math.min(delai, 20));
        return () => clearTimeout(t);
      },
    },
    typeBd: 'memoire',
  });
  adresse = `http://127.0.0.1:${await application.demarrer()}`;
});

after(async () => {
  socketsOuverts.forEach(({ socket }) => socket.close());
  if (application) await application.arreter();
});

test('validateurs Auth & Invité : formats, normalisation et limites', () => {
  assert.equal(validerPseudoCompte('  Champion  '), 'Champion');
  assert.throws(() => validerPseudoCompte('A'), { code: 'DONNEES_INVALIDES' });
  assert.throws(() => validerPseudoCompte('A'.repeat(21)), { code: 'DONNEES_INVALIDES' });

  assert.equal(validerCourriel('  Alice@Example.COM '), 'alice@example.com');
  assert.throws(() => validerCourriel('pas-un-email'), { code: 'DONNEES_INVALIDES' });

  assert.equal(validerMotDePasse('Secret123'), 'Secret123');
  assert.throws(() => validerMotDePasse('court'), { code: 'DONNEES_INVALIDES' });

  assert.equal(nettoyerPseudoInvite('   '), 'Invité');
  assert.equal(nettoyerPseudoInvite('  Rapide  '), 'Rapide');
  assert.equal(nettoyerPseudoInvite('X'.repeat(30)).length, 20);
  assert.equal(nettoyerIdSessionInvite('abc'), null);
  assert.equal(nettoyerIdSessionInvite('guest-12345678'), 'guest-12345678');
});

test('ServiceAuthMemoire : inscription, doublon (409), connexion, profil et révocation JWT', async () => {
  const auth = new ServiceAuthMemoire({ jwtSecret: 'secret_memoire' });
  const ins = await auth.inscrire({ pseudo: 'Clara', courriel: 'clara@mail.com', motDePasse: 'MotDePasse99' });
  assert.ok(ins.jeton);
  assert.equal(ins.utilisateur.pseudo, 'Clara');

  await assert.rejects(
    () => auth.inscrire({ pseudo: 'Autre', courriel: 'CLARA@mail.com', motDePasse: 'MotDePasse99' }),
    { code: 'CONFLIT', statutHttp: 409 }
  );
  await assert.rejects(
    () => auth.inscrire({ pseudo: 'clara', courriel: 'autre@mail.com', motDePasse: 'MotDePasse99' }),
    { code: 'CONFLIT', statutHttp: 409 }
  );

  await assert.rejects(
    () => auth.connecter({ courriel: 'clara@mail.com', motDePasse: 'Mauvais' }),
    { code: 'IDENTIFIANTS_INVALIDES', statutHttp: 401 }
  );

  const con = await auth.connecter({ courriel: 'clara@mail.com', motDePasse: 'MotDePasse99' });
  const verif = await auth.verifierJeton(con.jeton);
  assert.equal(verif.userId, ins.id);
  const profil = await auth.obtenirProfil(verif.userId);
  assert.equal(profil.courriel, 'clara@mail.com');

  await auth.deconnecter(con.jeton);
  await assert.rejects(() => auth.verifierJeton(con.jeton), { code: 'NON_AUTHENTIFIE', statutHttp: 401 });
});

test('decouperInstructionsSql : ignore commentaires et préserve les points-virgules dans les chaînes', () => {
  const sql = `
    -- Commentaire avec ; à ignorer
    CREATE TABLE t (a VARCHAR(50));
    INSERT INTO t (a) VALUES ('bonjour; le monde');
    INSERT INTO t (a) VALUES ('l''athlète ; magique');
  `;
  const instructions = decouperInstructionsSql(sql);
  assert.equal(instructions.length, 3);
  assert.match(instructions[1], /'bonjour; le monde'/);
  assert.match(instructions[2], /'l''athlète ; magique'/);
});

test('REST Auth, Invité, Honneur, Historique et gestion JSON malformé (400)', async () => {
  const sante = await fetch(`${adresse}/api/sante`);
  assert.equal(sante.status, 200);
  assert.deepEqual(await sante.json(), { ok: true, bd: 'memoire' });

  // Bug #9 : JSON invalide doit retourner 400 (et non 500).
  const jsonCasse = await fetch(`${adresse}/api/comptes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{pseudo:',
  });
  assert.equal(jsonCasse.status, 400);
  const errJson = await jsonCasse.json();
  assert.equal(errJson.erreur.code, 'DONNEES_INVALIDES');

  // Inscription + profil + session invité
  const resIns = await fetch(`${adresse}/api/comptes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pseudo: 'Marc', courriel: 'marc@example.com', motDePasse: 'Secret1234' }),
  });
  assert.equal(resIns.status, 201);
  const { jeton: jwtMarc, utilisateur: userMarc } = await resIns.json();

  const resInvite = await fetch(`${adresse}/api/invites/session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pseudo: 'LouInvite' }),
  });
  assert.equal(resInvite.status, 200);
  const { guestSessionId } = await resInvite.json();

  // Profil compte / invité / anonyme
  const pCompte = await (await fetch(`${adresse}/api/profil`, { headers: { Authorization: `Bearer ${jwtMarc}` } })).json();
  assert.equal(pCompte.authentifie, true);
  assert.equal(pCompte.utilisateur.pseudo, 'Marc');

  const pInvite = await (await fetch(`${adresse}/api/profil`, { headers: { 'X-Guest-Session': guestSessionId } })).json();
  assert.equal(pInvite.authentifie, false);
  assert.equal(pInvite.type, 'invite');
  assert.equal(pInvite.invite.pseudo, 'LouInvite');

  // Historique refusé pour invité (401)
  const histInvite = await fetch(`${adresse}/api/historique`, { headers: { 'X-Guest-Session': guestSessionId } });
  assert.equal(histInvite.status, 401);

  // Enregistrement partie en DepotMemoire : vérifie `hote` non-bot, `vous`, `POST /api/honneur/invite` et schéma français
  await depot.enregistrerPartie({
    code: 'TEST99',
    date: '2026-12-07T18:00:00Z',
    joueurs: [
      { nom: 'Bot 1', type: 'bot', bot: true, total: 14, victoires: 2, rang: 1 },
      { nom: 'Marc', type: 'compte', bot: false, userId: userMarc.id, total: 10, victoires: 1, rang: 2 },
      { nom: 'LouInvite', type: 'invite', bot: false, guestSessionId, total: 7, victoires: 0, rang: 3 },
    ],
  });

  const histMarc = await (await fetch(`${adresse}/api/historique`, { headers: { Authorization: `Bearer ${jwtMarc}` } })).json();
  assert.equal(histMarc.total, 1);
  assert.equal(histMarc.parties[0].code, 'TEST99');
  assert.equal(histMarc.parties[0].statut, 'finished');
  assert.equal(histMarc.parties[0].monScore, 10);
  assert.equal(histMarc.parties[0].monRang, 2);
  assert.ok(histMarc.parties[0].joueurs.find((j) => j.pseudo === 'Marc').hote === true);

  const honneurMarc = await (
    await fetch(`${adresse}/api/honneur?filtre=tous`, { headers: { Authorization: `Bearer ${jwtMarc}` } })
  ).json();
  assert.equal(honneurMarc.length, 2); // Bot exclu
  assert.equal(honneurMarc.find((s) => s.pseudo === 'Marc').vous, true);
  assert.equal(honneurMarc.find((s) => s.pseudo === 'LouInvite').vous, false);

  const majInvite = await fetch(`${adresse}/api/honneur/invite`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Guest-Session': guestSessionId },
    body: JSON.stringify({ pseudo: 'LouRenommee' }),
  });
  assert.equal(majInvite.status, 201);
  assert.equal((await majInvite.json()).pseudo, 'LouRenommee');
});

test('Socket.IO : un joueur connecté joue en compte par défaut, ou en invité avec enInvite:true (Bug #7)', async () => {
  const resIns = await fetch(`${adresse}/api/comptes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pseudo: 'Nadia', courriel: 'nadia@example.com', motDePasse: 'Secret1234' }),
  });
  const { jeton: jwtNadia } = await resIns.json();

  const client = connecterSocket({ jwt: jwtNadia, guestSessionId: 'guest-nadia-0001' });
  await client.attendre('session:jeton');

  // 1. Création standard : utilise le compte connecté ('Nadia') même si un autre pseudo est passé.
  await client.demander('salon:creer', { pseudo: 'AutreNom' });
  const salonCompte = await client.attendre('salon:etat', (s) => s?.joueurs?.[0]?.nom === 'Nadia');
  assert.equal(salonCompte.joueurs[0].nom, 'Nadia');

  // 2. Création en mode invité explicite : utilise le pseudo invité et conserve la session compte.
  await client.demander('salon:creer', { pseudo: 'NadiaInvite', enInvite: true });
  const salonInvite = await client.attendre('salon:etat', (s) => s?.joueurs?.[0]?.nom === 'NadiaInvite');
  assert.equal(salonInvite.joueurs[0].nom, 'NadiaInvite');
  const membreSalon = application.registre.trouver(salonInvite.code).membre(salonInvite.idMoi);
  assert.equal(membreSalon.type, 'invite');
  assert.equal(membreSalon.userId, null);

  // Vérifie que la session socket garde son compte pour une future partie compte.
  await client.demander('salon:creer', { pseudo: 'Ignore' });
  const salonCompte2 = await client.attendre('salon:etat', (s) => s?.joueurs?.[0]?.nom === 'Nadia' && s.code !== salonCompte.code);
  const membreCompte = application.registre.trouver(salonCompte2.code).membre(salonCompte2.idMoi);
  assert.equal(membreCompte.type, 'compte');
});

test('PhaseCourse : 2 arrivées + 1 éliminé par B.O.U.C.H.E. conserve les points de la 2e place (Bug #5)', () => {
  class MoteurBouchePlusDeuxArrivees extends MoteurCourse {
    #numero;
    #fini = false;
    constructor(numero) {
      super();
      this.#numero = numero;
    }
    etat() {
      return {
        idActif: 'j1',
        course: { numero: this.#numero, nombreCourses: 3 },
        rochers: [6, 14, 22],
        // Volontairement sans propriété `arrivees` comme MoteurCourseSimulation
        joueurs: [
          { id: 'j1', numero: 1, idPersonnage: 'lievre', position: 31, etat: null, place: 1, pointsCourse: 3, etoiles: 1 },
          { id: 'j2', numero: 2, idPersonnage: 'magicien', position: 31, etat: null, place: 2, pointsCourse: 1, etoiles: 0 },
          { id: 'j3', numero: 3, idPersonnage: 'banana', position: 12, etat: 'elimine', place: null, pointsCourse: 0, etoiles: 2 },
        ],
        tour: { numero: 5, etape: 'fin', de: { valeur: 6, lancers: 1 }, actions: [{ type: 'FINIR_TOUR' }] },
        duel: null,
        journal: [],
      };
    }
    attente() {
      return this.#fini ? { genre: 'fin' } : { genre: 'action', idPion: 'j1' };
    }
    jouerAction() {
      this.#fini = true;
    }
    repondreDuel() {}
    terminerDuel() {}
    resultats() {
      return [
        { idPion: 'j1', idPersonnage: 'lievre', place: 1, pointsCourse: 3, etoiles: 1 },
        { idPion: 'j2', idPersonnage: 'magicien', place: 2, pointsCourse: 1, etoiles: 0 },
        { idPion: 'j3', idPersonnage: 'banana', place: null, pointsCourse: 0, etoiles: 2 },
      ];
    }
  }

  class FabriqueTest extends FabriqueMoteurCourse {
    creerCourse({ numero }) {
      return new MoteurBouchePlusDeuxArrivees(numero);
    }
  }

  const horloge = new HorlogeManuelle();
  const detailsRecus = [];
  const salon = new Salon({
    code: 'BUG555',
    pseudoHote: 'Hote',
    fabriqueMoteur: new FabriqueTest(),
    strategieBot: {
      choisirPersonnage: ({ personnagesLibres }) => personnagesLibres[0],
      choisirAction: () => ({ type: 'FINIR_TOUR' }),
      repondreDuel: () => true,
    },
    horloge,
    tirer: () => 0,
  });
  salon.abonner({
    courseTermineeDetail: (_s, detail) => detailsRecus.push(detail),
  });
  salon.abonner(new EnregistreurParties(new DepotMemoire()));
  salon.changerPlaces(3);
  salon.lancer();

  // Sélection des 3 personnages
  for (let i = 0; i < 3; i += 1) {
    const sel = salon.vueSelection('j1');
    if (sel.idChoisit === 'j1') {
      salon.choisirPersonnage('j1', sel.personnagesTires.find((id) => !sel.choix.some((c) => c.idPersonnage === id)));
    } else {
      horloge.avancer(2500);
    }
  }
  horloge.avancer(2500); // pause avant course
  salon.jouerAction('j1', 'FINIR_TOUR');
  horloge.avancer(4000); // pause fin de course

  const res = salon.resultatCourse();
  assert.equal(detailsRecus.length, 1);
  assert.equal(detailsRecus[0].endedByElimination, false);
  assert.equal(res.joueurs.find((j) => j.id === 'j2').pointsCourse, 1); // 2e place conservée !
  assert.equal(res.joueurs.find((j) => j.id === 'j3').etoiles, 0); // pion éliminé perd ses étoiles
});

test('compatibilité frontend PR #2 : vueSelection inclut ordreChoix et vuePion inclut idJoueur à 2 joueurs', () => {
  const salon = new Salon({
    code: 'PR2001',
    pseudoHote: 'Alec',
    horloge: new HorlogeManuelle(),
    tirer: () => 0,
  });
  salon.changerPlaces(2);
  salon.lancer();

  const sel = salon.vueSelection('j1');
  assert.ok(Array.isArray(sel.ordreChoix));
  assert.equal(sel.ordreChoix.length, 4);
  assert.deepEqual(sel.ordreChoix, sel.joueurs.map(({ id }) => id));
  for (const pion of sel.joueurs) {
    assert.ok(pion.idJoueur === 'j1' || pion.idJoueur === 'j2');
  }
});
