// Démarre le serveur, valide la connexion MySQL et applique les migrations si activées.

import { networkInterfaces } from 'node:os';
import { lireConfig } from './config/config.js';
import { creerPoolMysql, testerConnexionBd } from './config/database.js';
import { initialiserEtMigrerBd } from './database/executerMigrations.js';
import { DepotMySQL } from './adaptateurs/DepotMySQL.js';
import { ServiceAuth } from './services/auth/ServiceAuth.js';
import { ServiceInvite } from './services/auth/ServiceInvite.js';
import { BotTactique } from './services/bots/BotTactique.js';
import { creerApplication } from './application.js';

// Adresses IPv4 du PC sur le réseau.
function getIps() {
  return Object.values(networkInterfaces())
    .flat()
    .filter((adresse) => adresse && adresse.family === 'IPv4' && !adresse.internal)
    .map(({ address }) => address);
}

const config = lireConfig();
let pool = null;
let optionsApp = { config, strategieBot: new BotTactique(), typeBd: 'memoire' };

if (config.bd.active) {
  pool = creerPoolMysql(config.bd);
  try {
    await testerConnexionBd(pool);
    if (config.bd.autoMigrate) {
      const init = await initialiserEtMigrerBd(pool, { avecMigrations: true });
      const nbAppliquees = init.migrations?.appliquees.length ?? 0;
      if (nbAppliquees > 0) {
        console.log(`[bd] Migrations appliquées : ${init.migrations.appliquees.join(', ')}`);
      }
    }
    const etatBd = await testerConnexionBd(pool);
    console.log(
      `[bd] Connecté à MySQL (${etatBd.database} — ${etatBd.tables.length} tables, ${etatBd.characterCount ?? 0} personnages).`
    );

    optionsApp = {
      config,
      strategieBot: new BotTactique(),
      depot: new DepotMySQL(pool),
      serviceAuth: new ServiceAuth(pool, config.auth),
      serviceInvite: new ServiceInvite(pool, { ttlJours: config.auth.guestSessionTtlDays }),
      typeBd: 'mysql',
    };
  } catch (erreur) {
    console.error('[bd] Impossible de se connecter à MySQL au démarrage :', erreur.message);
    console.error('     Vérifie que MySQL est démarré (`docker compose up -d` à la racine du dépôt) ou démarre avec `DB_ENABLED=false`.');
    await pool.end().catch(() => {});
    process.exit(1);
  }
} else {
  console.log('[bd] Mode mémoire activé (DB_ENABLED=false).');
}

const application = creerApplication(optionsApp);
const port = await application.demarrer();

console.log(`Serveur d'Athlète Magique démarré sur le port ${port}.`);
console.log(`  Sur ce PC :        http://localhost:${port}`);
getIps().forEach((ip) => console.log(`  Sur le réseau :    http://${ip}:${port}`));

async function arreterProprement() {
  await application.enregistreur.attendreEnregistrements();
  await application.arreter();
  if (pool) await pool.end();
  process.exit(0);
}

process.on('SIGINT', arreterProprement);
process.on('SIGTERM', arreterProprement);
