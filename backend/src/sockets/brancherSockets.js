// Relie chaque message Socket.IO à son contrôleur et résout l'identité (JWT ou session invité).

import { CODES, ErreurJeu } from '../services/erreurs/ErreurJeu.js';
import { nettoyerIdSessionInvite } from '../services/auth/ServiceInvite.js';
import { MESSAGES } from './DiffuseurSocket.js';

// message → contrôleur (s : session, d : données)
function creerDemandes({ salon, partie }) {
  return {
    'salon:creer': (s, d) => salon.creer(s, d),
    'salon:rejoindre': (s, d) => salon.rejoindre(s, d),
    'salon:places': (s, d) => salon.changerPlaces(s, d),
    'salon:vitesse': (s, d) => salon.changerVitesse(s, d),
    'salon:ajouterBot': (s) => salon.ajouterBot(s),
    'salon:retirer': (s, d) => salon.retirer(s, d),
    'salon:pret': (s, d) => salon.changerPret(s, d),
    'salon:lancer': (s) => salon.lancer(s),
    'salon:quitter': (s) => salon.quitter(s),
    'selection:choisir': (s, d) => partie.choisirPersonnage(s, d),
    'tour:action': (s, d) => partie.jouerAction(s, d),
    'duel:repondre': (s, d) => partie.repondreDuel(s, d),
    'course:suivante': (s) => partie.courseSuivante(s),
    'partie:annuler': (s) => partie.annuler(s),
  };
}

// Une erreur imprévue (un bogue) est notée, le joueur voit un message général.
export function reponseErreur(erreur) {
  if (erreur instanceof ErreurJeu) return { erreur: { code: erreur.code, message: erreur.message } };
  console.error('[serveur] Erreur imprévue :', erreur);
  return { erreur: { code: CODES.ERREUR_INTERNE, message: 'Erreur du serveur. Réessaie.' } };
}

async function resoudreIdentite({ jwt, guestSessionId }, { serviceAuth, serviceInvite }) {
  const propreGuestId = nettoyerIdSessionInvite(guestSessionId);

  if (typeof jwt === 'string' && jwt.trim() && serviceAuth) {
    try {
      const compte = await serviceAuth.verifierJeton(jwt.trim());
      return {
        type: 'compte',
        userId: compte.userId,
        guestSessionId: propreGuestId,
        pseudo: compte.pseudo,
      };
    } catch {
      // Jeton invalide ou expiré : repli sur session invité ou anonyme
    }
  }

  if (propreGuestId) {
    const sessionInvite = serviceInvite ? await serviceInvite.trouverSession(propreGuestId) : null;
    return {
      type: 'invite',
      userId: null,
      guestSessionId: propreGuestId,
      pseudo: sessionInvite?.pseudo ?? null,
    };
  }

  return null;
}

export function brancherSockets(io, { sessions, controleurs, serviceAuth = null, serviceInvite = null }) {
  const demandes = creerDemandes(controleurs);

  io.use(async (socket, next) => {
    try {
      socket.data.identite = await resoudreIdentite(socket.handshake.auth ?? {}, { serviceAuth, serviceInvite });
    } catch {
      socket.data.identite = null;
    }
    next();
  });

  io.on('connection', (socket) => {
    const session = sessions.ouvrir(socket, socket.handshake.auth?.jeton, socket.data.identite);
    socket.emit(MESSAGES.JETON, session.jeton);
    controleurs.salon.reconnecter(session); // s'il était déjà dans un salon, il y revient
    if (!session.estDansUnSalon) socket.emit(MESSAGES.SALON, null); // ex. il a abandonné pendant son absence

    socket.on('session:authentifier', async (donnees, repondre) => {
      const accuser = typeof repondre === 'function' ? repondre : () => {};
      try {
        const identite = await resoudreIdentite(donnees ?? {}, { serviceAuth, serviceInvite });
        session.identite = identite;
        accuser();
      } catch (erreur) {
        accuser(reponseErreur(erreur));
      }
    });

    Object.entries(demandes).forEach(([message, traiter]) => {
      socket.on(message, async (donnees, repondre) => {
        const accuser = typeof repondre === 'function' ? repondre : () => {};
        try {
          await traiter(session, donnees && typeof donnees === 'object' ? donnees : {});
          accuser();
        } catch (erreur) {
          accuser(reponseErreur(erreur));
        }
      });
    });

    socket.on('disconnect', () => {
      // Un nouvel onglet a peut-être repris la session.
      if (!sessions.estActive(session, socket)) return;
      sessions.deconnecter(session);
      controleurs.salon.deconnecter(session);
    });
  });
}
