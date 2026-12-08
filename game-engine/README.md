# Athlète Magique — `game-engine`

## 1. Installation et connexion au serveur

**Prérequis :** Node.js 20 ou plus récent, projet serveur exécuté avec Node.js.
Le moteur n'a aucune dépendance tierce et fonctionne avec les modules ES (`import`).

Exemple d'organisation du dépôt :

```text
athlete-magique/
├── game-engine/
│   ├── package.json
│   └── src/
└── server/
    ├── package.json
    └── src/
```

Dans le dossier `server`, installer le moteur comme dépendance locale :

```bash
cd server
npm install ../game-engine
```

Dans `server/package.json`, la dépendance sera équivalente à :

```json
{
  "dependencies": {
    "@athlete-magique/game-engine": "file:../game-engine"
  }
}
```

Lancer `npm install` après avoir récupéré le projet. Le chemin `../game-engine`
doit être adapté si les dossiers sont disposés autrement.

Dans un module ES du serveur :

```js
import {
  MoteurJeu,
  RegleInvalide,
  PERSONNAGES,
  NOMBRE_COURSES,
} from '@athlete-magique/game-engine';

const moteur = new MoteurJeu();
```

Créer idéalement **une instance partagée** de `MoteurJeu` au démarrage du serveur :
la façade ne conserve pas les parties; celles-ci sont des objets d'état passés aux
méthodes. 

L'entrée publique du paquet est `src/index.js`. **Ne pas importer de fichiers internes**
à l'aide de chemins comme `src/models/etat.js` ou `src/rules/tour.js` : les règles,
commandes, stratégies, états et fabriques sont des détails d'implémentation.

## 2. Contrat public de `MoteurJeu`

| Méthode | Rôle | Résultat |
| --- | --- | --- |
| `creerSelection(numero, joueurs, idMoi = null, options = {})` | Tirer les personnages et établir l'ordre de sélection | Objet `selection` |
| `choisirPersonnage(selection, idPersonnage, idJoueur = selection.idChoisit)` | Effectuer le choix du joueur attendu | Nouvelle `selection` |
| `creerCourse(numero, joueurs, choix, idMoi = null, options = {})` | Construire une course à partir des choix complets | Objet `partie` prêt à jouer |
| `jouerAction(partie, type, cible = undefined, options = {})` | Exécuter une action autorisée | Nouvelle `partie` |
| `jouerReponseDuel(partie, accepter, options = {})` | Accepter ou refuser le duel en attente | Nouvelle `partie` |
| `jouerFinDuel(partie)` | Appliquer le résultat d'un duel dont les dés ont été lancés | Nouvelle `partie` |
| `resultatCourse(partie, options = {})` | Obtenir les résultats de la course | Résumé de course |
| `joueursPourCourseSuivante(partie)` | Préparer les scores des propriétaires pour la prochaine course | Tableau `joueurs` |
| `classementFinal(partie)` | Calculer le classement après la troisième course terminée | Classement et gagnants |

Les seules autres exportations publiques sont `RegleInvalide`, la liste `PERSONNAGES`
et les constantes `NOMBRE_CASES`, `CASE_ARRIVEE`, `CASES_ETOILE`,
`NOMBRE_ROCHERS`, `NOMBRE_COURSES`, `RELANCES_MAX` et `POINTAGE`.

**Remarque :** les fonctions `nouvelleSelection`, `nouvelleCourse`, `jouerAction`,
`changerJoueur`, `placer`, `noter`, etc. ne sont **plus** importables depuis
`@athlete-magique/game-engine`. Les opérations équivalentes destinées au serveur
passent par `moteur.creerSelection()`, `moteur.creerCourse()`, `moteur.jouerAction()`, etc.
Les modifications manuelles de positions, scores et étapes ne font pas partie de l'API.

## 3. Créer une sélection de personnages

