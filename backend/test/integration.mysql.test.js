// Tests d'intégration réels sur MySQL 8.0 (base dédiée `athlete_magique_test`), Express, Socket.IO et contrats d'origine.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import express from 'express';
import mysql from 'mysql2/promise';
import { io as connecter } from 'socket.io-client';

import { lireConfig } from '../src/config/config.js';
import { lireConfigBd } from '../src/config/configBd.js';
import { creerPoolMysql } from '../src/config/database.js';
import { executerMigrations, initialiserEtMigrerBd } from '../src/database/executerMigrations.js';
import { DepotMySQL } from '../src/adaptateurs/DepotMySQL.js';
import { ServiceAuth } from '../src/services/auth/ServiceAuth.js';
import { ServiceInvite } from '../src/services/auth/ServiceInvite.js';
import { BotTactique } from '../src/services/bots/BotTactique.js';
import { creerMiddlewareCorsPersistance, creerRouteurPersistance } from '../src/routes/routesPersistance.js';
import { creerApplication } from '../src/application.js';

const REQUIRE_MYSQL = process.env.REQUIRE_MYSQL_TESTS === 'true';
const DB_TEST = 'athlete_magique_test';

const configServeurBase = lireConfig();
const configBdBase = lireConfigBd();
const configBdTest = {
  ...configBdBase.bd,
  database: DB_TEST,
};
const configAuthTest = {
  jwtSecret: 'test_integration_mysql_secret_inf1011',
  jwtExpiresIn: '2h',
  guestSessionTtlDays: 7,
};

let pool = null;
let depot = null;
let serviceAuth = null;
let serviceInvite = null;
let application = null;
let serveurApiHttp = null;
let adresseSocket = null;
let adresseApi = null;
let mysqlDisponible = false;
const socketsOuverts = [];

function connecterClient({ jeton = null } = {}) {
  const socket = connecter(adresseSocket, {
    auth: { jeton },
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
    attendre(message, condition = () => true, delaiMs = 5000) {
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
        setTimeout(() => rejeter(new Error(`Timeout attente événement « ${message} »`)), delaiMs);
      });
    },
    demander(message, donnees = {}) {
      return socket.timeout(3000).emitWithAck(message, donnees);
    },
  };
  socketsOuverts.push(client);
  return client;
}

async function jouerPartieCompleteSocket(clientsHumains) {
  for (let tourSecurite = 0; tourSecurite < 4000; tourSecurite += 1) {
    let agi = false;

    for (const c of clientsHumains) {
      const salon = c.dernier('salon:etat');
      if (!salon) continue;

      if (salon.statut === 'selection') {
        const sel = c.dernier('selection:etat');
        if (sel && sel.idChoisit && sel.idChoisit === sel.idMoi) {
          const libre = sel.personnagesTires.find((id) => !sel.choix.some((ch) => ch.idPersonnage === id));
          if (libre) {
            await c.demander('selection:choisir', { idPersonnage: libre });
            agi = true;
          }
        }
      } else if (salon.statut === 'course') {
        const partie = c.dernier('partie:etat');
        if (partie?.duel && !partie.duel.valeurs && partie.duel.idDuelliste === partie.idMoi) {
          await c.demander('duel:repondre', { id: partie.duel.id, accepter: true });
          agi = true;
        } else if (partie && partie.idActif === partie.idMoi && partie.tour?.actions?.length > 0) {
          const action = partie.tour.actions[0];
          await c.demander('tour:action', {
            type: action.type,
            cible: action.ciblesPossibles?.[0],
          });
          agi = true;
        }
      } else if (salon.statut === 'fin') {
        const fin = c.dernier('course:fin');
        if (fin && fin.numero < fin.nombreCourses) {
          await c.demander('course:suivante');
          agi = true;
          break;
        }
        if (fin && fin.numero === fin.nombreCourses) {
          return fin;
        }
      }
    }

    if (!agi) {
      await new Promise((r) => setTimeout(r, 15));
    }
  }
  throw new Error('Partie Socket.IO non terminée dans le délai imparti.');
}

