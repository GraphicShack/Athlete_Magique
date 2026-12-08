// Assemble le serveur : Express, Socket.IO, persistance MySQL, auth, bots et moteur de jeu.

import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import express from 'express';
import { Server } from 'socket.io';

import { FabriqueMoteurSimulation } from './adaptateurs/MoteurCourseSimulation.js';
import { DepotMemoire } from './adaptateurs/DepotMemoire.js';
import { BotTactique } from './services/bots/BotTactique.js';
import { ServiceAuthMemoire } from './services/auth/ServiceAuth.js';
import { ServiceInviteMemoire } from './services/auth/ServiceInvite.js';
import { Horloge } from './services/temps/Horloge.js';
import { RegistreSalons } from './services/salons/RegistreSalons.js';
import { EnregistreurParties } from './services/salons/EnregistreurParties.js';
import { Sessions } from './sockets/Sessions.js';
import { DiffuseurSocket } from './sockets/DiffuseurSocket.js';
import { brancherSockets } from './sockets/brancherSockets.js';
import { ControleurSalon } from './controllers/ControleurSalon.js';
import { ControleurPartie } from './controllers/ControleurPartie.js';
import { creerMiddlewareCorsPersistance, creerRouteurPersistance } from './routes/routesPersistance.js';

export function creerApplication({
  config,
  fabriqueMoteur = new FabriqueMoteurSimulation(), // personne 1 : remplacer par la fabrique de game-engine
  strategieBot = new BotTactique(), // personne 4 : stratégie de bots couvrant les 10 personnages
  depot = new DepotMemoire(), // personne 4 : DepotMySQL en exécution locale
  serviceAuth = new ServiceAuthMemoire({
    jwtSecret: config?.auth?.jwtSecret ?? 'athlete_magique_dev_secret',
    jwtExpiresIn: config?.auth?.jwtExpiresIn ?? '7d',
  }),
  serviceInvite = new ServiceInviteMemoire(),
  horloge = new Horloge(),
  tirer = Math.random,
  typeBd = 'memoire',
}) {
  const sessions = new Sessions();
  const diffuseur = new DiffuseurSocket(sessions);
  const enregistreur = new EnregistreurParties(depot);

  const registre = new RegistreSalons({
    dependances: { fabriqueMoteur, strategieBot, horloge, tirer, delaiGrace: config.delaiGrace },
    observateurs: [diffuseur, enregistreur],
  });
  const controleurs = {
    salon: new ControleurSalon({ registre, sessions, diffuseur, serviceInvite }),
    partie: new ControleurPartie({ registre }),
  };

  const app = express();
  const serveurHttp = createServer(app);
  const io = new Server(serveurHttp, { cors: { origin: config.originesPermises } });

  app.use(creerMiddlewareCorsPersistance(config.originesPermises));
  app.use('/api', creerRouteurPersistance({ depot, serviceAuth, serviceInvite, typeBd }));

  servirFront(app, config.dossierInterface);
  brancherSockets(io, { sessions, controleurs, serviceAuth, serviceInvite });

  return {
    registre,
    enregistreur,
    serveurHttp,
    io,
    // Renvoie le port (utile avec le port 0 des tests).
    demarrer: () =>
      new Promise((resolu) => {
        serveurHttp.listen(config.port, config.hote, () => resolu(serveurHttp.address().port));
      }),
    arreter: () =>
      new Promise((resolu) => {
        io.close(() => resolu());
        serveurHttp.closeAllConnections(); // sinon une connexion « keep-alive » garde le serveur ouvert
      }),
  };
}

// Si l'interface est construite (build:enligne), le serveur la donne aussi.
function servirFront(app, dossier) {
  const pageIndex = join(dossier, 'index.html');
  if (!existsSync(pageIndex)) return;
  app.use(express.static(dossier));
  // Les pages (/course…) sont gérées par React.
  app.use((requete, reponse, suivant) => {
    if (requete.method !== 'GET' || requete.path.startsWith('/api') || requete.path.startsWith('/socket.io')) {
      suivant();
      return;
    }
    reponse.sendFile(pageIndex);
  });
}
