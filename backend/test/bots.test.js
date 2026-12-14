// Tests : module BotTactique (sélection, 10 pouvoirs, vitesse des bots, IDs game-engine).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { StrategieBot } from '../src/contrats/StrategieBot.js';
import { BotTactique } from '../src/services/bots/BotTactique.js';
import { PAUSES_BOTS } from '../src/services/regles/cadence.js';

const bot = new BotTactique({ tirer: () => 0 });

test('BotTactique respecte le contrat StrategieBot', () => {
  assert.ok(bot instanceof StrategieBot);
  assert.equal(bot.nom, 'tactique_v1');
});

test('sélection de personnage : choisit dans personnagesLibres et gère le mode 2 joueurs (- et :)', () => {
  const choix1 = bot.choisirPersonnage({
    idPion: 'j1-1',
    personnagesLibres: ['banana', 'lievre', 'bouche'],
    choixActuels: [],
    numeroCourse: 1,
  });
  assert.equal(choix1, 'lievre');

  // Synergie avec bouche déjà pris par le 1er pion du même joueur : hypnotiste/partyanimal.
  const choix2 = bot.choisirPersonnage({
    idPion: 'j1-2',
    personnagesLibres: ['banana', 'hypnotiste', 'centaure'],
    choixActuels: [{ idJoueur: 'j1-1', idPersonnage: 'bouche' }],
    numeroCourse: 1,
  });
  assert.equal(choix2, 'hypnotiste');

  // Compatibilité avec le format `j1:1` / `j1:2` de `@athlete-magique/game-engine`.
  const choixGameEngine = bot.choisirPersonnage({
    idPion: 'j1:2',
    personnagesLibres: ['banana', 'hypnotiste', 'centaure'],
    choixActuels: [{ idJoueur: 'j1:1', idPersonnage: 'bouche' }],
    numeroCourse: 1,
  });
  assert.equal(choixGameEngine, 'hypnotiste');
});

test('Magicien : relance un petit dé (2) ou Banana, garde un grand dé (5) ou une case Étoile (10)', () => {
  const etatBase = (position, valeur, joueursExtra = []) => ({
    idActif: 'j1',
    rochers: [7, 15, 24],
    joueurs: [
      { id: 'j1', idPersonnage: 'magicien', position, etat: null },
      { id: 'j2', idPersonnage: 'lievre', position: 18, etat: null },
      ...joueursExtra,
    ],
    tour: {
      etape: 'lancer',
      de: { valeur, lancers: 1 },
      actions: [{ type: 'RELANCER', relance: 1, relancesMax: 2 }, { type: 'GARDER' }],
    },
  });

  assert.equal(bot.choisirAction(etatBase(2, 2), 'j1').type, 'RELANCER');
  assert.equal(bot.choisirAction(etatBase(2, 5), 'j1').type, 'GARDER');
  assert.equal(bot.choisirAction(etatBase(8, 2), 'j1').type, 'GARDER'); // 8 + 2 = 10 (case Étoile)
  assert.equal(bot.choisirAction(etatBase(27, 4), 'j1').type, 'GARDER'); // >= 31 (Arrivée)
  // Dépasse Banana en case 5 avec un dé 4 (3 -> 7) : préfère relancer pour éviter de trébucher.
  assert.equal(
    bot.choisirAction(etatBase(3, 4, [{ id: 'j3', idPersonnage: 'banana', position: 5, etat: null }]), 'j1').type,
    'RELANCER'
  );
});

