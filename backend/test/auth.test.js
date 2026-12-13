// Tests unitaires des validateurs, de l'authentification en mémoire et du découpage SQL.

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  ServiceAuthMemoire,
  validerCourriel,
  validerMotDePasse,
  validerPseudoCompte,
} from '../src/services/auth/ServiceAuth.js';
import {
  nettoyerIdSessionInvite,
  nettoyerPseudoInvite,
} from '../src/services/auth/ServiceInvite.js';
import { decouperInstructionsSql } from '../src/database/executerMigrations.js';

test('validateurs Auth & Invité : formats, normalisation et limites', () => {
  assert.equal(validerPseudoCompte('  Champion  '), 'Champion');
  assert.throws(() => validerPseudoCompte('A'), { code: 'DONNEES_INVALIDES' });
  assert.throws(() => validerPseudoCompte('A'.repeat(21)), { code: 'DONNEES_INVALIDES' });

  assert.equal(validerCourriel('  Alice@Example.COM '), 'alice@example.com');
  assert.throws(() => validerCourriel('pas-un-email'), { code: 'DONNEES_INVALIDES' });

  assert.equal(validerMotDePasse('Secret123'), 'Secret123');
  assert.throws(() => validerMotDePasse('court'), { code: 'DONNEES_INVALIDES' });

  assert.equal(nettoyerPseudoInvite('   '), 'Invité');
  assert.equal(nettoyerPseudoInvite('  Rapide  '), 'Rapide');
  assert.equal(nettoyerPseudoInvite('X'.repeat(30)).length, 20);
  assert.equal(nettoyerIdSessionInvite('abc'), null);
  assert.equal(nettoyerIdSessionInvite('guest-12345678'), 'guest-12345678');
});

test('ServiceAuthMemoire : inscription, doublon (409), connexion, profil et révocation JWT', async () => {
  const auth = new ServiceAuthMemoire({ jwtSecret: 'secret_memoire' });
  const ins = await auth.inscrire({ pseudo: 'Clara', courriel: 'clara@mail.com', motDePasse: 'MotDePasse99' });
  assert.ok(ins.jeton);
  assert.equal(ins.utilisateur.pseudo, 'Clara');

  await assert.rejects(
    () => auth.inscrire({ pseudo: 'Autre', courriel: 'CLARA@mail.com', motDePasse: 'MotDePasse99' }),
    { code: 'CONFLIT', statutHttp: 409 }
  );
  await assert.rejects(
    () => auth.inscrire({ pseudo: 'clara', courriel: 'autre@mail.com', motDePasse: 'MotDePasse99' }),
    { code: 'CONFLIT', statutHttp: 409 }
  );

  await assert.rejects(
    () => auth.connecter({ courriel: 'clara@mail.com', motDePasse: 'Mauvais' }),
    { code: 'IDENTIFIANTS_INVALIDES', statutHttp: 401 }
  );

  const con = await auth.connecter({ courriel: 'clara@mail.com', motDePasse: 'MotDePasse99' });
  const verif = await auth.verifierJeton(con.jeton);
  assert.equal(verif.userId, ins.id);
  const profil = await auth.obtenirProfil(verif.userId);
  assert.equal(profil.courriel, 'clara@mail.com');

  await auth.deconnecter(con.jeton);
  await assert.rejects(() => auth.verifierJeton(con.jeton), { code: 'NON_AUTHENTIFIE', statutHttp: 401 });
});

test('decouperInstructionsSql : ignore commentaires et préserve les points-virgules dans les chaînes', () => {
  const sql = `
    -- Commentaire avec ; à ignorer
    CREATE TABLE t (a VARCHAR(50));
    INSERT INTO t (a) VALUES ('bonjour; le monde');
    INSERT INTO t (a) VALUES ('l''athlète ; magique');
  `;
  const instructions = decouperInstructionsSql(sql);
  assert.equal(instructions.length, 3);
  assert.match(instructions[1], /'bonjour; le monde'/);
  assert.match(instructions[2], /'l''athlète ; magique'/);
});
