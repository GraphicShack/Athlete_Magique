// Responsabilité : le plateau : 30 cases en serpentin sur 4 rangées, du Départ à l'Arrivée.
// Inspiration : le jeu de société « Magical Athlete » (règles, persos, plateau), manuel : https://gamers-hq.de/media/pdf/g0/6d/14/How-to-play-MAGICAL-ATHLETE.pdf

import CasePiste from './CasePiste.jsx';
import Jeton from '@/components/commun/jeu/Jeton.jsx';
import { obtenirPiste } from '@/services/regles.js';
import { positionSurPiste, RANG_DEPART, RANG_ARRIVEE } from '@/utils/piste/dispositionPiste.js';
import { Plateau, Depart, Arrivee, Nom, Jetons } from './Piste.styles.js';

// les chiffres de la piste, ça vient du service
const PISTE = obtenirPiste();

// [1, 2, 3, …, 30]
const NUMEROS = Array.from({ length: PISTE.nombreCases }, (_, i) => i + 1);

// la place dans la grille du Départ pis de l'Arrivée
const placeDans = (rang) => {
  const { colonne, rangee } = positionSurPiste(rang);
  return { $colonne: colonne, $rangee: rangee };
};

// le Départ, les 30 cases pis l'Arrivée, avec les jetons dessus
function Piste({ jetons = [], rochers = [], numerosVisibles = true }) {
  // les jetons sur une case, ou null si y'en a pas
  const jetonsSur = (position) => {
    const presents = jetons.filter((j) => j.position === position);
    return presents.length > 0 ? presents.map((j) => <Jeton key={j.id} {...j} />) : null;
  };

  // le type d'une case selon son numéro
  const typeCase = (numero) => {
    if (PISTE.casesEtoile.includes(numero)) return 'etoile';
    if (rochers.includes(numero)) return 'rocher';
    return 'normale';
  };

  // les jetons qui arrivent sont ceux qui dépassent la dernière case
  const arrives = jetons.filter((j) => j.position > PISTE.nombreCases);

  return (
    <Plateau>
      <Depart {...placeDans(RANG_DEPART)}>
        <Nom>Départ</Nom>
        <Jetons>{jetonsSur(0)}</Jetons>
      </Depart>

      {NUMEROS.map((numero) => (
        <CasePiste key={numero} numero={numero} type={typeCase(numero)} numeroVisible={numerosVisibles}>
          {jetonsSur(numero)}
        </CasePiste>
      ))}

      <Arrivee {...placeDans(RANG_ARRIVEE)} aria-label="Ligne d'arrivée">
        <Nom>Arrivée</Nom>
        {arrives.length > 0 && (
          <Jetons>
            {arrives.map((j) => (
              <Jeton key={j.id} {...j} />
            ))}
          </Jetons>
        )}
      </Arrivee>
    </Plateau>
  );
}

export default Piste;