test('Scientifique Fusé : double sur 5 ou pour finir, et suit la vraie règle B.O.U.C.H.E. / Banana', () => {
  const etatScientifique = (position, valeur, joueursExtra = []) => ({
    idActif: 'j1',
    rochers: [12],
    joueurs: [{ id: 'j1', idPersonnage: 'scientifique', position, etat: null }, ...joueursExtra],
    tour: {
      etape: 'lancer',
      de: { valeur, lancers: 1 },
      actions: [{ type: 'DOUBLER' }, { type: 'GARDER' }],
    },
  });

  assert.equal(bot.choisirAction(etatScientifique(4, 5), 'j1').type, 'DOUBLER');
  assert.equal(bot.choisirAction(etatScientifique(4, 2), 'j1').type, 'GARDER');
  assert.equal(bot.choisirAction(etatScientifique(25, 3), 'j1').type, 'DOUBLER'); // 25 + 6 = 31 (Arrivée)
  // Arriver sur la case de B.O.U.C.H.E. (14) n'élimine pas : B.O.U.C.H.E. ne déclenche que lorsqu'il s'arrête lui-même.
  assert.equal(
    bot.choisirAction(etatScientifique(4, 5, [{ id: 'j2', idPersonnage: 'bouche', position: 14, etat: null }]), 'j1')
      .type,
    'DOUBLER'
  );
  // Si simple (4 + 3 = 7) dépasse Banana en 6, doubler (4 + 6 = 10) évite le rocher 12 et atteint l'étoile 10.
  assert.equal(
    bot.choisirAction(etatScientifique(4, 3, [{ id: 'j2', idPersonnage: 'banana', position: 6, etat: null }]), 'j1')
      .type,
    'DOUBLER'
  );
});

test('Flip Flop : échange avec rival loin devant, jamais avec allié (- ou :), et protège un allié contre B.O.U.C.H.E.', () => {
  const etatFlip = {
    idActif: 'j1:1',
    rochers: [],
    joueurs: [
      { id: 'j1:1', idJoueur: 'j1', idPersonnage: 'flipflop', position: 3, etat: null },
      { id: 'j1:2', idJoueur: 'j1', idPersonnage: 'lievre', position: 26, etat: null }, // allié
      { id: 'j2:1', idJoueur: 'j2', idPersonnage: 'centaure', position: 14, etat: null }, // rival +11
    ],
    tour: {
      etape: 'lancer',
      de: { valeur: null, lancers: 0 },
      actions: [{ type: 'LANCER' }, { type: 'ECHANGER', ciblesPossibles: ['j1:2', 'j2:1'] }],
    },
  };
  assert.deepEqual(bot.choisirAction(etatFlip, 'j1:1'), { type: 'ECHANGER', cible: 'j2:1' });

  // Échange avec B.O.U.C.H.E. autorisé si personne (ou pas d'allié seul) sur la case de Flip Flop.
  const etatFlipBoucheOk = {
    idActif: 'j1',
    rochers: [],
    joueurs: [
      { id: 'j1', idPersonnage: 'flipflop', position: 3, etat: null },
      { id: 'j2', idPersonnage: 'bouche', position: 15, etat: null },
    ],
    tour: {
      etape: 'lancer',
      de: { valeur: null, lancers: 0 },
      actions: [{ type: 'LANCER' }, { type: 'ECHANGER', ciblesPossibles: ['j2'] }],
    },
  };
  assert.deepEqual(bot.choisirAction(etatFlipBoucheOk, 'j1'), { type: 'ECHANGER', cible: 'j2' });

  // Refusé si un allié se retrouve seul sur la case où B.O.U.C.H.E. est téléporté.
  const etatFlipBoucheDangerAllie = {
    idActif: 'j1-1',
    rochers: [],
    joueurs: [
      { id: 'j1-1', idPersonnage: 'flipflop', position: 3, etat: null },
      { id: 'j1-2', idPersonnage: 'lievre', position: 3, etat: null }, // allié seul après échange !
      { id: 'j2-1', idPersonnage: 'bouche', position: 15, etat: null },
    ],
    tour: {
      etape: 'lancer',
      de: { valeur: null, lancers: 0 },
      actions: [{ type: 'LANCER' }, { type: 'ECHANGER', ciblesPossibles: ['j1-2', 'j2-1'] }],
    },
  };
  assert.deepEqual(bot.choisirAction(etatFlipBoucheDangerAllie, 'j1-1'), { type: 'LANCER', cible: undefined });
});

