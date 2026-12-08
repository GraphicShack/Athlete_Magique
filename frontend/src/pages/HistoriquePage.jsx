// Responsabilité : historique des parties passées d'un utilisateur connecté (/historique).

import { useEffect, useState } from 'react';
import EnTetePage from '@/components/commun/ui/EnTetePage.jsx';
import Panneau from '@/components/commun/ui/Panneau.jsx';
import MessageVide from '@/components/commun/ui/MessageVide.jsx';
import Bouton from '@/components/commun/ui/Bouton.jsx';
import Etiquette from '@/components/commun/ui/Etiquette.jsx';
import { Page } from '@/components/commun/ui/MiseEnPage.js';
import { Tableau, Titre, Ligne, Chiffre, Joueur } from '@/components/commun/ui/Tableau.styles.js';
import { texteDate } from '@/utils/classement/texteDate.js';
import useBoite from '@/hooks/useBoite.js';
import { obtenirHistorique, profilChargeRecu, utilisateurRecu } from '@/services/serveur/auth.js';
import CHEMINS from '@/chemins.js';
import { Actions, DateCell, ScoreCell, SousTitre, StatutCell, Zone } from './HistoriquePage.styles.js';

const STATUTS = {
  finished: 'Terminée',
  abandoned: 'Abandonnée',
  in_progress: 'En cours',
  waiting: 'En attente',
};

function HistoriquePage() {
  const utilisateur = useBoite(utilisateurRecu);
  const profilCharge = useBoite(profilChargeRecu);
  const [etat, setEtat] = useState('chargement');
  const [donnees, setDonnees] = useState({ total: 0, parties: [] });
  const [erreur, setErreur] = useState(null);

  const charger = async () => {
    setEtat('chargement');
    setErreur(null);
    try {
      const res = await obtenirHistorique();
      setDonnees(res);
      setEtat('pret');
    } catch (err) {
      setErreur(err.message);
      setEtat('erreur');
    }
  };

  useEffect(() => {
    if (!profilCharge) {
      setEtat('chargement');
      return;
    }
    if (!utilisateur) {
      setEtat('non-connecte');
      return;
    }
    charger();
  }, [profilCharge, utilisateur]);

  return (
    <Page>
      <EnTetePage lien={{ libelle: "Retour à l'accueil", to: CHEMINS.accueil }}>
        <h1>Historique des parties</h1>
      </EnTetePage>

      <SousTitre>
        {utilisateur
          ? `Parties enregistrées pour ${utilisateur.pseudo} (${donnees.total} au total).`
          : 'Connectez-vous avec un compte pour consulter votre historique de parties.'}
      </SousTitre>

      <Panneau titre="Mes parties" teinte="pointage" enEvidence>
        <Zone>
          {etat === 'non-connecte' && (
            <>
              <MessageVide role="status">Vous devez être connecté avec un compte pour voir votre historique.</MessageVide>
              <Actions>
                <Bouton to={CHEMINS.accueil}>Se connecter</Bouton>
              </Actions>
            </>
          )}

          {etat === 'chargement' && <MessageVide role="status">Chargement de l'historique…</MessageVide>}

          {etat === 'erreur' && (
            <>
              <MessageVide role="alert">{erreur ?? "Impossible de charger l'historique."}</MessageVide>
              <Actions>
                <Bouton onClick={charger}>Réessayer</Bouton>
              </Actions>
            </>
          )}

          {etat === 'pret' && donnees.parties.length === 0 && (
            <MessageVide role="status">Aucune partie enregistrée pour l'instant.</MessageVide>
          )}

          {etat === 'pret' && donnees.parties.length > 0 && (
            <Tableau>
              <thead>
                <tr>
                  <Titre $largeur="5rem">Salon</Titre>
                  <Titre>Participants</Titre>
                  <Titre $largeur="7.5rem" $cacheSurCell>Statut</Titre>
                  <Titre $largeur="4.5rem" $droite>Rang</Titre>
                  <Titre $largeur="4.5rem" $droite>Score</Titre>
                  <Titre $largeur="8rem" $droite $cacheSurCell>Date</Titre>
                </tr>
              </thead>
              <tbody>
                {donnees.parties.map((partie) => (
                  <Ligne key={partie.id} $enEvidence={partie.gagnant}>
                    <td>{partie.code}</td>
                    <Joueur scope="row">
                      {partie.joueurs.map((j) => `${j.pseudo} (${j.points})`).join(', ')}
                    </Joueur>
                    <StatutCell>
                      <Etiquette>{STATUTS[partie.statut] ?? partie.statut}</Etiquette>
                    </StatutCell>
                    <Chiffre $droite>{partie.monRang ?? '—'}</Chiffre>
                    <ScoreCell $droite>{partie.monScore}</ScoreCell>
                    <DateCell>{texteDate(partie.termineeLe ?? partie.creeeLe)}</DateCell>
                  </Ligne>
                ))}
              </tbody>
            </Tableau>
          )}
        </Zone>
      </Panneau>
    </Page>
  );
}

export default HistoriquePage;