before(async () => {
  try {
    const admin = await mysql.createConnection({
      host: configBdBase.bd.host,
      port: configBdBase.bd.port,
      user: 'root',
      password: process.env.DB_ROOT_PASSWORD ?? 'root_local_dev',
      timezone: 'Z',
      allowPublicKeyRetrieval: true,
    });
    await admin.query(`DROP DATABASE IF EXISTS \`${DB_TEST}\``);
    await admin.query(
      `CREATE DATABASE \`${DB_TEST}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await admin.query(`GRANT ALL PRIVILEGES ON \`${DB_TEST}\`.* TO ?@'%'`, [configBdBase.bd.user]);
    await admin.end();
    mysqlDisponible = true;
  } catch (erreur) {
    if (REQUIRE_MYSQL) {
      throw new Error(`MySQL requis pour les tests d'intégration : ${erreur.message}`);
    }
    return;
  }

  pool = creerPoolMysql(configBdTest);
  await initialiserEtMigrerBd(pool, { avecMigrations: true });
  depot = new DepotMySQL(pool);
  serviceAuth = new ServiceAuth(pool, configAuthTest);
  serviceInvite = new ServiceInvite(pool, { ttlJours: 7 });

  // 1. Application d'origine d'Alec recevant DepotMySQL et BotTactique par injection de dépendances.
  application = creerApplication({
    config: {
      ...configServeurBase,
      port: 0,
      hote: '127.0.0.1',
      originesPermises: true,
      delaiGrace: 500,
      dossierInterface: '/aucun-dossier',
    },
    strategieBot: new BotTactique(),
    depot,
    horloge: {
      plusTard: (delai, fn) => {
        const t = setTimeout(fn, Math.min(delai, 30));
        return () => clearTimeout(t);
      },
    },
  });
  adresseSocket = `http://127.0.0.1:${await application.demarrer()}`;

  // 2. Serveur Express autonome montant les routes Personne 4 (Auth, Invité, Honneur avec `vous`, Historique).
  const appApi = express();
  appApi.use(creerMiddlewareCorsPersistance(true));
  appApi.use('/api', creerRouteurPersistance({ depot, serviceAuth, serviceInvite, typeBd: 'mysql' }));
  serveurApiHttp = createServer(appApi);
  await new Promise((resolu) => {
    serveurApiHttp.listen(0, '127.0.0.1', () => resolu());
  });
  adresseApi = `http://127.0.0.1:${serveurApiHttp.address().port}`;
});

after(async () => {
  socketsOuverts.forEach(({ socket }) => socket.close());
  if (application) await application.arreter();
  if (serveurApiHttp) {
    await new Promise((resolu) => {
      serveurApiHttp.close(() => resolu());
      serveurApiHttp.closeAllConnections();
    });
  }
  if (pool) await pool.end();
});

test('MySQL : schéma 8 tables + 3 tables migrations + 10 personnages + idempotence', async (t) => {
  if (!mysqlDisponible) return t.skip('MySQL indisponible');

  const [tables] = await pool.query('SHOW TABLES');
  const noms = tables.map((r) => Object.values(r)[0]);
  for (const attendue of [
    'users',
    'characters',
    'games',
    'game_players',
    'races',
    'race_entries',
    'leaderboard_entries',
    'race_events',
    'schema_migrations',
    'guest_sessions',
    'revoked_tokens',
  ]) {
    assert.ok(noms.includes(attendue), `Table manquante : ${attendue}`);
  }

  const [[{ totalChars }]] = await pool.query('SELECT COUNT(*) AS totalChars FROM characters');
  assert.equal(Number(totalChars), 10);

  const deuxiemePassage = await executerMigrations(pool);
  assert.equal(deuxiemePassage.appliquees.length, 0);
  assert.equal(deuxiemePassage.ignorees.length, 5);
});

