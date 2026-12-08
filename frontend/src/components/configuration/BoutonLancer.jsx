// Responsabilité : choisit le bouton du bas du salon (Lancer, il manque du monde, ou en attente de l'hôte).

import Bouton from '@/components/commun/ui/Bouton.jsx';

// send back le bon bouton, « Lancer » appelle onLancer
// reçoit estHote, assezDeJoueurs pis onLancer
function BoutonLancer({ estHote, assezDeJoueurs, onLancer }) {
  if (!estHote) return <Bouton disabled>En attente de l’hôte…</Bouton>;
  if (!assezDeJoueurs) return <Bouton disabled>Il faut au moins 2 joueurs</Bouton>;
  return <Bouton onClick={onLancer}>Lancer la partie</Bouton>;
}

export default BoutonLancer;
