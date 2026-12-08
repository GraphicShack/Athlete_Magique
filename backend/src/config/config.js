// Réglages du serveur, de la base de données MySQL et de l'authentification (backend/.env).

import { fileURLToPath } from 'node:url';
import { lireConfigBd } from './configBd.js';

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

export function lireConfig(env = process.env) {
  if (env === process.env) chargerEnv();
  return {
    port: Number(env.PORT ?? 3001),
    hote: env.HOTE ?? '0.0.0.0', // 0.0.0.0 : les autres ordis du réseau peuvent se connecter
    originesPermises: lireOrigines(env.ORIGINES_PERMISES),
    delaiGrace: Number(env.DELAI_GRACE_MS ?? 3000),
    dossierInterface: env.DOSSIER_INTERFACE ?? DOSSIER_FRONT,
    ...lireConfigBd(env),
  };
}
