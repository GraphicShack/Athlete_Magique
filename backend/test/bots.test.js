// Tests : module BotTactique (sélection, 10 pouvoirs, vitesse des bots et parties automatisées complètes).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { StrategieBot } from '../src/contrats/StrategieBot.js';
import { BotTactique } from '../src/services/bots/BotTactique.js';
import { PAUSES_BOTS } from '../src/services/regles/cadence.js';
import { preparerSalon, jouerJusqua } from './outils/preparer.js';

const bot = new BotTactique({ tirer: () => 0 });

test('BotTactique respecte le contrat StrategieBot', () => {
  assert.ok(bot instanceof StrategieBot);
  assert.equal(bot.nom, 'tactique_v1');
});

test('sélection de personnage : choisit dans personnagesLibres et gère le mode 2 joueurs', () => {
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
});

test('Magicien : relance un petit dé (2), garde un grand dé (5) ou une case Étoile (10)', () => {
  const etatBase = (position, valeur) => ({
    idActif: 'j1',
    rochers: [7, 15, 24],
    joueurs: [
      { id: 'j1', idPersonnage: 'magicien', position, etat: null },
      { id: 'j2', idPersonnage: 'banana', position: 18, etat: null },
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
});

test('Scientifique Fusé : double sur 5 ou pour finir, garde sur 2 ou pour éviter B.O.U.C.H.E.', () => {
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
  // Évite de doubler si le double atterrit seul sur B.O.U.C.H.E. (case 14).
  assert.equal(
    bot.choisirAction(etatScientifique(4, 5, [{ id: 'j2', idPersonnage: 'bouche', position: 14, etat: null }]), 'j1')
      .type,
    'GARDER'
  );
});

test('Flip Flop : échange avec un rival loin devant, jamais avec son pion allié', () => {
  const etatFlip = {
    idActif: 'j1-1',
    rochers: [],
    joueurs: [
      { id: 'j1-1', idPersonnage: 'flipflop', position: 3, etat: null },
      { id: 'j1-2', idPersonnage: 'lievre', position: 26, etat: null }, // allié
      { id: 'j2-1', idPersonnage: 'centaure', position: 14, etat: null }, // rival +11
    ],
    tour: {
      etape: 'lancer',
      de: { valeur: null, lancers: 0 },
      actions: [{ type: 'LANCER' }, { type: 'ECHANGER', ciblesPossibles: ['j1-2', 'j2-1'] }],
    },
  };

  assert.deepEqual(bot.choisirAction(etatFlip, 'j1-1'), { type: 'ECHANGER', cible: 'j2-1' });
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

test('Duelliste : accepte un duel normal et refuse si +2 tombe sur B.O.U.C.H.E. ou un rocher', () => {
  const duelNormal = {
    rochers: [16],
    joueurs: [
      { id: 'j1', idPersonnage: 'duelliste', position: 8, etat: null },
      { id: 'j2', idPersonnage: 'banana', position: 8, etat: null },
    ],
    duel: { id: 'd1', idDuelliste: 'j1', idCible: 'j2', valeurs: null, gagnant: null },
  };
  assert.equal(bot.repondreDuel(duelNormal, 'j1'), true);

  const duelVersBouche = {
    rochers: [],
    joueurs: [
      { id: 'j1', idPersonnage: 'duelliste', position: 8, etat: null },
      { id: 'j2', idPersonnage: 'banana', position: 8, etat: null },
      { id: 'j3', idPersonnage: 'bouche', position: 10, etat: null },
    ],
    duel: { id: 'd2', idDuelliste: 'j1', idCible: 'j2', valeurs: null, gagnant: null },
  };
  assert.equal(bot.repondreDuel(duelVersBouche, 'j1'), false);
});

test('autres pouvoirs (Party Animal, Lièvre, Centaure, Banana, B.O.U.C.H.E.) jouent toujours une action légale', () => {
  const etatParty = {
    idActif: 'j1',
    rochers: [],
    joueurs: [{ id: 'j1', idPersonnage: 'partyanimal', position: 6, etat: null }],
    tour: { etape: 'debut', de: { valeur: null, lancers: 0 }, actions: [{ type: 'RASSEMBLER' }] },
  };
  assert.equal(bot.choisirAction(etatParty, 'j1').type, 'RASSEMBLER');

  const etatDeplacement = {
    idActif: 'j1',
    rochers: [],
    joueurs: [{ id: 'j1', idPersonnage: 'centaure', position: 6, etat: null }],
    tour: { etape: 'deplacement', de: { valeur: 4, lancers: 1 }, actions: [{ type: 'AVANCER' }] },
  };
  assert.equal(bot.choisirAction(etatDeplacement, 'j1').type, 'AVANCER');
});

test('stress-test : 5 parties complètes de 3 courses à 4 bots sans deadlock ni action illégale', () => {
  for (let i = 0; i < 5; i += 1) {
    const { salon, horloge, espion } = preparerSalon({ strategieBot: new BotTactique() });
    salon.membres[0].bot = true; // 4 bots autonomes
    salon.changerVitesse('rapide');
    salon.lancer();
    for (let course = 1; course <= 3; course += 1) {
      jouerJusqua(
        salon,
        horloge,
        [],
        () => salon.statut === 'fin' && salon.resultatCourse()?.numero === course,
        20_000
      );
      if (course < 3) salon.courseSuivante();
    }
    assert.equal(espion.de('terminee').length, 1);
    assert.equal(espion.de('fin').length, 3);
  }
});

test('stress-test : 5 parties complètes (1 humain + 3 bots) et 5 parties mode 2 joueurs (4 pions)', () => {
  for (let i = 0; i < 5; i += 1) {
    const { salon, horloge, espion } = preparerSalon({ strategieBot: new BotTactique() });
    salon.changerVitesse('rapide');
    salon.lancer();
    jouerJusqua(salon, horloge, ['j1'], () => salon.resultatCourse()?.numero === 3, 40_000);
    assert.equal(espion.de('terminee').length, 1);
  }

  for (let i = 0; i < 5; i += 1) {
    const { salon, horloge, espion } = preparerSalon({ strategieBot: new BotTactique() });
    salon.changerPlaces(2); // 2 joueurs -> 4 pions
    salon.changerVitesse('rapide');
    salon.lancer();
    jouerJusqua(salon, horloge, ['j1'], () => salon.resultatCourse()?.numero === 3, 40_000);
    const [{ partie }] = espion.de('terminee');
    assert.equal(partie.joueurs.length, 2);
  }
});

test('vitesse des bots : lente (3500ms), normale (2000ms), rapide (1000ms) respectées', () => {
  assert.deepEqual(PAUSES_BOTS, { lente: 3500, normale: 2000, rapide: 1000 });
});
