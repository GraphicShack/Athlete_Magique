// Assemble le serveur : Express, Socket.IO et les vraies classes (seul endroit où on les choisit).

import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import express from 'express';
import { Server } from 'socket.io';

import { FabriqueMoteurSimulation } from './adaptateurs/MoteurCourseSimulation.js';
import { BotSimple } from './adaptateurs/BotSimple.js';
import { DepotMemoire } from './adaptateurs/DepotMemoire.js';
import { Horloge } from './services/temps/Horloge.js';
import { RegistreSalons } from './services/salons/RegistreSalons.js';
import { EnregistreurParties } from './services/salons/EnregistreurParties.js';
import { Sessions } from './sockets/Sessions.js';
import { DiffuseurSocket } from './sockets/DiffuseurSocket.js';
import { brancherSockets } from './sockets/brancherSockets.js';
import { ControleurSalon } from './controllers/ControleurSalon.js';
import { ControleurPartie } from './controllers/ControleurPartie.js';
import { creerRoutesHonneur } from './routes/routesHonneur.js';

export function creerApplication({
  config,
  fabriqueMoteur = new FabriqueMoteurSimulation(), // personne 1 : remplacer par la fabrique de game-engine
  strategieBot = new BotSimple(), // personne 4 : remplacer par sa stratégie de bots
  depot = new DepotMemoire(), // personne 4 : remplacer par le dépôt MySQL
  horloge = new Horloge(),
  tirer = Math.random,
}) {
  const sessions = new Sessions();
  const diffuseur = new DiffuseurSocket(sessions);
  const registre = new RegistreSalons({
    dependances: { fabriqueMoteur, strategieBot, horloge, tirer, delaiGrace: config.delaiGrace },
    observateurs: [diffuseur, new EnregistreurParties(depot)],
  });
  const controleurs = {
    salon: new ControleurSalon({ registre, sessions, diffuseur }),
    partie: new ControleurPartie({ registre }),
  };

  const app = express();
  const serveurHttp = createServer(app);
  const io = new Server(serveurHttp, { cors: { origin: config.originesPermises } });

  app.use(autoriserOrigines(config.originesPermises));
  app.use('/api', creerRoutesHonneur(depot));
  servirFront(app, config.dossierInterface);
  brancherSockets(io, { sessions, controleurs });

  return {
    registre,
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

// CORS pour le REST (Socket.IO a le sien).
function autoriserOrigines(originesPermises) {
  return (requete, reponse, suivant) => {
    const origine = requete.headers.origin;
    if (origine && (originesPermises === true || originesPermises.includes(origine))) {
      reponse.setHeader('Access-Control-Allow-Origin', origine);
      reponse.setHeader('Vary', 'Origin');
    }
    suivant();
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
