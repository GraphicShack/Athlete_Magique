// Script CLI : initialise le schéma 01_schema.sql, le seed 01_characters.sql et (avec --avec-migrations) les migrations.

import { lireConfigBd } from '../config/configBd.js';
import { creerPoolMysql, testerConnexionBd } from '../config/database.js';
import { initialiserEtMigrerBd } from './executerMigrations.js';

const avecMigrations = process.argv.includes('--avec-migrations');
const config = lireConfigBd();
const pool = creerPoolMysql(config.bd);

try {
  const resultat = await initialiserEtMigrerBd(pool, { avecMigrations });
  const etat = await testerConnexionBd(pool);
  console.log(
    `[db:init] Base « ${etat.database} » prête : ${etat.tables.length} tables, ${etat.characterCount} personnages.`
  );
  if (resultat.migrations) {
    console.log(
      `[db:init] Migrations : ${resultat.migrations.appliquees.length} appliquée(s), ${resultat.migrations.ignorees.length} déjà à jour.`
    );
  }
} catch (erreur) {
  console.error('[db:init] Échec de l’initialisation BD :', erreur.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
