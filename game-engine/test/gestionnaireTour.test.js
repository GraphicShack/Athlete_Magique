import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gestionnaire, partieTour } from '../outils-test/tour.js';
import { sequence } from '../outils-test/preparer.js';

test('commencer ouvre le lancer et inscrit un seul début de tour sans modifier la partie reçue', () => {
  const partie = partieTour('debut');
  const avant = structuredClone(partie);

  const suite = gestionnaire().commencer(partie);

  assert.equal(suite.tour.etape, 'lancer');
  assert.deepEqual(suite.journal.map((e) => e.type), ['TOUR_DEBUT']);
  assert.deepEqual(partie, avant);
});

test('un pion tombé se relève et saute son déplacement principal', () => {
  const partie = partieTour('debut');
  partie.joueurs[0].etat = 'tombe';

  const suite = gestionnaire().commencer(partie);

  assert.equal(suite.joueurs[0].etat, null);
  assert.equal(suite.tour.etape, 'fin');
  assert.deepEqual(suite.journal.map((e) => e.type), ['TOUR_DEBUT', 'RELEVE']);
});

test('un Hypnotiste tombé conserve le choix de son pouvoir avant de se relever', () => {
  const partie = partieTour('debut', 'hypnotiste');
  partie.joueurs[0].etat = 'tombe';
  const g = gestionnaire();

  const debut = g.completer(partie);
  assert.deepEqual(debut.tour.actions.map((a) => a.type), ['HYPNOTISER', 'PASSER_POUVOIR']);
  assert.equal(debut.tour.pouvoirActif, true);
  const suite = g.passerPouvoir(debut);
  assert.equal(suite.tour.etape, 'fin');
  assert.equal(suite.joueurs[0].etat, null);
});

test('le lancer conserve la face obtenue et prépare le déplacement', () => {
  const suite = gestionnaire().lancer(partieTour('lancer'), sequence(0.5));
  assert.deepEqual(suite.tour.de, { valeur: 4, lancers: 1 });
  assert.equal(suite.tour.cases, 4);
  assert.equal(suite.tour.etape, 'deplacement');
});

test('le bonus de déplacement augmente les cases sans changer la valeur du dé', () => {
  const suite = gestionnaire().lancer(partieTour('lancer', 'lievre'), sequence(0.5));
  assert.equal(suite.tour.de.valeur, 4);
  assert.equal(suite.tour.cases, 6);
});

test('le déplacement reste en attente tant que le joueur doit décider de garder le dé', () => {
  const g = gestionnaire();
  const attente = g.lancer(partieTour('lancer', 'magicien'), sequence(0.2));
  assert.equal(attente.tour.etape, 'lancer');
  assert.equal(attente.tour.cases, null);

  const suite = g.garder(attente);
  assert.equal(suite.tour.etape, 'deplacement');
  assert.equal(suite.tour.cases, 2);
});

test('avancer délègue le déplacement du pion actif puis termine la phase', (t) => {
  const partie = partieTour('deplacement');
  partie.tour.de = { valeur: 3, lancers: 1 };
  partie.tour.cases = 3;
  const deplacer = t.mock.fn((p) => p);

  const suite = gestionnaire({ deplacement: { deplacer } }).avancer(partie);

  assert.equal(deplacer.mock.callCount(), 1);
  assert.deepEqual(deplacer.mock.calls[0].arguments.slice(0, 3), [partie, 'a', 3]);
  assert.equal(suite.tour.etape, 'fin');
});

test('la fin du tour passe au pion suivant et journalise le tour du pion sortant', () => {
  const suite = gestionnaire().finirTour(partieTour('fin'));
  assert.equal(suite.idActif, 'b');
  assert.equal(suite.tour.numero, 5);
  const [fin] = suite.journal;
  assert.deepEqual([fin.type, fin.acteur, fin.tour], ['TOUR_FIN', 'a', 4]);
});

test('après le dernier pion le tour revient au premier', () => {
  const partie = partieTour('fin');
  partie.idActif = 'c';
  assert.equal(gestionnaire().finirTour(partie).idActif, 'a');
});

for (const [etat, modification] of [['arrivé', { position: 31 }], ['éliminé', { etat: 'elimine' }]]) {
  test(`le tour saute un pion ${etat}`, () => {
    const partie = partieTour('fin');
    Object.assign(partie.joueurs[1], modification);
    assert.equal(gestionnaire().finirTour(partie).idActif, 'c');
  });
}

test('le tour revient au seul pion encore en course', () => {
  const partie = partieTour('fin');
  partie.joueurs[1].position = 31;
  partie.joueurs[2].etat = 'elimine';
  assert.equal(gestionnaire().finirTour(partie).idActif, 'a');
});

test('le nouveau tour efface le dé, les actions et les effets temporaires', () => {
  const partie = partieTour('fin');
  Object.assign(partie.tour, { de: { valeur: 4, lancers: 1 }, cases: 8,
    pouvoirActif: true, trebucheApres: true, actions: [{ type: 'FINIR_TOUR' }] });

  const { tour } = gestionnaire().finirTour(partie);

  assert.deepEqual(tour, { ...partieTour('debut').tour, numero: 5 });
});

function lievreEnTete() {
  const partie = partieTour('debut', 'lievre');
  partie.joueurs[0].position = 9;
  return partie;
}

test('le Lièvre seul en tête passe directement à la fin du tour sans lancer le dé', () => {
  const g = gestionnaire();
  const debut = g.completer(lievreEnTete());

  const suite = g.jouerAction(debut, 'COMMENCER', undefined, { aleatoire: sequence() });

  assert.equal(suite.tour.etape, 'fin');
  assert.deepEqual(suite.tour.actions, [{ type: 'FINIR_TOUR' }]);
  assert.deepEqual(suite.tour.de, { valeur: null, lancers: 0 });
  assert.equal(suite.joueurs[0].position, 9);
});

test('le saut de tour du Lièvre est inscrit une seule fois avec sa cause', () => {
  const suite = gestionnaire().commencer(lievreEnTete());

  assert.deepEqual(suite.journal.map((e) => e.type), ['TOUR_DEBUT', 'SAUTE']);
  assert.equal(suite.journal[1].acteur, 'a');
  assert.deepEqual(suite.journal[1].cause, { genre: 'pouvoir', id: 'lievre' });
});

test('le Lièvre tombé et seul en tête se relève sans subir une deuxième pénalité', () => {
  const partie = lievreEnTete();
  partie.joueurs[0].etat = 'tombe';
  const g = gestionnaire();

  const suite = g.commencer(partie);

  assert.equal(suite.tour.etape, 'fin');
  assert.equal(suite.joueurs[0].etat, null);
  assert.deepEqual(suite.journal.map((e) => e.type), ['TOUR_DEBUT', 'RELEVE']);

  const prochain = lievreEnTete();
  prochain.joueurs[0] = suite.joueurs[0];
  prochain.joueurs[1].position = 11;
  assert.equal(g.commencer(prochain).tour.etape, 'lancer');
});
