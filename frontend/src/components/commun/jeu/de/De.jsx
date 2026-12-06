// Responsabilité : le dé 3D qui roule pis qui prévient quand il s'arrête.
// Inspiration : CodePen « 3D Dice with CSS » de jico, https://codepen.io/jico/pen/wvMpgog (code refait pour le projet).

import { Eclat, Scene, Cube, Face, Emplacement, Point, PlaceDe } from './De.styles.js';

// où sont les points pour chaque face, dans une grille 3 × 3 numérotée de 0 à 8
const POINTS = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

// où est chaque face sur le cube, pis comment tourner le cube pour l'amener devant. rx pis ry en degrés
const FACES = [
  { valeur: 1, place: 'rotateY(0deg)', rx: 0, ry: 0 },
  { valeur: 6, place: 'rotateY(180deg)', rx: 0, ry: 180 },
  { valeur: 3, place: 'rotateY(90deg)', rx: 0, ry: -90 },
  { valeur: 4, place: 'rotateY(-90deg)', rx: 0, ry: 90 },
  { valeur: 2, place: 'rotateX(90deg)', rx: -90, ry: 0 },
  { valeur: 5, place: 'rotateX(-90deg)', rx: 90, ry: 0 },
];

// le dé, s'il roule il appelle onArret à la fin
// reçoit valeur, roule pis onArret. valeur null = juste la place du dé
function De({ valeur, roule, onArret }) {
  if (!valeur) return <PlaceDe aria-hidden="true" />;

  const visee = FACES.find((face) => face.valeur === valeur) ?? FACES[0];

  return (
    <Eclat>
      <Scene role="img" aria-label={`Dé : ${valeur}`}>
        <Cube
          $roule={roule}
          style={{ '--rx': `${visee.rx}deg`, '--ry': `${visee.ry}deg` }}
          onAnimationEnd={onArret}
        >
          {FACES.map(({ valeur: v, place }) => (
            <Face key={v} style={{ '--place': place }} aria-hidden="true">
              {Array.from({ length: 9 }, (_, i) => (
                <Emplacement key={i}>{POINTS[v].includes(i) && <Point />}</Emplacement>
              ))}
            </Face>
          ))}
        </Cube>
      </Scene>
    </Eclat>
  );
}

export default De;
