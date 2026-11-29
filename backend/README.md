# Serveur en ligne d'Athlète Magique

Le serveur fait jouer une partie à plusieurs ordis : les salons, qui joue quand, les bots, les déconnexions.
Il **ne connaît aucune règle d'une course**. Il les demande au moteur de jeu (personne 1) par un contrat.

```
 Navigateur (React) ──Socket.IO──► serveur en ligne ──contrat──► moteur de jeu    (personne 1)
        ▲                                │          ──contrat──► stratégie bots   (personne 4)
        └────── état au complet ─────────┘          ──contrat──► base de données  (personne 4)
```

## Démarrer

```bash
cd backend
npm install
npm start          # ou « npm run dev » : redémarre tout seul quand on modifie un fichier
npm test           # les tests (aucune installation de plus : c'est node:test)
```

Puis, dans un autre terminal, l'interface branchée sur ce serveur :

```bash
cd frontend
npm install
npm run dev:enligne    # (« npm run dev » utilise encore le faux serveur, pour travailler l'interface)
```

### Pour la présentation : jouer sur plusieurs ordis

Un seul ordi fait tout. Les autres ont juste besoin d'un navigateur.

```bash
cd frontend && npm run build:enligne     # construit l'interface (frontend/dist)
cd ../backend && npm start               # le serveur donne aussi l'interface
```

Le serveur affiche ses adresses :

```
Serveur d'Athlète Magique démarré sur le port 3001.
  Sur ce PC :        http://localhost:3001
  Sur le réseau :    http://192.168.1.20:3001     ← les autres ordis ouvrent celle-là
```

- Tous les ordis doivent être sur **le même réseau** (même Wi-Fi). Le Wi-Fi de l'université bloque parfois
  les connexions entre ordis. Dans ce cas, utiliser le partage de connexion d'un cellulaire.
- **Windows** demande la première fois d'autoriser Node.js sur le réseau : cocher « Réseaux privés » et accepter.
- Chaque onglet est un joueur différent. On peut donc essayer à 2 sur le même ordi.

Les réglages (port, délai de grâce, CORS) sont dans `.env.example`.

### Un lien fixe (toujours le même)

L'adresse `http://192.168.x.x:3001` change avec le réseau. Pour un lien qui ne change jamais, et qui marche
même sur le Wi-Fi de l'université :

**Option 1 : ngrok (le serveur roule sur ton PC).**
1. Créer un compte gratuit sur ngrok.com, installer ngrok, puis `ngrok config add-authtoken <ton jeton>`.
2. Dans le tableau de bord ngrok, « Domains » : ton domaine gratuit (ex. `abc123.ngrok-free.dev`). Il ne change jamais.
3. `npm run build:enligne` (frontend), `npm start` (backend), puis `ngrok http --url=abc123.ngrok-free.dev 3001`.
4. Tout le monde ouvre `https://abc123.ngrok-free.dev`. La 1re fois, ngrok affiche un avertissement : cliquer « Visit Site ».

**Option 2 : Render (le serveur roule en ligne, ton PC peut être fermé).**
1. Sur render.com, « New Web Service », relier le dépôt GitHub, branche à déployer.
2. Build command : `cd frontend && npm ci && npm run build:enligne && cd ../backend && npm ci`
3. Start command : `cd backend && npm start` ; plan « Free ».
4. Le lien est `https://<nom>.onrender.com`. Le plan gratuit s'endort après 15 min sans visite et prend environ
   1 min à se réveiller : l'ouvrir quelques minutes avant la présentation. Les scores (en mémoire) sont perdus à chaque réveil.

## Les couches

Chaque couche ne parle qu'à celle d'en dessous. Le domaine (`services/`) ne sait pas que Socket.IO existe.

```
┌───────────────────────────── sockets/ ─────────────────────────────┐
│ brancherSockets : message reçu → contrôleur → réponse (accusé)     │
│ Sessions        : jeton ↔ joueur (la reconnexion)                  │
│ DiffuseurSocket : observe les salons, envoie à chacun SA version   │
└───────────────┬────────────────────────────────────▲───────────────┘
                ▼                                    │ (observateur)
┌──────────── controllers/ ────────────┐             │
│ ControleurSalon, ControleurPartie    │             │
│ vérifient les données, délèguent     │             │
└───────────────┬──────────────────────┘             │
                ▼                                    │
┌─────────────────────────── services/ (le domaine) ─┴──────────────┐
│ RegistreSalons ─crée─► Salon (façade) ──► Partie ──► Phase…       │
│                         joueurs, départs    3 courses   │         │
│                                             classement  ▼         │
│                                                  MoteurCourse     │
└──────────────────────────────────────────────────────┬────────────┘
                                                       ▼
┌──────── contrats/ (interfaces) ────────┐  ┌──── adaptateurs/ (temporaires) ────┐
│ MoteurCourse, FabriqueMoteurCourse     │◄─┤ MoteurCourseSimulation  (pers. 1)  │
│ StrategieBot                           │◄─┤ BotSimple               (pers. 4)  │
│ DepotParties                           │◄─┤ DepotMemoire            (pers. 4)  │
└────────────────────────────────────────┘  └────────────────────────────────────┘
```

