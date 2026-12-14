import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RegistreCommandes } from '../src/engine/commandes.js';
import { RegleInvalide } from '../src/utils/erreurs.js';
import { gestionnaire, partieTour } from '../outils-test/tour.js';

test('le registre signale une commande inconnue', () => {
  const registre = new RegistreCommandes();
  assert.throws(() => registre.obtenir('INCONNUE'),
    (e) => e instanceof RegleInvalide && e.code === 'ACTION_INCONNUE');
});

function verifierRefus(partie, type, cible) {
  const avant = structuredClone(partie);
  const commandes = { obtenir: () => assert.fail('Une action interdite a atteint le registre') };

  assert.throws(() => gestionnaire({ commandes }).jouerAction(partie, type, cible),
    (e) => e instanceof RegleInvalide && e.code === 'ACTION_INTERDITE');
  assert.deepEqual(partie, avant);
}

for (const [cas, etape, action] of [
  ['une action inconnue', 'debut', 'INCONNUE'],
  ['la fin du tour avant de commencer', 'debut', 'FINIR_TOUR'],
  ['un déplacement avant le lancer', 'lancer', 'AVANCER'],
  ['un second lancer après le résultat définitif', 'deplacement', 'LANCER'],
  ['le pouvoir d’un autre personnage', 'lancer', 'ECHANGER'],
]) {
  test(`le gestionnaire refuse ${cas}`, () => {
    const partie = partieTour(etape);
    if (etape === 'deplacement') {
      partie.tour.de = { valeur: 3, lancers: 1 };
      partie.tour.cases = 3;
    }
    verifierRefus(gestionnaire().completer(partie), action);
  });
}

test('après avoir passé son pouvoir, l’Hypnotiste ne peut plus l’utiliser dans le même tour', () => {
  const g = gestionnaire();
  const debut = g.completer(partieTour('debut', 'hypnotiste'));
  const suite = g.jouerAction(debut, 'PASSER_POUVOIR');

  assert.deepEqual(suite.tour.actions, [{ type: 'LANCER' }]);
  verifierRefus(suite, 'HYPNOTISER', 'b');
});

for (const [cas, cible] of [['absente', undefined], ['inconnue', 'z'], ['sur la même case', 'b']]) {
  test(`une cible ${cas} est refusée même si l’hypnose est disponible`, () => {
    const partie = partieTour('debut', 'hypnotiste');
    partie.joueurs[1].position = partie.joueurs[0].position;
    const debut = gestionnaire().completer(partie);
    const action = debut.tour.actions.find((a) => a.type === 'HYPNOTISER');
    assert.deepEqual(action.ciblesPossibles, ['c']);
    verifierRefus(debut, 'HYPNOTISER', cible);
  });
}

for (const [cas, changement] of [
  ['pendant un duel', { duel: { id: 'd1' } }], ['après la course', { finie: true }],
]) {
  test(`même une action précédemment autorisée est refusée ${cas}`, () => {
    const partie = partieTour('lancer');
    partie.tour.actions = [{ type: 'LANCER' }];
    verifierRefus({ ...partie, ...changement }, 'LANCER');
  });
}

test('une commande permise reçoit la cible choisie et son résultat est conservé', (t) => {
  const partie = partieTour('debut', 'hypnotiste');
  const executer = t.mock.fn((p) => ({ ...p, tour: { ...p.tour, etape: 'lancer' } }));
  const commandes = new RegistreCommandes([{ types: ['HYPNOTISER'], executer }]);
  const g = gestionnaire({ commandes });
  const debut = g.completer(partie);

  const suite = g.jouerAction(debut, 'HYPNOTISER', 'c');

  assert.equal(executer.mock.callCount(), 1);
  assert.deepEqual(executer.mock.calls[0].arguments.slice(0, 2), [debut, 'c']);
  assert.equal(suite.tour.etape, 'lancer');
  assert.deepEqual(suite.tour.actions, [{ type: 'LANCER' }]);
});

for (const [type, methode] of [
  ['COMMENCER', 'commencer'],
  ['PASSER_POUVOIR', 'passerPouvoir'],
  ['LANCER', 'lancer'],
  ['RELANCER', 'lancer'],
  ['GARDER', 'garder'],
  ['AVANCER', 'avancer'],
  ['FINIR_TOUR', 'finirTour'],
]) {
  test(`${type} appelle une seule fois la méthode ${methode} du gestionnaire de tour`, (t) => {
    const commande = new RegistreCommandes().obtenir(type);
    const partie = { idActif: 'a' };
    const suite = { idActif: 'b' };
    const traiter = t.mock.fn(() => suite);
    const aleatoire = () => 0.5;
    const contexte = { gestionnaireTour: { [methode]: traiter }, aleatoire };

    const resultat = commande.executer(partie, undefined, contexte);

    assert.equal(resultat, suite);
    assert.equal(traiter.mock.callCount(), 1);
    const attendus = methode === 'lancer' ? [partie, aleatoire] : [partie];
    assert.deepEqual(traiter.mock.calls[0].arguments, attendus);
  });
}

for (const [type, personnage, methode, cible] of [
  ['HYPNOTISER', 'hypnotiste', 'hypnotiser', 'b'],
  ['RASSEMBLER', 'partyanimal', 'rassembler'],
  ['DOUBLER', 'scientifique', 'doubler'],
  ['ECHANGER', 'flipflop', 'echanger', 'c'],
]) {
  test(`${type} utilise le pouvoir de ${personnage} avec les bons arguments`, (t) => {
    const commande = new RegistreCommandes().obtenir(type);
    const partie = { idActif: 'a' };
    const suite = { bouges: [] };
    const traiter = t.mock.fn(() => suite);
    const obtenir = t.mock.fn(() => ({ [methode]: traiter }));
    const contexte = { pouvoirs: { obtenir } };

    const resultat = commande.executer(partie, cible, contexte);

    assert.equal(resultat, suite);
    assert.equal(obtenir.mock.callCount(), 1);
    assert.deepEqual(obtenir.mock.calls[0].arguments, [personnage]);
    assert.equal(traiter.mock.callCount(), 1);
    const attendus = cible ? [partie, cible, contexte] : [partie, contexte];
    assert.deepEqual(traiter.mock.calls[0].arguments, attendus);
  });
}
