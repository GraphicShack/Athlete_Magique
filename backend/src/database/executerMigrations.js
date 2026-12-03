// Exécuteur d'initialisation SQL (schéma/seed) et de migrations incrémentales MySQL 8.0.

import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { executerDansTransaction } from '../config/database.js';

export const DOSSIER_DATABASE = fileURLToPath(new URL('../../../database', import.meta.url));
export const DOSSIER_MIGRATIONS = join(DOSSIER_DATABASE, 'migrations');
export const CHEMIN_SCHEMA = join(DOSSIER_DATABASE, 'schema', '01_schema.sql');
export const CHEMIN_SEED_PERSONNAGES = join(DOSSIER_DATABASE, 'seeds', '01_characters.sql');

/**
 * Nettoie les commentaires SQL (-- ...) et découpe un script en instructions individuelles.
 * Gère les chaînes simples/doubles pour ne pas couper sur un « ; » littéral.
 */
export function decouperInstructionsSql(sql) {
  const sansCommentaires = sql
    .split(/\r?\n/)
    .filter((ligne) => !ligne.trimStart().startsWith('--'))
    .join('\n');

  const instructions = [];
  let courant = '';
  let quote = null;

  for (let i = 0; i < sansCommentaires.length; i += 1) {
    const ch = sansCommentaires[i];
    const precedent = i > 0 ? sansCommentaires[i - 1] : '';

    if (quote) {
      courant += ch;
      if (ch === quote && precedent !== '\\') {
        if (sansCommentaires[i + 1] === quote) {
          courant += sansCommentaires[i + 1];
          i += 1;
        } else {
          quote = null;
        }
      }
      continue;
    }

    if (ch === '\'' || ch === '"') {
      quote = ch;
      courant += ch;
      continue;
    }

    if (ch === ';') {
      const nettoye = courant.trim();
      if (nettoye.length > 0) instructions.push(nettoye);
      courant = '';
      continue;
    }

    courant += ch;
  }

  const reste = courant.trim();
  if (reste.length > 0) instructions.push(reste);
  return instructions;
}

/**
 * Exécute un fichier SQL complet via les instructions découpées.
 */
export async function executerScriptSql(connexionOuPool, cheminFichier) {
  const contenu = await readFile(cheminFichier, 'utf8');
  const instructions = decouperInstructionsSql(contenu);
  for (const sql of instructions) {
    await connexionOuPool.query(sql);
  }
  return instructions.length;
}

function extraireInfoMigration(nomFichier) {
  const correspondance = /^(\d+)_(.+)\.sql$/.exec(nomFichier);
  if (!correspondance) return null;
  return {
    version: correspondance[1],
    name: correspondance[2],
    fileName: nomFichier,
  };
}

/**
 * Applique de façon idempotente toutes les migrations SQL du dossier `database/migrations/`.
 */
export async function executerMigrations(pool, { dossierMigrations = DOSSIER_MIGRATIONS } = {}) {
  const entrees = await readdir(dossierMigrations, { withFileTypes: true });
  const fichiers = entrees
    .filter((entree) => entree.isFile() && entree.name.endsWith('.sql'))
    .map((entree) => extraireInfoMigration(entree.name))
    .filter(Boolean)
    .sort((a, b) => a.fileName.localeCompare(b.fileName, 'en'));

  if (fichiers.length === 0) {
    return { appliquees: [], ignorees: [], total: 0 };
  }

  const migrationTable = fichiers.find((f) => f.version === '001');
  if (migrationTable) {
    await executerScriptSql(pool, join(dossierMigrations, migrationTable.fileName));
  } else {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version VARCHAR(64) NOT NULL,
        name VARCHAR(120) NOT NULL,
        checksum CHAR(64) NOT NULL,
        applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (version)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  const [dejaAppliquees] = await pool.query('SELECT version, name, checksum FROM schema_migrations');
  const parVersion = new Map(dejaAppliquees.map((row) => [row.version, row]));

  const appliquees = [];
  const ignorees = [];

  for (const fichier of fichiers) {
    const chemin = join(dossierMigrations, fichier.fileName);
    const contenu = await readFile(chemin, 'utf8');
    const checksum = createHash('sha256').update(contenu, 'utf8').digest('hex');
    const existante = parVersion.get(fichier.version);

    if (existante) {
      if (existante.checksum !== checksum) {
        throw new Error(
          `La migration ${fichier.fileName} a été modifiée après son application (checksum attendu ${existante.checksum}, reçu ${checksum}).`
        );
      }
      ignorees.push(fichier.fileName);
      continue;
    }

    const instructions = decouperInstructionsSql(contenu);
    await executerDansTransaction(pool, async (connexion) => {
      for (const sql of instructions) {
        await connexion.query(sql);
      }
      await connexion.query(
        'INSERT INTO schema_migrations (version, name, checksum) VALUES (?, ?, ?)',
        [fichier.version, fichier.name, checksum]
      );
    });

    appliquees.push(fichier.fileName);
  }

  return { appliquees, ignorees, total: fichiers.length };
}

/**
 * Initialise le schéma de base et les 10 personnages officiels (idempotent), puis applique les migrations.
 */
export async function initialiserEtMigrerBd(
  pool,
  {
    cheminSchema = CHEMIN_SCHEMA,
    cheminSeed = CHEMIN_SEED_PERSONNAGES,
    dossierMigrations = DOSSIER_MIGRATIONS,
    avecMigrations = true,
  } = {}
) {
  await executerScriptSql(pool, cheminSchema);
  await executerScriptSql(pool, cheminSeed);
  const migrations = avecMigrations ? await executerMigrations(pool, { dossierMigrations }) : null;
  return { schema: true, seed: true, migrations };
}