`src/application.js` est **le seul endroit** où on choisit les vraies classes (la racine de composition).

## Un clic, du bouton jusqu'à l'écran

Exemple : Zoé clique « Lancer le dé ».

```
Interface      envoyer('tour:action', { type: 'LANCER' })
   │
brancherSockets   trouve la session de ce socket (Zoé, salon KZ4P7Q, joueur j2)
   │
ControleurPartie  vérifie que « type » est un texte → salon.jouerAction('j2', 'LANCER')
   │
Salon → Partie → PhaseCourse   le moteur attend { genre: 'action', idPion: 'j2' } ? Zoé contrôle j2 ? oui
   │
MoteurCourse.jouerAction('j2', 'LANCER')      ← le moteur applique la règle (lance le dé)
   │
PhaseCourse.signaler() → Salon annonce « courseChangee » → DiffuseurSocket
   │                                              envoie partie:etat à chacun (avec SON idMoi)
PhaseCourse.planifierSuite()   prochain à jouer = un bot ? → dans 2 s, la StrategieBot choisit
   │
brancherSockets   callback() → l'interface sait que c'est accepté
```

Refusé à n'importe quelle étape ? Une `ErreurJeu` remonte, et l'interface reçoit `{ erreur: { code, message } }`.

## Les patrons de conception utilisés (utile pour la présentation)

| Patron | Où | Pourquoi |
|---|---|---|
| **État** (GoF) | `Partie` + `PhaseSelection`, `PhaseCourse`, `PhaseFinCourse` | Chaque étape accepte seulement ses demandes. Pas de `switch (statut)` |
| **Observateur** (GoF) | `ObservateurSalon` ; `DiffuseurSocket`, `EnregistreurParties`, `RegistreSalons` | Le salon annonce, sans connaître Socket.IO ni la base de données |
| **Stratégie** (GoF) | `StrategieBot` ; `BotSimple` | On change la façon de jouer des bots sans toucher au serveur. Elle joue aussi pour un humain déconnecté |
| **Fabrique** (GoF) | `FabriqueMoteurCourse` | Une nouvelle course est créée sans savoir quelle classe de moteur est utilisée |
| **Adaptateur** (GoF) | `MoteurCourseSimulation` | Fait passer le moteur temporaire (des fonctions) pour un `MoteurCourse` |
| **Façade** (GoF) | `Salon` | Les contrôleurs ne parlent qu'au salon, jamais à la Partie ni au moteur |
| **Contrôleur** (GRASP) | `ControleurSalon`, `ControleurPartie` | Le lien entre le réseau et le domaine : vérifier, puis déléguer |
| **Créateur** (GRASP) | `RegistreSalons` crée les `Salon` ; `Salon` crée les `MembreSalon` | Celui qui a les données pour initialiser crée l'objet |
| **Spécialiste de l'information** (GRASP) | `Classement` (points), `Selection` (qui choisit), `Sessions` (qui est qui) | Chaque responsabilité va à la classe qui a l'information |
| **Protégé des variations** (GRASP) | `contrats/` | Le moteur, les bots ou la base peuvent changer sans toucher au serveur |
| **Injection de dépendances** (SOLID) | `creerApplication({ fabriqueMoteur, strategieBot, depot, horloge })` | Les tests donnent une fausse horloge (`HorlogeManuelle`) : pas besoin d'attendre 2 s qu'un bot joue |
| **Ouvert/fermé** (SOLID) | `brancherSockets` (table `DEMANDES`) | Ajouter un message = ajouter une ligne |

```plantuml
@startuml
class Salon <<Façade>>
class Partie
abstract class Phase <<État>>
class PhaseSelection
class PhaseCourse
class PhaseFinCourse
interface MoteurCourse
interface StrategieBot <<Stratégie>>
interface DepotParties
interface ObservateurSalon <<Observateur>>
class DiffuseurSocket
class EnregistreurParties

Salon "1" *-- "0..1" Partie
Salon --> "*" ObservateurSalon : annonce
Partie --> Phase : étape en cours
Phase <|-- PhaseSelection
Phase <|-- PhaseCourse
Phase <|-- PhaseFinCourse
PhaseCourse --> MoteurCourse
Partie --> StrategieBot
ObservateurSalon <|.. DiffuseurSocket
ObservateurSalon <|.. EnregistreurParties
EnregistreurParties --> DepotParties
@enduml
```

## Pour la personne 1 : brancher le vrai moteur de jeu

