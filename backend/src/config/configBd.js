// Configuration autonome de la base de données MySQL et de l'authentification (backend/.env).

import { fileURLToPath } from 'node:url';

function chargerEnv() {
  try {
    process.loadEnvFile?.(fileURLToPath(new URL('../../.env', import.meta.url)));
  } catch {
    // pas de .env
  }
}

function lireBooleen(valeur, defaut) {
  if (valeur === undefined || valeur === null || valeur === '') return defaut;
  return ['1', 'true', 'oui', 'yes'].includes(String(valeur).trim().toLowerCase());
}

export function lireConfigBd(env = process.env) {
  if (env === process.env) chargerEnv();
  return {
    bd: {
      active: lireBooleen(env.DB_ENABLED, true),
      host: env.DB_HOST ?? '127.0.0.1',
      port: Number(env.DB_PORT ?? 3306),
      user: env.DB_USER ?? 'athlete_user',
      password: env.DB_PASSWORD ?? 'athlete_local_pass',
      database: env.DB_NAME ?? 'athlete_magique',
      connectionLimit: Number(env.DB_CONNECTION_LIMIT ?? 10),
      autoMigrate: lireBooleen(env.DB_AUTO_MIGRATE, true),
    },
    auth: {
      jwtSecret: env.JWT_SECRET ?? 'athlete_magique_dev_local_secret_a_changer',
      jwtExpiresIn: env.JWT_EXPIRES_IN ?? '7d',
      guestSessionTtlDays: Number(env.GUEST_SESSION_TTL_DAYS ?? 30),
    },
  };
}
