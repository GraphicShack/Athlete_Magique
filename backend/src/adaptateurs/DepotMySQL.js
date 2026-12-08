// Dépôt MySQL transactionnel : parties, 3 courses, pions, journal, tableau d'honneur et historique.

import { DepotParties } from '../contrats/DepotParties.js';
import { executerDansTransaction } from '../config/database.js';
import { CODES_API as CODES, refuserApi as refuser } from '../services/erreurs/erreursAuthBd.js';

const TYPE_API_VERS_BD = {
  compte: 'account',
  account: 'account',
  invite: 'guest',
  guest: 'guest',
  bot: 'bot',
};

const TYPE_BD_VERS_API = {
  account: 'compte',
  guest: 'invite',
};

const ETAPES_VALIDES = new Set(['debut', 'lancer', 'deplacement', 'fin']);
const CAUSES_VALIDES = new Set(['de', 'pouvoir', 'case']);

function versDateSql(valeur) {
  const d = valeur ? new Date(valeur) : new Date();
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

function versIsoUtc(valeur) {
  if (!valeur) return null;
  const d = valeur instanceof Date ? valeur : new Date(valeur);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function normaliserTypeJoueurBd(joueur) {
  if (joueur.bot) return 'bot';
  return TYPE_API_VERS_BD[joueur.type] ?? 'guest';
}

function normaliserStatutPion(pion) {
  if (pion.etat === 'elimine') return 'eliminated';
  if (pion.place !== null && pion.place !== undefined) return 'finished';
  if (Number(pion.position ?? 0) >= 31) return 'finished';
  if (pion.etat === 'tombe') return 'tripped';
  return 'standing';
}

function extrairePawnSlot(idPion) {
  if (typeof idPion !== 'string') return 1;
  const match = /[-:](\d+)$/.exec(idPion);
  if (!match) return 1;
  const slot = Number(match[1]);
  return slot === 2 ? 2 : 1;
}

function extraireProprietairePion(idPion) {
  if (typeof idPion !== 'string') return String(idPion ?? '');
  return idPion.split(/[-:]/)[0];
}

function parseJsonSauf(valeur, repli) {
  if (valeur === null || valeur === undefined) return repli;
  if (typeof valeur !== 'string') return valeur;
  try {
    return JSON.parse(valeur);
  } catch {
    return repli;
  }
}

export class DepotMySQL extends DepotParties {
  #pool;

  constructor(pool) {
    super();
    this.#pool = pool;
  }

  /**
   * Crée la partie en cours (`games`) et ses participants (`game_players`) dans une transaction.
   */
  async creerPartieEnCours({
    code,
    placesMax = 4,
    vitesseBots = 'normale',
    membres = [],
    dateDebut = new Date(),
    strategieBot = 'tactique_v1',
  }) {
    return executerDansTransaction(this.#pool, async (connexion) => {
      const hote = membres.find((m) => m.hote);
      const hostUserId = hote && !hote.bot && hote.userId ? Number(hote.userId) : null;
      const dateSql = versDateSql(dateDebut);

      const [resJeu] = await connexion.query(
        `INSERT INTO games
           (room_code, host_user_id, status, max_players, bot_speed, total_races, current_race_number, started_at)
         VALUES (?, ?, 'in_progress', ?, ?, 3, 1, ?)`,
        [String(code).slice(0, 6), hostUserId, placesMax, vitesseBots, dateSql]
      );
      const gameId = Number(resJeu.insertId);

      const joueursParCle = new Map();
      for (let index = 0; index < membres.length; index += 1) {
        const membre = membres[index];
        const playerType = normaliserTypeJoueurBd(membre);
        const userId = playerType === 'account' && membre.userId ? Number(membre.userId) : null;
        const guestSessionId = playerType === 'guest' && membre.guestSessionId ? String(membre.guestSessionId) : null;

        const [resJoueur] = await connexion.query(
          `INSERT INTO game_players
             (game_id, user_id, player_type, display_name, guest_session_id, member_key, slot_number, is_host,
              replaced_by_bot, bot_strategy, total_points, star_points_total, first_place_count, is_winner, joined_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, FALSE, ?)`,
          [
            gameId,
            userId,
            playerType,
            String(membre.nom ?? 'Joueur').slice(0, 50),
            guestSessionId,
            String(membre.id ?? `j${index + 1}`).slice(0, 32),
            index + 1,
            Boolean(membre.hote),
            Boolean(membre.aAbandonne),
            membre.bot ? strategieBot : null,
            dateSql,
          ]
        );
        joueursParCle.set(membre.id ?? `j${index + 1}`, Number(resJoueur.insertId));
      }

      return { gameId, joueursParCle };
    });
  }

  /**
   * Sauvegarde une course terminée (`races`, `race_entries`, `race_events`) et met à jour les cumuls joueurs.
   */
  async enregistrerCourse({
    gameId,
    joueursParCle,
    numero,
    rockTiles = [],
    drawnCharacters = null,
    totalTurns = 0,
    endedByElimination = false,
    choix = [],
    pionsFinaux = [],
    journal = [],
    classementsMembres = [],
    dateDebut = new Date(),
    dateFin = new Date(),
  }) {
    return executerDansTransaction(this.#pool, async (connexion) => {
      const [resCourse] = await connexion.query(
        `INSERT INTO races
           (game_id, race_number, status, rock_tiles, drawn_characters, ended_by_elimination, total_turns, started_at, finished_at)
         VALUES (?, ?, 'finished', ?, ?, ?, ?, ?, ?)`,
        [
          gameId,
          numero,
          JSON.stringify(rockTiles),
          drawnCharacters ? JSON.stringify(drawnCharacters) : null,
          Boolean(endedByElimination),
          Math.max(0, Number(totalTurns) || 0),
          versDateSql(dateDebut),
          versDateSql(dateFin),
        ]
      );
      const raceId = Number(resCourse.insertId);

      const draftOrderParPion = new Map();
      choix.forEach((c, index) => {
        draftOrderParPion.set(c.idJoueur, index + 1);
      });

      const entryIdParPion = new Map();
      let winnerEntryId = null;

      for (let index = 0; index < pionsFinaux.length; index += 1) {
        const pion = pionsFinaux[index];
        const idMembre = pion.idMembre ?? pion.idJoueur ?? extraireProprietairePion(pion.id);
        const gamePlayerId = joueursParCle.get(idMembre);
        if (!gamePlayerId) continue;

        const pawnSlot = extrairePawnSlot(pion.id);
        const pawnNumber = Math.min(Math.max(Number(pion.numero ?? index + 1), 1), 4);
        const draftOrder = Math.min(Math.max(draftOrderParPion.get(pion.id) ?? index + 1, 1), 4);
        const turnOrder = Math.min(Math.max(index + 1, 1), 4);
        const finalPosition = Math.min(Math.max(Math.trunc(Number(pion.position ?? 0)), 0), 31);
        const pawnStatus = normaliserStatutPion(pion);
        const finishPlace = endedByElimination && pion.place === 2 ? null : (pion.place ?? null);
        const racePoints = Math.max(0, Number(pion.pointsCourse ?? 0));
        const starPoints = pawnStatus === 'eliminated' ? 0 : Math.max(0, Number(pion.etoiles ?? 0));

        const [resEntry] = await connexion.query(
          `INSERT INTO race_entries
             (race_id, game_player_id, character_id, pawn_slot, pawn_number, draft_order, turn_order,
              final_position, pawn_status, finish_place, race_points, star_points)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            raceId,
            gamePlayerId,
            pion.idPersonnage,
            pawnSlot,
            pawnNumber,
            draftOrder,
            turnOrder,
            finalPosition,
            pawnStatus,
            finishPlace,
            racePoints,
            starPoints,
          ]
        );
        const entryId = Number(resEntry.insertId);
        entryIdParPion.set(pion.id, entryId);
        if (finishPlace === 1) winnerEntryId = entryId;
      }

      if (winnerEntryId !== null) {
        await connexion.query('UPDATE races SET winner_entry_id = ? WHERE id = ?', [winnerEntryId, raceId]);
      }

      if (Array.isArray(journal) && journal.length > 0) {
        const valeursEvenements = journal.map((ev, index) => {
          const turnStep = ETAPES_VALIDES.has(ev.etape) ? ev.etape : null;
          const causeKind = ev.cause?.genre && CAUSES_VALIDES.has(ev.cause.genre) ? ev.cause.genre : null;
          const causeRef = ev.cause?.id ? String(ev.cause.id).slice(0, 32) : null;
          return [
            raceId,
            index + 1,
            Math.max(0, Number(ev.tour ?? 0)),
            turnStep,
            String(ev.type ?? 'INCONNU').slice(0, 40),
            ev.acteur ? (entryIdParPion.get(ev.acteur) ?? null) : null,
            ev.cible ? (entryIdParPion.get(ev.cible) ?? null) : null,
            causeKind,
            causeRef,
            ev.details ? JSON.stringify(ev.details) : null,
          ];
        });

        await connexion.query(
          `INSERT INTO race_events
             (race_id, sequence_number, turn_number, turn_step, event_type, actor_entry_id, target_entry_id,
              cause_kind, cause_ref, details)
           VALUES ?`,
          [valeursEvenements]
        );
      }

      await connexion.query('UPDATE games SET current_race_number = ? WHERE id = ?', [numero, gameId]);

      for (const membreScore of classementsMembres) {
        const gamePlayerId = joueursParCle.get(membreScore.idMembre);
        if (!gamePlayerId) continue;
        await connexion.query(
          `UPDATE game_players
           SET total_points = ?, first_place_count = ?, star_points_total = ?
           WHERE id = ?`,
          [
            Math.max(0, Number(membreScore.total ?? 0)),
            Math.max(0, Number(membreScore.victoires ?? 0)),
            Math.max(0, Number(membreScore.etoilesTotal ?? 0)),
            gamePlayerId,
          ]
        );
      }

      return { raceId, winnerEntryId };
    });
  }

  /**
   * Clôture une partie terminée (`status = 'finished'`) et publie les scores humains au tableau d'honneur.
   */
  async finaliserPartie({ gameId, joueursParCle, partie }) {
    return executerDansTransaction(this.#pool, async (connexion) => {
      const dateFin = versDateSql(partie.date);

      await connexion.query(
        `UPDATE games
         SET status = 'finished',
             end_reason = 'completed',
             current_race_number = total_races,
             finished_at = ?
         WHERE id = ?`,
        [dateFin, gameId]
      );

      for (const joueur of partie.joueurs ?? []) {
        const gamePlayerId = joueur.idMembre ? joueursParCle.get(joueur.idMembre) : null;
        if (!gamePlayerId) continue;

        const isWinner = Number(joueur.rang) === 1;
        await connexion.query(
          `UPDATE game_players
           SET total_points = ?,
               first_place_count = ?,
               star_points_total = COALESCE(?, star_points_total),
               final_rank = ?,
               is_winner = ?,
               replaced_by_bot = ?
           WHERE id = ?`,
          [
            Math.max(0, Number(joueur.total ?? 0)),
            Math.max(0, Number(joueur.victoires ?? 0)),
            joueur.etoilesTotal !== undefined ? Math.max(0, Number(joueur.etoilesTotal)) : null,
            joueur.rang ?? null,
            isWinner,
            Boolean(joueur.replacedByBot),
            gamePlayerId,
          ]
        );

        // Les bots ne sont jamais publiés au tableau d'honneur.
        if (joueur.bot) continue;

        const entryType = normaliserTypeJoueurBd(joueur);
        if (entryType !== 'account' && entryType !== 'guest') continue;

        const userId = entryType === 'account' && joueur.userId ? Number(joueur.userId) : null;
        const guestSessionId = entryType === 'guest' && joueur.guestSessionId ? String(joueur.guestSessionId) : null;

        await connexion.query(
          `INSERT INTO leaderboard_entries
             (game_id, game_player_id, user_id, guest_session_id, display_name, entry_type,
              score, first_place_count, is_manual_guest_submission, achieved_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, FALSE, ?)
           ON DUPLICATE KEY UPDATE
             display_name = VALUES(display_name),
             score = VALUES(score),
             first_place_count = VALUES(first_place_count),
             achieved_at = VALUES(achieved_at)`,
          [
            gameId,
            gamePlayerId,
            userId,
            guestSessionId,
            String(joueur.nom ?? 'Joueur').slice(0, 50),
            entryType,
            Math.max(0, Number(joueur.total ?? 0)),
            Math.max(0, Number(joueur.victoires ?? 0)),
            dateFin,
          ]
        );
      }

      return { gameId, status: 'finished' };
    });
  }

  /**
   * Implémentation du contrat `DepotParties.enregistrerPartie(partie)` (usage autonome ou tests).
   */
  async enregistrerPartie(partie) {
    const joueurs = partie.joueurs ?? [];
    const aUnHoteExplicite = joueurs.some((j) => j.hote === true);
    const indexHoteFallback = joueurs.findIndex((j) => !j.bot);
    const indexHote = indexHoteFallback >= 0 ? indexHoteFallback : 0;

    const membres = joueurs.map((j, index) => ({
      id: j.idMembre ?? `j${index + 1}`,
      nom: j.nom,
      type: j.type,
      bot: Boolean(j.bot),
      hote: aUnHoteExplicite ? Boolean(j.hote) : index === indexHote,
      userId: j.userId ?? null,
      guestSessionId: j.guestSessionId ?? null,
      aAbandonne: Boolean(j.replacedByBot),
    }));

    const { gameId, joueursParCle } = await this.creerPartieEnCours({
      code: partie.code ?? 'LOCAL0',
      placesMax: Math.min(Math.max(membres.length, 2), 4),
      vitesseBots: partie.vitesseBots ?? 'normale',
      membres,
      dateDebut: partie.dateDebut ?? partie.date,
    });

    const joueursAvecCle = joueurs.map((j, index) => ({
      ...j,
      idMembre: j.idMembre ?? `j${index + 1}`,
    }));

    return this.finaliserPartie({
      gameId,
      joueursParCle,
      partie: { ...partie, joueurs: joueursAvecCle },
    });
  }

  /**
   * Marque une partie abandonnée (forfait, annulation, départ de l'hôte) sans corrompre la BD.
   */
  async abandonnerPartie({
    gameId,
    raison = 'cancelled',
    detail = null,
    dateFin = new Date(),
    membres = [],
    joueursParCle = new Map(),
  }) {
    const raisonsValides = new Set(['completed', 'forfeit', 'cancelled', 'host_left']);
    const endReason = raisonsValides.has(raison) ? raison : 'cancelled';
    const dateSql = versDateSql(dateFin);

    return executerDansTransaction(this.#pool, async (connexion) => {
      await connexion.query(
        `UPDATE games
         SET status = 'abandoned',
             end_reason = ?,
             abandoned_at = ?,
             abandoned_reason_detail = ?,
             finished_at = COALESCE(finished_at, ?)
         WHERE id = ? AND status IN ('waiting', 'in_progress')`,
        [endReason, dateSql, detail ? String(detail).slice(0, 120) : null, dateSql, gameId]
      );

      await connexion.query(
        `UPDATE races
         SET status = 'abandoned',
             finished_at = COALESCE(finished_at, ?)
         WHERE game_id = ? AND status IN ('selection', 'in_progress')`,
        [dateSql, gameId]
      );

      for (const membre of membres) {
        const gamePlayerId = joueursParCle.get(membre.id);
        if (!gamePlayerId) continue;
        if (membre.aAbandonne) {
          await connexion.query(
            `UPDATE game_players
             SET replaced_by_bot = TRUE, left_at = COALESCE(left_at, ?)
             WHERE id = ?`,
            [dateSql, gamePlayerId]
          );
        }
      }

      return { gameId, status: 'abandoned', endReason };
    });
  }

  async marquerRemplaceParBot({ gameId, memberKey, dateDepart = new Date() }) {
    await this.#pool.query(
      `UPDATE game_players
       SET replaced_by_bot = TRUE,
           left_at = COALESCE(left_at, ?)
       WHERE game_id = ? AND member_key = ?`,
      [versDateSql(dateDepart), gameId, memberKey]
    );
  }

  /**
   * Lit le tableau d'honneur filtré (`tous`, `comptes`, `invites`).
   */
  async meilleursScores(filtre = 'tous') {
    const clauses = [];
    const params = [];

    if (filtre === 'comptes') {
      clauses.push('entry_type = ?');
      params.push('account');
    } else if (filtre === 'invites') {
      clauses.push('entry_type = ?');
      params.push('guest');
    }

    const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const [lignes] = await this.#pool.query(
      `SELECT id, game_id, user_id, guest_session_id, display_name, entry_type, score, first_place_count, achieved_at
       FROM leaderboard_entries
       ${whereSql}
       ORDER BY score DESC, first_place_count DESC, achieved_at DESC, id ASC
       LIMIT 100`,
      params
    );

    return lignes.map((ligne) => ({
      id: Number(ligne.id),
      gameId: ligne.game_id ? Number(ligne.game_id) : null,
      pseudo: ligne.display_name,
      type: TYPE_BD_VERS_API[ligne.entry_type] ?? 'invite',
      score: Number(ligne.score),
      victoires: Number(ligne.first_place_count),
      date: versIsoUtc(ligne.achieved_at),
      userId: ligne.user_id ? Number(ligne.user_id) : null,
      guestSessionId: ligne.guest_session_id ?? null,
    }));
  }

  /**
   * Enregistre ou met à jour explicitement le score vérifié d'un invité en fin de partie.
   */
  async enregistrerScoreInvite({ guestSessionId, gameId = null, pseudo = null }) {
    if (!guestSessionId) {
      refuser(CODES.NON_AUTHENTIFIE, 'Session invité requise pour enregistrer le score.');
    }

    return executerDansTransaction(this.#pool, async (connexion) => {
      const params = [guestSessionId];
      let filtreJeu = '';
      if (gameId !== null && gameId !== undefined) {
        filtreJeu = 'AND g.id = ?';
        params.push(Number(gameId));
      }

      const [lignes] = await connexion.query(
        `SELECT gp.id AS game_player_id, gp.game_id, gp.display_name, gp.total_points, gp.first_place_count, g.finished_at
         FROM game_players gp
         INNER JOIN games g ON g.id = gp.game_id
         WHERE gp.player_type = 'guest'
           AND gp.guest_session_id = ?
           AND g.status = 'finished'
           ${filtreJeu}
         ORDER BY g.finished_at DESC, g.id DESC
         LIMIT 1`,
        params
      );

      if (lignes.length === 0) {
        refuser(CODES.INTROUVABLE, 'Aucune partie terminée trouvée pour cette session invité.');
      }

      const gp = lignes[0];
      const pseudoFinal =
        typeof pseudo === 'string' && pseudo.trim().length > 0 ? pseudo.trim().slice(0, 20) : gp.display_name;

      if (pseudoFinal !== gp.display_name) {
        await connexion.query('UPDATE game_players SET display_name = ? WHERE id = ?', [
          pseudoFinal,
          gp.game_player_id,
        ]);
      }

      const dateSql = versDateSql(gp.finished_at);
      await connexion.query(
        `INSERT INTO leaderboard_entries
           (game_id, game_player_id, user_id, guest_session_id, display_name, entry_type,
            score, first_place_count, is_manual_guest_submission, achieved_at)
         VALUES (?, ?, NULL, ?, ?, 'guest', ?, ?, TRUE, ?)
         ON DUPLICATE KEY UPDATE
           display_name = VALUES(display_name),
           is_manual_guest_submission = TRUE,
           score = VALUES(score),
           first_place_count = VALUES(first_place_count)`,
        [
          gp.game_id,
          gp.game_player_id,
          guestSessionId,
          pseudoFinal,
          gp.total_points,
          gp.first_place_count,
          dateSql,
        ]
      );

      const [[entree]] = await connexion.query(
        `SELECT id, game_id, display_name, entry_type, score, first_place_count, achieved_at
         FROM leaderboard_entries
         WHERE game_player_id = ?
         LIMIT 1`,
        [gp.game_player_id]
      );

      return {
        id: Number(entree.id),
        gameId: Number(entree.game_id),
        pseudo: entree.display_name,
        type: 'invite',
        score: Number(entree.score),
        victoires: Number(entree.first_place_count),
        date: versIsoUtc(entree.achieved_at),
        vous: true,
      };
    });
  }

  /**
   * Retourne l'historique des parties d'un utilisateur connecté (paginé).
   */
  async historiqueUtilisateur(userId, { limite = 20, decalage = 0 } = {}) {
    const limitSafe = Math.min(Math.max(Number(limite) || 20, 1), 100);
    const offsetSafe = Math.max(Number(decalage) || 0, 0);

    const [[{ total }]] = await this.#pool.query(
      `SELECT COUNT(DISTINCT g.id) AS total
       FROM games g
       INNER JOIN game_players gp ON gp.game_id = g.id
       WHERE gp.user_id = ?`,
      [userId]
    );

    const [jeux] = await this.#pool.query(
      `SELECT DISTINCT g.id, g.room_code, g.status, g.max_players, g.bot_speed, g.total_races,
              g.current_race_number, g.end_reason, g.created_at, g.started_at, g.finished_at,
              moi.total_points AS mon_score, moi.first_place_count AS mes_victoires,
              moi.final_rank AS mon_rang, moi.is_winner AS jai_gagne
       FROM games g
       INNER JOIN game_players moi ON moi.game_id = g.id AND moi.user_id = ?
       ORDER BY COALESCE(g.finished_at, g.created_at) DESC, g.id DESC
       LIMIT ? OFFSET ?`,
      [userId, limitSafe, offsetSafe]
    );

    if (jeux.length === 0) {
      return { total: Number(total), parties: [] };
    }

    const idsJeux = jeux.map((j) => Number(j.id));
    const [participants] = await this.#pool.query(
      `SELECT id, game_id, user_id, player_type, display_name, slot_number, is_host,
              replaced_by_bot, total_points, star_points_total, first_place_count, final_rank, is_winner
       FROM game_players
       WHERE game_id IN (?)
       ORDER BY game_id ASC, slot_number ASC`,
      [idsJeux]
    );

    const [courses] = await this.#pool.query(
      `SELECT id, game_id, race_number, status, rock_tiles, ended_by_elimination, total_turns, finished_at
       FROM races
       WHERE game_id IN (?)
       ORDER BY game_id ASC, race_number ASC`,
      [idsJeux]
    );

    const parJeuJoueurs = new Map();
    for (const p of participants) {
      const gid = Number(p.game_id);
      if (!parJeuJoueurs.has(gid)) parJeuJoueurs.set(gid, []);
      parJeuJoueurs.get(gid).push({
        id: Number(p.id),
        pseudo: p.display_name,
        type: p.player_type === 'bot' ? 'bot' : (TYPE_BD_VERS_API[p.player_type] ?? 'invite'),
        bot: p.player_type === 'bot',
        hote: Boolean(p.is_host),
        remplaceParBot: Boolean(p.replaced_by_bot),
        points: Number(p.total_points),
        etoiles: Number(p.star_points_total ?? 0),
        victoires: Number(p.first_place_count),
        rang: p.final_rank !== null ? Number(p.final_rank) : null,
        gagnant: Boolean(p.is_winner),
        vous: p.user_id !== null && Number(p.user_id) === Number(userId),
      });
    }

    const parJeuCourses = new Map();
    for (const c of courses) {
      const gid = Number(c.game_id);
      if (!parJeuCourses.has(gid)) parJeuCourses.set(gid, []);
      parJeuCourses.get(gid).push({
        id: Number(c.id),
        numero: Number(c.race_number),
        statut: c.status,
        rochers: parseJsonSauf(c.rock_tiles, []),
        finParElimination: Boolean(c.ended_by_elimination),
        tours: Number(c.total_turns),
        termineeLe: versIsoUtc(c.finished_at),
      });
    }

    return {
      total: Number(total),
      parties: jeux.map((j) => {
        const gid = Number(j.id);
        return {
          id: gid,
          code: j.room_code,
          statut: j.status,
          raisonFin: j.end_reason,
          placesMax: Number(j.max_players),
          vitesseBots: j.bot_speed,
          nombreCourses: Number(j.total_races),
          courseCourante: Number(j.current_race_number),
          creeeLe: versIsoUtc(j.created_at),
          demarreeLe: versIsoUtc(j.started_at),
          termineeLe: versIsoUtc(j.finished_at),
          monScore: Number(j.mon_score),
          mesVictoires: Number(j.mes_victoires),
          monRang: j.mon_rang !== null ? Number(j.mon_rang) : null,
          gagnant: Boolean(j.jai_gagne),
          joueurs: parJeuJoueurs.get(gid) ?? [],
          courses: parJeuCourses.get(gid) ?? [],
        };
      }),
    };
  }

  /**
   * Retourne le détail complet d'une partie (courses, pions, personnages et journal) pour un utilisateur participant.
   */
  async detailPartieUtilisateur(userId, gameId) {
    const gid = Number(gameId);
    if (!Number.isInteger(gid) || gid <= 0) {
      refuser(CODES.DONNEES_INVALIDES, 'Identifiant de partie invalide.');
    }

    const [jeux] = await this.#pool.query(
      `SELECT g.id, g.room_code, g.status, g.max_players, g.bot_speed, g.total_races,
              g.current_race_number, g.end_reason, g.created_at, g.started_at, g.finished_at
       FROM games g
       INNER JOIN game_players moi ON moi.game_id = g.id AND moi.user_id = ?
       WHERE g.id = ?
       LIMIT 1`,
      [userId, gid]
    );
    if (jeux.length === 0) {
      refuser(CODES.INTROUVABLE, 'Partie introuvable dans votre historique.');
    }
    const jeu = jeux[0];

    const [participants] = await this.#pool.query(
      `SELECT id, user_id, player_type, display_name, slot_number, is_host, replaced_by_bot,
              total_points, star_points_total, first_place_count, final_rank, is_winner
       FROM game_players
       WHERE game_id = ?
       ORDER BY slot_number ASC`,
      [gid]
    );

    const [courses] = await this.#pool.query(
      `SELECT id, race_number, status, rock_tiles, drawn_characters, ended_by_elimination, total_turns,
              winner_entry_id, started_at, finished_at
       FROM races
       WHERE game_id = ?
       ORDER BY race_number ASC`,
      [gid]
    );

    const idsCourses = courses.map((c) => Number(c.id));
    let entries = [];
    let events = [];

    if (idsCourses.length > 0) {
      [entries] = await this.#pool.query(
        `SELECT re.id, re.race_id, re.game_player_id, re.character_id, c.name AS character_name,
                re.pawn_slot, re.pawn_number, re.draft_order, re.turn_order, re.final_position,
                re.pawn_status, re.finish_place, re.race_points, re.star_points
         FROM race_entries re
         INNER JOIN characters c ON c.id = re.character_id
         WHERE re.race_id IN (?)
         ORDER BY re.race_id ASC, re.turn_order ASC`,
        [idsCourses]
      );

      [events] = await this.#pool.query(
        `SELECT id, race_id, sequence_number, turn_number, turn_step, event_type,
                actor_entry_id, target_entry_id, cause_kind, cause_ref, details
         FROM race_events
         WHERE race_id IN (?)
         ORDER BY race_id ASC, sequence_number ASC`,
        [idsCourses]
      );
    }

    const entriesParCourse = new Map();
    for (const e of entries) {
      const rid = Number(e.race_id);
      if (!entriesParCourse.has(rid)) entriesParCourse.set(rid, []);
      entriesParCourse.get(rid).push({
        id: Number(e.id),
        gamePlayerId: Number(e.game_player_id),
        idPersonnage: e.character_id,
        nomPersonnage: e.character_name,
        pawnSlot: Number(e.pawn_slot),
        numero: Number(e.pawn_number),
        ordreChoix: Number(e.draft_order),
        ordreTour: Number(e.turn_order),
        positionFinale: Number(e.final_position),
        statut: e.pawn_status,
        place: e.finish_place !== null ? Number(e.finish_place) : null,
        pointsCourse: Number(e.race_points),
        etoiles: Number(e.star_points),
      });
    }

    const eventsParCourse = new Map();
    for (const ev of events) {
      const rid = Number(ev.race_id);
      if (!eventsParCourse.has(rid)) eventsParCourse.set(rid, []);
      eventsParCourse.get(rid).push({
        sequence: Number(ev.sequence_number),
        tour: Number(ev.turn_number),
        etape: ev.turn_step,
        type: ev.event_type,
        acteurEntryId: ev.actor_entry_id ? Number(ev.actor_entry_id) : null,
        cibleEntryId: ev.target_entry_id ? Number(ev.target_entry_id) : null,
        cause: ev.cause_kind ? { genre: ev.cause_kind, id: ev.cause_ref } : null,
        details: parseJsonSauf(ev.details, {}),
      });
    }

    return {
      id: gid,
      code: jeu.room_code,
      statut: jeu.status,
      raisonFin: jeu.end_reason,
      placesMax: Number(jeu.max_players),
      vitesseBots: jeu.bot_speed,
      nombreCourses: Number(jeu.total_races),
      creeeLe: versIsoUtc(jeu.created_at),
      demarreeLe: versIsoUtc(jeu.started_at),
      termineeLe: versIsoUtc(jeu.finished_at),
      joueurs: participants.map((p) => ({
        id: Number(p.id),
        pseudo: p.display_name,
        type: p.player_type === 'bot' ? 'bot' : (TYPE_BD_VERS_API[p.player_type] ?? 'invite'),
        bot: p.player_type === 'bot',
        hote: Boolean(p.is_host),
        remplaceParBot: Boolean(p.replaced_by_bot),
        points: Number(p.total_points),
        etoiles: Number(p.star_points_total ?? 0),
        victoires: Number(p.first_place_count),
        rang: p.final_rank !== null ? Number(p.final_rank) : null,
        gagnant: Boolean(p.is_winner),
        vous: p.user_id !== null && Number(p.user_id) === Number(userId),
      })),
      courses: courses.map((c) => {
        const rid = Number(c.id);
        return {
          id: rid,
          numero: Number(c.race_number),
          statut: c.status,
          rochers: parseJsonSauf(c.rock_tiles, []),
          personnagesTires: parseJsonSauf(c.drawn_characters, []),
          finParElimination: Boolean(c.ended_by_elimination),
          tours: Number(c.total_turns),
          demarreeLe: versIsoUtc(c.started_at),
          termineeLe: versIsoUtc(c.finished_at),
          pions: entriesParCourse.get(rid) ?? [],
          evenements: eventsParCourse.get(rid) ?? [],
        };
      }),
    };
  }
}