1. Dans `game-engine/`, écrire une classe qui hérite de `MoteurCourse` (`src/contrats/MoteurCourse.js`).
   Le fichier explique chaque méthode. La plus importante est `attente()` : elle dit au serveur ce que la course attend.
2. Écrire une fabrique qui hérite de `FabriqueMoteurCourse` (une seule méthode : `creerCourse`).
3. Dans `src/application.js`, remplacer `new FabriqueMoteurSimulation()` par ta fabrique.
4. `npm test` : si tout passe, ton moteur respecte le contrat.
5. Supprimer `src/adaptateurs/MoteurCourseSimulation.js` et `src/adaptateurs/moteurTemporaire/`.

Le moteur temporaire est un bon exemple. Il vient du faux serveur de l'interface et gère déjà les 10 pouvoirs.

## Pour la personne 4 : les bots et la base de données

- **Bots** : hériter de `StrategieBot` (`src/contrats/StrategieBot.js`), puis la donner à `creerApplication`
  (`strategieBot`). Le serveur décide *quand* le bot joue (vitesse des bots), la stratégie décide *quoi*.
- **MySQL** : hériter de `DepotParties` (`src/contrats/DepotParties.js`). `enregistrerPartie` est appelée à la fin
  de la 3e course, et `meilleursScores` sert `GET /api/honneur`. Ensuite, la donner à `creerApplication` (`depot`).
- **Classement des 3 courses** : il est dans `services/partie/Classement.js` (points, bris d'égalité, ordre de choix).
  Tu peux le reprendre ou le modifier : il a ses propres tests (`test/regles.test.js`).
- **Comptes** : pas encore faits. Pour l'instant, tout le monde est `'invite'` (voir `Partie.annoncerFin`).

## Pour la personne 3 : ce que l'écran peut maintenant afficher

Tout est décrit dans `frontend/README.md` (marque « Serveur prêt ») :

- `salon:avis` : déjà affiché par `BandeauAvis` (« Zoé a quitté la partie… », « L'hôte a quitté… ») ;
- « Quitter la partie » appelle déjà `quitterSalon()` ; il reste `annulerPartie()` et `changerPret()` à mettre dans un bouton ;
- `deconnecte: true` sur les pions d'un joueur remplacé par un bot (affiché « Zoé (bot à sa place) ») ;
- à 2 joueurs : 4 pions, et `idMoi` suit le pion qui doit agir ;
- `salon:etat` = `null` quand je ne suis plus dans un salon.

## Les règles des départs (décidées en équipe)

| Qui | Quand | Ce qui se passe |
|---|---|---|
| un joueur (hôte ou non) | il clique « Quitter la partie » | il part tout de suite |
| un joueur (hôte ou non) | sa connexion coupe | il a 3 s pour revenir (le temps d'un F5) ; après, il est parti |
| un joueur part pendant la partie | c'est l'hôte, ou il ne reste qu'un humain | **victoire par forfait** pour ceux qui restent : la partie s'arrête, écran `/forfait` |
| un joueur part pendant la partie | il reste au moins 2 humains (et l'hôte) | un bot le remplace pour de bon ; il ne peut pas revenir |
| l'hôte part | dans la salle d'attente | le salon ferme (bandeau rouge chez les autres) |
| un joueur part | dans la salle d'attente | il est enlevé du salon |
| n'importe qui | lancer, retirer, course suivante, annuler | permis (décision d'équipe) |

Les 3 s de grâce existent parce que recharger la page coupe la connexion une seconde. On les change avec `DELAI_GRACE_MS`.

## Les tests

```bash
npm test
```

| Fichier | Ce qu'il vérifie |
|---|---|
| `test/regles.test.js` | les pions (2 par joueur à 2), l'ordre de choix aller-retour, le classement et ses égalités |
| `test/salon.test.js` | la salle d'attente : places, bots, plein, retirer, lancer |
| `test/partie.test.js` | 3 courses jusqu'au bout, l'ordre de choix annoncé = l'ordre réel, « pas ton tour », la pause des bots |
| `test/departs.test.js` | victoire par forfait (quitter, déconnexion après 3 s), F5, bot permanent à 3 humains, annuler |
| `test/contrats.test.js` | les interfaces, et les adaptateurs temporaires qui les respectent |
| `test/sockets.test.js` | le vrai serveur avec 2 vrais clients Socket.IO : `idMoi` de chacun, refus, reconnexion par jeton, REST |

Les tests ne dorment jamais : `test/outils/HorlogeManuelle.js` fait avancer le temps sur demande.

## Ce qui est temporaire

| Fichier | Remplacé par |
|---|---|
| `src/adaptateurs/MoteurCourseSimulation.js` + `moteurTemporaire/` | le moteur de `game-engine/` (personne 1) |
| `src/adaptateurs/BotSimple.js` | la stratégie de bots (personne 4) |
| `src/adaptateurs/DepotMemoire.js` | le dépôt MySQL (personne 4) ; les scores sont perdus au redémarrage |
