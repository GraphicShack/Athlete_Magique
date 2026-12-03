// Responsabilité : connexion, inscription, création de salon avec compte, lien historique et déconnexion.

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ChampTexte from '@/components/commun/ui/ChampTexte.jsx';
import Bouton from '@/components/commun/ui/Bouton.jsx';
import useBoite from '@/hooks/useBoite.js';
import useDemande from '@/hooks/useDemande.js';
import {
  connecterCompte,
  deconnecterCompte,
  inscrireCompte,
  utilisateurRecu,
} from '@/services/serveur/auth.js';
import { creerSalon } from '@/services/serveur/salon.js';
import CHEMINS from '@/chemins.js';
import { ActionsConnecte, Bloc, Champs, LienCreer, Message } from './FormulaireCompte.styles.js';

function FormulaireCompte() {
  const utilisateur = useBoite(utilisateurRecu);
  const [modeInscription, setModeInscription] = useState(false);
  const [pseudo, setPseudo] = useState('');
  const [courriel, setCourriel] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const { enCours, erreur, faire } = useDemande();
  const naviguer = useNavigate();

  const surEnvoi = async (evenement) => {
    evenement.preventDefault();
    const reussi = await faire(async () => {
      if (modeInscription) {
        await inscrireCompte({ pseudo, courriel, motDePasse });
      } else {
        await connecterCompte({ courriel, motDePasse });
      }
    });
    if (reussi) {
      setMotDePasse('');
    }
  };

  const jouerAvecCompte = async () => {
    if (!utilisateur) return;
    const reussi = await faire(() => creerSalon(utilisateur.pseudo));
    if (reussi) naviguer(CHEMINS.configuration, { viewTransition: true });
  };

  if (utilisateur) {
    return (
      <Bloc as="div">
        <Message>
          Connecté en tant que <strong>{utilisateur.pseudo}</strong> ({utilisateur.courriel})
        </Message>
        <ActionsConnecte>
          <Bouton onClick={jouerAvecCompte} disabled={enCours}>
            Jouer avec mon compte
          </Bouton>
          <Bouton to={CHEMINS.historique} variante="secondaire">
            Mon historique
          </Bouton>
        </ActionsConnecte>
        {erreur && <Message role="alert">{erreur}</Message>}
        <LienCreer type="button" onClick={() => faire(deconnecterCompte)} disabled={enCours}>
          Se déconnecter
        </LienCreer>
      </Bloc>
    );
  }

  return (
    <Bloc onSubmit={surEnvoi}>
      <Champs>
        {modeInscription && (
          <ChampTexte
            etiquette="Pseudo"
            placeholder="Ex. Champion"
            autoComplete="username"
            value={pseudo}
            onChange={(evenement) => setPseudo(evenement.target.value)}
            required
          />
        )}
        <ChampTexte
          etiquette="Courriel"
          type="email"
          placeholder="nom@mail.com"
          autoComplete="email"
          value={courriel}
          onChange={(evenement) => setCourriel(evenement.target.value)}
          required
        />
        <ChampTexte
          etiquette="Mot de passe"
          type="password"
          autoComplete={modeInscription ? 'new-password' : 'current-password'}
          value={motDePasse}
          onChange={(evenement) => setMotDePasse(evenement.target.value)}
          required
        />
      </Champs>
      <Bouton type="submit" variante="secondaire" disabled={enCours}>
        {modeInscription ? 'Créer mon compte' : 'Se connecter'}
      </Bouton>
      {erreur && <Message role="alert">{erreur}</Message>}
      <LienCreer type="button" onClick={() => setModeInscription((etat) => !etat)}>
        {modeInscription ? 'Déjà inscrit ? Se connecter' : 'Créer un compte'}
      </LienCreer>
    </Bloc>
  );
}

export default FormulaireCompte;
