// Gestion du pool de connexions MySQL 8.0 et des transactions SQL.

import mysql from 'mysql2/promise';

/**
 * Crée un pool de connexions MySQL configuré en UTF-8 (utf8mb4) et UTC.
 */
export function creerPoolMysql(configBd) {
  return mysql.createPool({
    host: configBd.host,
    port: configBd.port,
    user: configBd.user,
    password: configBd.password,
    database: configBd.database,
    waitForConnections: true,
    connectionLimit: configBd.connectionLimit ?? 10,
    queueLimit: 0,
    timezone: 'Z',
    charset: 'utf8mb4',
    allowPublicKeyRetrieval: true,
    namedPlaceholders: false,
  });
}

/**
 * Vérifie la connectivité MySQL et le nombre de tables/personnages présents.
 */
export async function testerConnexionBd(pool) {
  await pool.query('SELECT 1 AS ok');
  const [[dbRow]] = await pool.query('SELECT DATABASE() AS nomBd');
  const [tables] = await pool.query('SHOW TABLES');
  const nomsTables = tables.map((ligne) => Object.values(ligne)[0]);

  let characterCount = null;
  if (nomsTables.includes('characters')) {
    const [[charRow]] = await pool.query('SELECT COUNT(*) AS total FROM characters');
    characterCount = Number(charRow.total);
  }

  return {
    ok: true,
    database: dbRow.nomBd,
    tables: nomsTables,
    characterCount,
  };
}

/**
 * Exécute un bloc asynchrone à l'intérieur d'une transaction SQL atomique.
 */
export async function executerDansTransaction(pool, travail) {
  const connexion = await pool.getConnection();
  try {
    await connexion.beginTransaction();
    const resultat = await travail(connexion);
    await connexion.commit();
    return resultat;
  } catch (erreur) {
    try {
      await connexion.rollback();
    } catch {
      // Ignore une erreur de rollback si la connexion est déjà fermée.
    }
    throw erreur;
  } finally {
    connexion.release();
  }
}