Le moteur exige **2 à 4 joueurs** (compléter avec des bots s'il n'y a qu'un seul humain).
Les identifiants des joueurs doivent être des chaînes de caractères uniques.

```js
const joueurs = [
  { id: 'j1', numero: 1, nom: 'Alice', bot: false, points: 0, victoires: 0 },
  { id: 'j2', numero: 2, nom: 'Bob', bot: false, points: 0, victoires: 0 },
];

let selection = moteur.creerSelection(1, joueurs);
```

Propriétés importantes de l'objet renvoyé :

```js
selection.personnagesTires // IDs des personnages disponibles (ex. ['banana', ...])
selection.ordreChoix       // IDs des joueurs dans l'ordre de sélection
selection.idChoisit        // ID du joueur dont c'est le tour de choisir
selection.choix            // [{ idJoueur, idPersonnage }, ...]
selection.course.numero    // Numéro de la course
```

Le serveur récupère `idChoisit`, vérifie que l'utilisateur/bot autorisé répond,
puis choisit un personnage faisant partie du tirage et non déjà choisi :

```js
selection = moteur.choisirPersonnage(selection, 'banana', selection.idChoisit);
```

L'appel rend **une nouvelle sélection**. Répéter jusqu'à ce que
`selection.idChoisit === null`, ce qui signifie que tous les choix sont faits.
Pour deux joueurs, chacun choisit **deux personnages**, dans un ordre en serpent.
Avec trois ou quatre joueurs, chacun en choisit un.

## 4. Créer et faire avancer une course

Dès que tous les personnages ont été choisis :

```js
let partie = moteur.creerCourse(1, joueurs, selection.choix);
```

Le moteur renvoie l'état complet et les actions actuellement permises.
**Le client ne décide jamais lui-même quelles actions sont autorisées.**

```js
partie.idActif        // ID du PION actif (ex. 'j1:1' à deux joueurs)
partie.joueurs        // Pions, chacun avec id, idJoueur, idPersonnage, position, etc.
partie.tour.etape     // 'debut', 'lancer', 'deplacement' ou 'fin'
partie.tour.actions   // [{ type: 'COMMENCER' }, { type: ..., ciblesPossibles: [...] }]
partie.duel           // null, ou duel à traiter
partie.finie          // booléen : la course est terminée
partie.journal        // Événements du moteur, dans l'ordre
partie.course.numero  // Numéro de la course en cours
```

Exécuter une action **présente dans `partie.tour.actions`** :

```js
const action = partie.tour.actions.find(a => a.type === 'COMMENCER');
if (action) {
  partie = moteur.jouerAction(partie, 'COMMENCER');
}

// Pour une action avec cible, utiliser l'ID d'un pion autorisé :
// partie = moteur.jouerAction(partie, 'HYPNOTISER', 'j2:1');
```

Les types d'actions possibles selon l'étape, les personnages et les règles sont :
`COMMENCER`, `PASSER_POUVOIR`, `HYPNOTISER`, `RASSEMBLER`, `LANCER`,
`RELANCER`, `GARDER`, `DOUBLER`, `ECHANGER`, `AVANCER` et `FINIR_TOUR`.
Ne jamais supposer qu'une action est toujours disponible : vérifier la liste renvoyée.
Si `ciblesPossibles` existe, la cible doit appartenir à ce tableau.

### Reconnaître le joueur auquel appartient le pion actif

Dans une partie à **deux joueurs**, il y a **quatre pions** :
`partie.idActif` désigne un pion (`j1:1`, `j1:2`, etc.), alors que
l'identifiant du compte/joueur est `pion.idJoueur` (`j1`).

```js
const pionActif = partie.joueurs.find(p => p.id === partie.idActif);
const idProprietaire = pionActif.idJoueur;
```

Le serveur doit vérifier cette identité avant d'accepter une action. Le champ
optionnel `idMoi` est une donnée de contexte, **pas** une authentification.

## 5. Gérer un duel

Un duel est possible après la résolution complète d'une action. Lorsqu'un duel
attend une réponse, `partie.duel` contient notamment :

```js
{
  id: 'd1',
  idDuelliste: 'j1:1',
  idCible: 'j2:1',
  valeurs: null,
  gagnant: null
}
```

Le serveur fait répondre le **propriétaire du pion Duelliste** (et non un client
quelconque). Pour protéger contre une réponse périmée, transmettre l'ID du duel :

```js
partie = moteur.jouerReponseDuel(partie, true, { id: partie.duel.id });
```

- Si le duel est **refusé**, le moteur passe au duel suivant, s'il y en a un.
- Si le duel est **accepté**, le moteur lance les deux dés, remplit `duel.valeurs`
  et `duel.gagnant`, et conserve ce résultat pendant son affichage.
- Une fois l'affichage terminé, le serveur appelle :

```js
partie = moteur.jouerFinDuel(partie);
```

Ne pas appeler `jouerFinDuel` tant que le résultat du duel n'est pas prêt.
Le serveur contrôle le moment de cet appel (par exemple, après une confirmation
d'affichage). Les déplacements et les pouvoirs du gagnant sont appliqués par le moteur.

## 6. Terminer une course et démarrer la suivante

Lorsque `partie.finie === true` :

```js
const resultat = moteur.resultatCourse(partie);
```

- Si la course 1 ou 2 vient de finir, préparer les joueurs de la course suivante :

```js
const joueursSuivants = moteur.joueursPourCourseSuivante(partie);
const numeroSuivant = partie.course.numero + 1;
let selectionSuivante = moteur.creerSelection(numeroSuivant, joueursSuivants);
// Effectuer les choix, puis :
// partie = moteur.creerCourse(numeroSuivant, joueursSuivants, selectionSuivante.choix);
```

- Après la **troisième** course terminée :

```js
const final = moteur.classementFinal(partie);
// { joueurs: [...], gagnants: [...], exAequo: boolean }
```

Les points et victoires appartiennent au **joueur propriétaire**; ils ne doivent
pas être additionnés une deuxième fois par le serveur. L'API fait le regroupement
des pions pour les classements.

## 7. Exemple d'intégration avec un serveur Express

Cet exemple suppose que **le serveur possède déjà** Express, une authentification
qui fournit `req.user.id`, et un stockage de parties. Il montre comment relier
une route au moteur, **pas** comment installer l'authentification du serveur.

```js
// server/src/routes/actions.js (exemple à adapter à votre projet)
import express from 'express';
import { MoteurJeu, RegleInvalide } from '@athlete-magique/game-engine';

const routeur = express.Router();
const moteur = new MoteurJeu();
const parties = new Map(); // Démonstration uniquement : préférer le stockage du serveur.

routeur.post('/:id/actions', (req, res) => {
  const partie = parties.get(req.params.id);
  if (!partie) return res.status(404).json({ erreur: 'Partie inconnue' });

  const actif = partie.joueurs.find(p => p.id === partie.idActif);
  if (!actif || actif.idJoueur !== req.user?.id) {
    return res.status(403).json({ erreur: 'Ce n’est pas votre tour' });
  }

  try {
    const { type, cible } = req.body;
    const suivante = moteur.jouerAction(partie, type, cible);
    parties.set(req.params.id, suivante);
    return res.json(suivante);
  } catch (erreur) {
    if (erreur instanceof RegleInvalide) {
      return res.status(400).json({ code: erreur.code, erreur: erreur.message });
    }
    return res.status(500).json({ erreur: 'Erreur interne' });
  }
});

export { routeur, parties, moteur };
```

L'application Express monte le routeur (après ses middlewares d'authentification
et `express.json()`), par exemple sous `/api/parties`.

La création de sélection, les choix, la création de course, les réponses aux duels
et le passage à la course suivante se gèrent de la même manière, avec les méthodes
de la section 2. Pour les duels, le serveur doit autoriser **le propriétaire de
`duel.idDuelliste`** à accepter/refuser, puis contrôler séparément le déclenchement
de `jouerFinDuel`.

### Responsabilités à laisser dans le serveur

- Authentifier les joueurs et autoriser chaque opération (sélection, action,
  réponse de duel). Les bots sont pilotés par le serveur.
- Conserver l'état courant de chaque sélection/partie, puis sauvegarder **le
  nouvel objet renvoyé** par chaque méthode.
- Empêcher deux requêtes concurrentes d'écraser le même état (verrou ou contrôle
  de version transactionnel par partie).