test('Hypnotiste : attire un rival en avance, refuse d’attirer B.O.U.C.H.E. sur sa case vide', () => {
  const etatSuicide = {
    idActif: 'j1',
    rochers: [],
    joueurs: [
      { id: 'j1', idPersonnage: 'hypnotiste', position: 5, etat: null },
      { id: 'j2', idPersonnage: 'bouche', position: 20, etat: null },
    ],
    tour: {
      etape: 'debut',
      de: { valeur: null, lancers: 0 },
      actions: [{ type: 'HYPNOTISER', ciblesPossibles: ['j2'] }, { type: 'PASSER_POUVOIR' }],
    },
  };
  assert.equal(bot.choisirAction(etatSuicide, 'j1').type, 'PASSER_POUVOIR');

  const etatValide = {
    ...etatSuicide,
    joueurs: [
      { id: 'j1', idPersonnage: 'hypnotiste', position: 5, etat: null },
      { id: 'j2', idPersonnage: 'lievre', position: 20, etat: null },
    ],
  };
  assert.deepEqual(bot.choisirAction(etatValide, 'j1'), { type: 'HYPNOTISER', cible: 'j2' });
});

test('Duelliste : accepte sur B.O.U.C.H.E. (sûr) et refuse si +2 tombe sur un rocher ou dépasse Banana', () => {
  const duelSurBouche = {
    rochers: [16],
    joueurs: [
      { id: 'j1', idPersonnage: 'duelliste', position: 8, etat: null },
      { id: 'j2', idPersonnage: 'lievre', position: 8, etat: null },
      { id: 'j3', idPersonnage: 'bouche', position: 10, etat: null },
    ],
    duel: { id: 'd1', idDuelliste: 'j1', idCible: 'j2', valeurs: null, gagnant: null },
  };
  assert.equal(bot.repondreDuel(duelSurBouche, 'j1'), true);

  const duelVersRocher = {
    rochers: [11],
    joueurs: [
      { id: 'j1', idPersonnage: 'duelliste', position: 9, etat: null },
      { id: 'j2', idPersonnage: 'lievre', position: 9, etat: null },
    ],
    duel: { id: 'd2', idDuelliste: 'j1', idCible: 'j2', valeurs: null, gagnant: null },
  };
  assert.equal(bot.repondreDuel(duelVersRocher, 'j1'), false);

  const duelDepasseBanana = {
    rochers: [],
    joueurs: [
      { id: 'j1', idPersonnage: 'duelliste', position: 11, etat: null },
      { id: 'j2', idPersonnage: 'lievre', position: 11, etat: null },
      { id: 'j3', idPersonnage: 'banana', position: 12, etat: null },
    ],
    duel: { id: 'd3', idDuelliste: 'j1', idCible: 'j2', valeurs: null, gagnant: null },
  };
  assert.equal(bot.repondreDuel(duelDepasseBanana, 'j1'), false);
});

// Le moteur propose les actions permises. Les pouvoirs passifs ne demandent aucun choix de cible.
for (const [nom, idPersonnage, etape, type] of [
  ['Party Animal', 'partyanimal', 'debut', 'RASSEMBLER'],
  ['Lièvre', 'lievre', 'deplacement', 'AVANCER'],
  ['Centaure', 'centaure', 'deplacement', 'AVANCER'],
  ['Banana', 'banana', 'lancer', 'LANCER'],
  ['B.O.U.C.H.E.', 'bouche', 'fin', 'FINIR_TOUR'],
]) {
  test(`${nom} : le bot joue ${type} sans inventer de cible`, () => {
    const etat = {
      idActif: 'j1',
      rochers: [],
      joueurs: [{ id: 'j1', idPersonnage, position: 6, etat: null }],
      tour: { etape, actions: [{ type }] },
    };
    const action = bot.choisirAction(etat, 'j1');
    assert.equal(action.type, type);
    assert.equal(action.cible, undefined);
  });
}

test('le bot signale un tour sans aucune action disponible', () => {
  const etat = { idActif: 'j1', tour: { actions: [] } };
  assert.throws(() => bot.choisirAction(etat, 'j1'), /Aucune action disponible/);
});

test('vitesse des bots : lente (3500ms), normale (2000ms), rapide (1000ms) respectées', () => {
  assert.deepEqual(PAUSES_BOTS, { lente: 3500, normale: 2000, rapide: 1000 });
});