test('Auth REST : inscription, doublon (409), connexion, profil, déconnexion et révocation JWT', async (t) => {
  if (!mysqlDisponible) return t.skip('MySQL indisponible');

  const resSante = await fetch(`${adresseApi}/api/sante`);
  assert.equal(resSante.status, 200);
  assert.deepEqual(await resSante.json(), { ok: true, bd: 'mysql' });

  const resInscription = await fetch(`${adresseApi}/api/comptes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pseudo: 'AliceTest', courriel: 'alice@example.com', motDePasse: 'MotDePasse123!' }),
  });
  assert.equal(resInscription.status, 201);
  const dataIns = await resInscription.json();
  assert.ok(dataIns.jeton);
  assert.equal(dataIns.utilisateur.pseudo, 'AliceTest');

  const resDoublon = await fetch(`${adresseApi}/api/comptes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pseudo: 'AutrePseudo', courriel: 'ALICE@example.com', motDePasse: 'MotDePasse123!' }),
  });
  assert.equal(resDoublon.status, 409);

  const resProfil = await fetch(`${adresseApi}/api/profil`, {
    headers: { Authorization: `Bearer ${dataIns.jeton}` },
  });
  assert.equal(resProfil.status, 200);
  const profil = await resProfil.json();
  assert.equal(profil.authentifie, true);
  assert.equal(profil.utilisateur.pseudo, 'AliceTest');

  await fetch(`${adresseApi}/api/deconnexion`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${dataIns.jeton}` },
  });

  const resApresDeconnexion = await fetch(`${adresseApi}/api/profil`, {
    headers: { Authorization: `Bearer ${dataIns.jeton}` },
  });
  assert.equal(resApresDeconnexion.status, 401);

  const resConnexion = await fetch(`${adresseApi}/api/connexion`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ courriel: 'alice@example.com', motDePasse: 'MotDePasse123!' }),
  });
  assert.equal(resConnexion.status, 200);
});

test('Contrat Alec (creerApplication) : 3 courses avec BotTactique et DepotMySQL persistées en BD', async (t) => {
  if (!mysqlDisponible) return t.skip('MySQL indisponible');

  const clientHote = connecterClient();
  await clientHote.attendre('session:jeton');
  await clientHote.demander('salon:creer', { pseudo: 'HoteSocket' });
  const salon = await clientHote.attendre('salon:etat', (s) => s?.joueurs?.length === 1);

  await clientHote.demander('salon:vitesse', { vitesse: 'rapide' });
  await clientHote.demander('salon:lancer');

  await jouerPartieCompleteSocket([clientHote]);
  await new Promise((r) => setTimeout(r, 150));

  const [games] = await pool.query('SELECT * FROM games WHERE room_code = ? ORDER BY id DESC LIMIT 1', [salon.code]);
  assert.equal(games.length, 1);
  assert.equal(games[0].status, 'finished');

  const scoresAlec = await (await fetch(`${adresseSocket}/api/honneur?filtre=tous`)).json();
  assert.ok(scoresAlec.some((s) => s.pseudo === 'HoteSocket'));
});

test('Cycle complet 3 courses (compte + invité + 2 bots) : races, race_entries, race_events, honneur, filtre et historique', async (t) => {
  if (!mysqlDisponible) return t.skip('MySQL indisponible');

  // 1. Compte Bob + session invité Zoé
  const resBob = await fetch(`${adresseApi}/api/comptes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pseudo: 'BobCompte', courriel: 'bob@example.com', motDePasse: 'MotDePasse123!' }),
  });
  const { jeton: jwtBob, utilisateur: userBob } = await resBob.json();

  const resInvite = await fetch(`${adresseApi}/api/invites/session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pseudo: 'ZoeInvite' }),
  });
  const { guestSessionId: guestZoe } = await resInvite.json();

  const [[{ nbUsersAvant }]] = await pool.query('SELECT COUNT(*) AS nbUsersAvant FROM users');

  // 2. Persistance transactionnelle complète de 3 courses
  const { gameId, joueursParCle } = await depot.creerPartieEnCours({
    code: 'CHAMP3',
    placesMax: 4,
    vitesseBots: 'rapide',
    membres: [
      { id: 'j1', nom: 'BobCompte', type: 'compte', userId: userBob.id, bot: false, hote: true },
      { id: 'j2', nom: 'ZoeInvite', type: 'invite', guestSessionId: guestZoe, bot: false, hote: false },
      { id: 'j3', nom: 'Bot 1', type: 'bot', bot: true, hote: false },
      { id: 'j4', nom: 'Bot 2', type: 'bot', bot: true, hote: false },
    ],
  });

  for (let numero = 1; numero <= 3; numero += 1) {
    await depot.enregistrerCourse({
      gameId,
      joueursParCle,
      numero,
      rockTiles: [6, 14, 22],
      drawnCharacters: ['lievre', 'magicien', 'banana', 'centaure', 'duelliste', 'bouche'],
      totalTurns: 8 + numero,
      endedByElimination: false,
      choix: [
        { idJoueur: 'j1', idPersonnage: 'lievre' },
        { idJoueur: 'j2', idPersonnage: 'magicien' },
        { idJoueur: 'j3', idPersonnage: 'banana' },
        { idJoueur: 'j4', idPersonnage: 'centaure' },
      ],
      pionsFinaux: [
        { id: 'j1', idMembre: 'j1', numero: 1, idPersonnage: 'lievre', position: 31, etat: null, place: 1, pointsCourse: numero + 2, etoiles: 1 },
        { id: 'j2', idMembre: 'j2', numero: 2, idPersonnage: 'magicien', position: 31, etat: null, place: 2, pointsCourse: numero, etoiles: 1 },
        { id: 'j3', idMembre: 'j3', numero: 3, idPersonnage: 'banana', position: 24, etat: null, place: null, pointsCourse: 0, etoiles: 0 },
        { id: 'j4', idMembre: 'j4', numero: 4, idPersonnage: 'centaure', position: 19, etat: 'tombe', place: null, pointsCourse: 0, etoiles: 0 },
      ],
      journal: [
        { tour: 1, etape: 'debut', type: 'COURSE_DEBUT', acteur: null, details: { numero } },
        { tour: 4, etape: 'deplacement', type: 'DEPLACEMENT', acteur: 'j1', cause: { genre: 'pouvoir', id: 'lievre' }, details: { de: 12, a: 18, cases: 6 } },
        { tour: 8, etape: 'deplacement', type: 'ARRIVEE', acteur: 'j1', details: { rang: 1 } },
      ],
      classementsMembres: [
        { idMembre: 'j1', total: numero * 4, victoires: numero, etoilesTotal: numero },
        { idMembre: 'j2', total: numero * 2, victoires: 0, etoilesTotal: numero },
        { idMembre: 'j3', total: 0, victoires: 0, etoilesTotal: 0 },
        { idMembre: 'j4', total: 0, victoires: 0, etoilesTotal: 0 },
      ],
    });
  }

  await depot.finaliserPartie({
    gameId,
    joueursParCle,
    partie: {
      code: 'CHAMP3',
      date: new Date().toISOString(),
      joueurs: [
        { idMembre: 'j1', nom: 'BobCompte', type: 'compte', userId: userBob.id, bot: false, total: 15, victoires: 3, etoilesTotal: 3, rang: 1 },
        { idMembre: 'j2', nom: 'ZoeInvite', type: 'invite', guestSessionId: guestZoe, bot: false, total: 9, victoires: 0, etoilesTotal: 3, rang: 2 },
        { idMembre: 'j3', nom: 'Bot 1', type: 'bot', bot: true, total: 0, victoires: 0, etoilesTotal: 0, rang: 3 },
        { idMembre: 'j4', nom: 'Bot 2', type: 'bot', bot: true, total: 0, victoires: 0, etoilesTotal: 0, rang: 3 },
      ],
    },
  });

  const [[{ nbUsersApres }]] = await pool.query('SELECT COUNT(*) AS nbUsersApres FROM users');
  assert.equal(nbUsersApres, nbUsersAvant, 'Un invité ne doit pas créer d’entrée dans users.');

  // 3. Vérifier les tables BD pour cette partie
  const [races] = await pool.query('SELECT * FROM races WHERE game_id = ? ORDER BY race_number', [gameId]);
  assert.equal(races.length, 3);
  assert.ok(races.every((r) => r.status === 'finished'));

  const [entries] = await pool.query(
    `SELECT re.* FROM race_entries re INNER JOIN races r ON r.id = re.race_id WHERE r.game_id = ?`,
    [gameId]
  );
  assert.equal(entries.length, 12);

  const [events] = await pool.query(
    `SELECT ev.* FROM race_events ev INNER JOIN races r ON r.id = ev.race_id WHERE r.game_id = ?`,
    [gameId]
  );
  assert.equal(events.length, 9);

  const [leaderboard] = await pool.query('SELECT * FROM leaderboard_entries WHERE game_id = ?', [gameId]);
  assert.equal(leaderboard.length, 2); // uniquement Bob et Zoé, jamais les 2 bots

  // 4. Tableau d'honneur : filtres + champ `vous`
  const honneurBob = await (
    await fetch(`${adresseApi}/api/honneur?filtre=tous`, { headers: { Authorization: `Bearer ${jwtBob}` } })
  ).json();
  const ligneBob = honneurBob.find((s) => s.pseudo === 'BobCompte');
  const ligneZoe = honneurBob.find((s) => s.pseudo === 'ZoeInvite');
  assert.equal(ligneBob.vous, true);
  assert.equal(ligneBob.type, 'compte');
  assert.equal(ligneZoe.vous, false);
  assert.equal(ligneZoe.type, 'invite');

  const honneurZoe = await (
    await fetch(`${adresseApi}/api/honneur?filtre=invites`, { headers: { 'X-Guest-Session': guestZoe } })
  ).json();
  assert.ok(honneurZoe.every((s) => s.type === 'invite'));
  assert.equal(honneurZoe.find((s) => s.pseudo === 'ZoeInvite').vous, true);

  // 5. Enregistrement explicite invité (sans doublon)
  const resSoumissionInvite = await fetch(`${adresseApi}/api/honneur/invite`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Guest-Session': guestZoe },
    body: JSON.stringify({ gameId, pseudo: 'ZoeRenommee' }),
  });
  assert.equal(resSoumissionInvite.status, 201);
  const [[{ countLbZoe }]] = await pool.query(
    'SELECT COUNT(*) AS countLbZoe FROM leaderboard_entries WHERE game_id = ? AND guest_session_id = ?',
    [gameId, guestZoe]
  );
  assert.equal(Number(countLbZoe), 1);

  // 6. Historique utilisateur (compte autorisé, invité refusé 401)
  const resHistInvite = await fetch(`${adresseApi}/api/historique`, {
    headers: { 'X-Guest-Session': guestZoe },
  });
  assert.equal(resHistInvite.status, 401);

  const histBob = await (
    await fetch(`${adresseApi}/api/historique`, { headers: { Authorization: `Bearer ${jwtBob}` } })
  ).json();
  assert.equal(histBob.total, 1);
  assert.equal(histBob.parties[0].id, gameId);

  const detailBob = await (
    await fetch(`${adresseApi}/api/historique/${gameId}`, { headers: { Authorization: `Bearer ${jwtBob}` } })
  ).json();
  assert.equal(detailBob.courses.length, 3);
  assert.ok(detailBob.courses[0].evenements.length > 0);
});

test('Cas limites MySQL : mode 2 joueurs (pawn_slot 1..2), B.O.U.C.H.E., ex-aequo et abandon', async (t) => {
  if (!mysqlDisponible) return t.skip('MySQL indisponible');

  const { utilisateur: u1 } = await serviceAuth.inscrire({
    pseudo: 'DuoUn',
    courriel: 'duo1@example.com',
    motDePasse: 'MotDePasse123!',
  });
  const { guestSessionId: g2 } = await serviceInvite.creerOuMajSession({ pseudo: 'DuoDeux' });

  const { gameId, joueursParCle } = await depot.creerPartieEnCours({
    code: 'DUO222',
    placesMax: 2,
    vitesseBots: 'normale',
    membres: [
      { id: 'j1', nom: 'DuoUn', type: 'compte', userId: u1.id, bot: false, hote: true },
      { id: 'j2', nom: 'DuoDeux', type: 'invite', guestSessionId: g2, bot: false, hote: false },
    ],
  });

  // Course terminée par B.O.U.C.H.E. avec 4 pions (2 par joueur)
  await depot.enregistrerCourse({
    gameId,
    joueursParCle,
    numero: 1,
    rockTiles: [6, 14, 22],
    drawnCharacters: ['bouche', 'lievre', 'banana', 'centaure', 'magicien', 'duelliste'],
    totalTurns: 9,
    endedByElimination: true,
    choix: [
      { idJoueur: 'j1-1', idPersonnage: 'bouche' },
      { idJoueur: 'j2-1', idPersonnage: 'lievre' },
      { idJoueur: 'j2-2', idPersonnage: 'banana' },
      { idJoueur: 'j1-2', idPersonnage: 'centaure' },
    ],
    pionsFinaux: [
      { id: 'j1-1', idMembre: 'j1', numero: 1, idPersonnage: 'bouche', position: 31, etat: null, place: 1, pointsCourse: 3, etoiles: 1 },
      { id: 'j1-2', idMembre: 'j1', numero: 3, idPersonnage: 'centaure', position: 21, etat: 'elimine', place: null, pointsCourse: 0, etoiles: 2 },
      { id: 'j2-1', idMembre: 'j2', numero: 2, idPersonnage: 'lievre', position: 28, etat: null, place: null, pointsCourse: 0, etoiles: 4 },
      { id: 'j2-2', idMembre: 'j2', numero: 4, idPersonnage: 'banana', position: 12, etat: 'elimine', place: null, pointsCourse: 0, etoiles: 0 },
    ],
    journal: [
      { tour: 1, etape: 'debut', type: 'COURSE_DEBUT', acteur: null, details: { numero: 1 } },
      { tour: 5, etape: 'deplacement', type: 'ELIMINE', acteur: 'j1-1', cible: 'j1-2', cause: { genre: 'pouvoir', id: 'bouche' }, details: {} },
    ],
    classementsMembres: [
      { idMembre: 'j1', total: 4, victoires: 1, etoilesTotal: 1 },
      { idMembre: 'j2', total: 4, victoires: 0, etoilesTotal: 4 },
    ],
  });

  // Finalisation avec égalité parfaite simulée (4 pts et 1 victoire chacun -> 2 co-gagnants)
  await depot.finaliserPartie({
    gameId,
    joueursParCle,
    partie: {
      code: 'DUO222',
      date: new Date().toISOString(),
      joueurs: [
        { idMembre: 'j1', nom: 'DuoUn', type: 'compte', userId: u1.id, bot: false, total: 4, victoires: 1, etoilesTotal: 1, rang: 1 },
        { idMembre: 'j2', nom: 'DuoDeux', type: 'invite', guestSessionId: g2, bot: false, total: 4, victoires: 1, etoilesTotal: 4, rang: 1 },
      ],
    },
  });

  const [winners] = await pool.query('SELECT is_winner, final_rank FROM game_players WHERE game_id = ?', [gameId]);
  assert.equal(winners.length, 2);
  assert.ok(winners.every((w) => Number(w.is_winner) === 1 && Number(w.final_rank) === 1));

  const [elimEntry] = await pool.query(
    `SELECT star_points, finish_place, pawn_status FROM race_entries re
     INNER JOIN races r ON r.id = re.race_id
     WHERE r.game_id = ? AND re.character_id = 'centaure'`,
    [gameId]
  );
  assert.equal(elimEntry[0].pawn_status, 'eliminated');
  assert.equal(elimEntry[0].finish_place, null);
  assert.equal(Number(elimEntry[0].star_points), 0);

  // Abandon sans corrompre la BD ni publier au tableau d'honneur
  const partieAbandon = await depot.creerPartieEnCours({
    code: 'ABAND1',
    placesMax: 2,
    vitesseBots: 'normale',
    membres: [
      { id: 'j1', nom: 'DuoUn', type: 'compte', userId: u1.id, bot: false, hote: true },
      { id: 'j2', nom: 'Bot 1', type: 'bot', bot: true, hote: false },
    ],
  });
  await depot.abandonnerPartie({
    gameId: partieAbandon.gameId,
    joueursParCle: partieAbandon.joueursParCle,
    raison: 'host_left',
    detail: 'Hôte déconnecté',
  });
  const [[abandonedRow]] = await pool.query('SELECT status, end_reason FROM games WHERE id = ?', [
    partieAbandon.gameId,
  ]);
  assert.equal(abandonedRow.status, 'abandoned');
  assert.equal(abandonedRow.end_reason, 'host_left');
  const [[{ lbAbandon }]] = await pool.query(
    'SELECT COUNT(*) AS lbAbandon FROM leaderboard_entries WHERE game_id = ?',
    [partieAbandon.gameId]
  );
  assert.equal(Number(lbAbandon), 0);
});
