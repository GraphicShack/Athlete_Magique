// Script CLI : applique uniquement les migrations incrémentales (npm run db:migrate).

import { lireConfigBd } from '../config/configBd.js';
import { creerPoolMysql, testerConnexionBd } from '../config/database.js';
import { executerMigrations } from './executerMigrations.js';

const config = lireConfigBd();
const pool = creerPoolMysql(config.bd);

try {
  await testerConnexionBd(pool);
  const resultat = await executerMigrations(pool);
  console.log(
    `[db:migrate] Terminé : ${resultat.appliquees.length} appliquée(s), ${resultat.ignorees.length} déjà à jour.`
  );
  if (resultat.appliquees.length > 0) {
    console.log('  Appliquées :', resultat.appliquees.join(', '));
  }
} catch (erreur) {
  console.error('[db:migrate] Échec des migrations :', erreur.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