- N'envoyer au client que les informations auxquelles il a droit; ne pas
  accepter un objet `partie` envoyé par le client comme source de vérité.
- Diffuser les changements au frontend (HTTP, WebSocket, etc.) et gérer le délai
  d'affichage des duels.
- Fournir les joueurs, créer les bots et gérer les sessions/identifiants des parties.

**Les objets du moteur sont sérialisables en JSON** : on peut les enregistrer dans
la base de données puis les relire sans reconstruire des classes de domaine.
Il faut conserver l'état complet, notamment les actions, les duels et le journal.
L'instance `MoteurJeu` n'est **pas** la sauvegarde d'une partie.

## 8. Erreurs et options avancées

Les actions invalides lèvent généralement une erreur `RegleInvalide` avec
`erreur.code` et `erreur.message` :

```js
try {
  partie = moteur.jouerAction(partie, 'LANCER');
} catch (erreur) {
  if (erreur instanceof RegleInvalide) {
    console.error(erreur.code, erreur.message);
  } else {
    throw erreur;
  }
}
```

Certaines préconditions de classement lèvent un `Error` standard : ne demander
le classement final que lorsque `partie.finie` est vrai et que le numéro vaut 3.

Le moteur reçoit, si nécessaire, une fonction `aleatoire` par injection :

```js
const moteur = new MoteurJeu({ aleatoire: Math.random });
```

Elle sert aux sélections, aux courses, aux lancers (y compris les duels) et
aux éventuels départages aléatoires. Pour les scénarios contrôlés, les options
suivantes existent également :

- `creerSelection(..., { aleatoire, ordreJoueurs })` : ordre contrôlé, respectant
  le classement en points.
- `creerCourse(..., { aleatoire, rochers })` : positions contrôlées pour trois rochers.
- `jouerAction(..., { aleatoire })`, `jouerReponseDuel(..., { id, aleatoire })`
  et `resultatCourse(..., { aleatoire })` : tirages ou validation du duel.

Ces options sont **réservées au serveur**; le frontend ne doit pas choisir les
résultats aléatoires ou la position des rochers.
