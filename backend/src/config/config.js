// Réglages du serveur, de la base de données MySQL et de l'authentification.

import { fileURLToPath } from 'node:url';

const DOSSIER_FRONT = fileURLToPath(new URL('../../../frontend/dist', import.meta.url));

function chargerEnv() {
  try {
    process.loadEnvFile?.(fileURLToPath(new URL('../../.env', import.meta.url)));
  } catch {
    // pas de .env
  }
}

// « * » = toutes, sinon une liste séparée par des virgules.
function lireOrigines(texte) {
  if (!texte || texte.trim() === '*') return true;
  return texte.split(',').map((origine) => origine.trim()).filter(Boolean);
}

function lireBooleen(valeur, defaut) {
  if (valeur === undefined || valeur === null || valeur === '') return defaut;
  return ['1', 'true', 'oui', 'yes'].includes(String(valeur).trim().toLowerCase());
}

export function lireConfig(env = process.env) {
  if (env === process.env) chargerEnv();
  return {
    port: Number(env.PORT ?? 3001),
    hote: env.HOTE ?? '0.0.0.0', // 0.0.0.0 : les autres ordis du réseau peuvent se connecter
    originesPermises: lireOrigines(env.ORIGINES_PERMISES),
    delaiGrace: Number(env.DELAI_GRACE_MS ?? 3000),
    dossierInterface: env.DOSSIER_INTERFACE ?? DOSSIER_FRONT,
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
