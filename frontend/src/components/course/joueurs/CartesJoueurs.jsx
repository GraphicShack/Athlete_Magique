// Responsabilité : place des joueurs côte à côte, avec quelque chose sous chaque carte (un dé, un bouton…).

import CarteEnCourse from './CarteEnCourse.jsx';
import { Grille, Colonne, Carte } from './CartesJoueurs.styles.js';

// reçoit joueurs, idEnEvidence pis children, une fonction qui donne ce qui va sous chaque carte
function CartesJoueurs({ joueurs, idEnEvidence, children }) {
  return (
    <Grille>
      {joueurs.map((joueur) => (
        <Colonne key={joueur.id}>
          <Carte>
            <CarteEnCourse joueur={joueur} actif={joueur.id === idEnEvidence} />
          </Carte>
          {children(joueur)}
        </Colonne>
      ))}
    </Grille>
  );
}

export default CartesJoueurs;
