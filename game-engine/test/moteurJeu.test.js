import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MoteurJeu, RegleInvalide } from '../src/index.js';
import { joueurs } from '../outils-test/preparer.js';

const tirage = () => 0.25;
const autreTirage = () => 0.75;

function verifierAppel(fonction, ...attendus) {
  assert.equal(fonction.mock.callCount(), 1);
  assert.deepEqual(fonction.mock.calls[0].arguments, attendus);
}

test('la sélection reçoit le joueur local, le tirage du moteur et l’ordre imposé', (t) => {
  const liste = joueurs(1, 2);
  const ordreJoueurs = ['j1', 'j2'];
  const selection = { idChoisit: 'j1' };
  const creer = t.mock.fn(() => selection);
  const moteur = new MoteurJeu({ fabriqueSelection: { creer }, aleatoire: tirage });

  const resultat = moteur.creerSelection(2, liste, 'j2', { ordreJoueurs });

  assert.equal(resultat, selection);
  verifierAppel(creer, 2, liste, 'j2', { ordreJoueurs, aleatoire: tirage });
});

test('sans identifiant explicite le choix revient au joueur attendu', () => {
  const selection = { idChoisit: 'b', ordreChoix: ['b', 'a'], choix: [], personnagesTires: ['banana'] };
  const suite = new MoteurJeu().choisirPersonnage(selection, 'banana');
  assert.deepEqual(suite.choix, [{ idJoueur: 'b', idPersonnage: 'banana' }]);
  assert.equal(suite.idChoisit, 'a');
  assert.deepEqual(selection.choix, []);
});

test('un identifiant explicite incorrect déclenche une erreur métier publique', () => {
  const selection = { idChoisit: 'b', ordreChoix: ['b', 'a'], choix: [], personnagesTires: ['banana'] };
  assert.throws(() => new MoteurJeu().choisirPersonnage(selection, 'banana', 'a'),
    (e) => e instanceof RegleInvalide && e.code === 'MAUVAIS_JOUEUR');
});

test('la course transmet les rochers et renvoie le premier tour complété', (t) => {
  const liste = joueurs(0, 0, 0);
  const choix = ['banana', 'lievre', 'bouche'].map((idPersonnage, i) => ({ idJoueur: liste[i].id, idPersonnage }));
  const options = { rochers: [6, 7, 8], aleatoire: autreTirage };
  const partie = { idActif: 'j2' };
  const prete = { ...partie, tour: { actions: [{ type: 'COMMENCER' }] } };
  const creer = t.mock.fn(() => partie);
  const completer = t.mock.fn(() => prete);
  const moteur = new MoteurJeu({ fabriqueCourse: { creer }, tours: { completer }, aleatoire: tirage });

  const resultat = moteur.creerCourse(1, liste, choix, 'j1', options);

  verifierAppel(creer, 1, liste, choix, 'j1', options);
  verifierAppel(completer, partie);
  assert.equal(resultat, prete);
});

test('la cible et la commande sont transmises au gestionnaire du tour', (t) => {
  const partie = { idActif: 'a' };
  const suite = { idActif: 'a', bouges: ['b'] };
  const jouerAction = t.mock.fn(() => suite);
  const moteur = new MoteurJeu({ tours: { jouerAction }, aleatoire: tirage });

  assert.equal(moteur.jouerAction(partie, 'HYPNOTISER', 'b'), suite);
  verifierAppel(jouerAction, partie, 'HYPNOTISER', 'b', { aleatoire: tirage });
});

test('la réponse au duel conserve son identifiant et le tirage fourni pour les deux dés', (t) => {
  const partie = { duel: { id: 'd3' } };
  const options = { id: 'd3', aleatoire: autreTirage };
  const suite = { duel: { id: 'd3', gagnant: 'a' } };
  const jouerReponseDuel = t.mock.fn(() => suite);
  const moteur = new MoteurJeu({ tours: { jouerReponseDuel }, aleatoire: tirage });

  assert.equal(moteur.jouerReponseDuel(partie, true, options), suite);
  verifierAppel(jouerReponseDuel, partie, true, options);
});

for (const [service, methode] of [
  ['tours', 'jouerFinDuel'], ['classement', 'joueursPourCourseSuivante'], ['classement', 'classementFinal'],
]) {
  test(`${methode} transmet la partie à son service et retourne son résultat`, (t) => {
    const partie = { idActif: 'c' };
    const resultat = {};
    const traiter = t.mock.fn(() => resultat);
    const moteur = new MoteurJeu({ [service]: { [methode]: traiter } });

    assert.equal(moteur[methode](partie), resultat);
    verifierAppel(traiter, partie);
  });
}

test('le tirage propre à un résultat de course ne remplace pas celui des appels suivants', (t) => {
  const partie = { finie: true };
  const bilan = { ordreChoixIds: ['b', 'a'] };
  const resultatCourse = t.mock.fn(() => bilan);
  const moteur = new MoteurJeu({ classement: { resultatCourse }, aleatoire: tirage });

  assert.equal(moteur.resultatCourse(partie, { aleatoire: autreTirage }), bilan);
  assert.equal(moteur.resultatCourse(partie), bilan);

  assert.deepEqual(resultatCourse.mock.calls.map((appel) => appel.arguments), [
    [partie, { aleatoire: autreTirage }], [partie, { aleatoire: tirage }],
  ]);
});
