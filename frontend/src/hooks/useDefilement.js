// Responsabilité : gère le défilement du carrousel (glisser, pavé tactile, calage sur une carte).

import { useEffect, useRef, useState } from 'react';
import { modulo, ecartCirculaire } from '@/utils/placement.js';

const SENSIBILITE_GLISSER = 1.4; // glisser d'une largeur de carte avance d'environ 1,4 carte
const SENSIBILITE_MOLETTE = 1 / 180; // nombre de cartes avancées par pixel de pavé tactile
const DELAI_CALAGE = 140; // ms sans mouvement du pavé avant de se caler sur une carte
const SEUIL_CLIC = 5; // px : un déplacement plus petit est un simple clic

// send back la position du carrousel, aller pis les gestionnaires à mettre sur la scène
function useDefilement({ indexActif, total, onChange }) {
  const [position, setPosition] = useState(indexActif); // position affichée (décimale)
  const [enMouvement, setEnMouvement] = useState(false); // true pendant un glisser ou un défilement

  const glisser = useRef(null); // infos du glisser en cours (point de départ…)
  const minuterie = useRef(null); // minuterie du calage après le pavé tactile
  const positionActuelle = useRef(position); // dernière position connue, même entre deux rendus

  // change la position pour l'affichage pis pour les calculs en même temps
  function deplacer(nouvellePosition) {
    positionActuelle.current = nouvellePosition;
    setPosition(nouvellePosition);
  }

  // aller à une place, ça continue sans fin des deux bords, puis prévenir la page
  function aller(place) {
    deplacer(place);
    onChange(modulo(place, total));
  }

  // se caler sur la carte la plus proche
  function caler() {
    setEnMouvement(false);
    aller(Math.round(positionActuelle.current));
  }

  // si la page change de carte elle-même, on y va par le chemin le plus court
  useEffect(() => {
    if (enMouvement) return;
    const ecart = ecartCirculaire(indexActif - positionActuelle.current, total);
    deplacer(positionActuelle.current + ecart);
  }, [indexActif, enMouvement, total]);

  // on arrête la minuterie si le carrousel disparaît
  useEffect(() => () => clearTimeout(minuterie.current), []);

  // --- glisser avec le doigt ou la souris

  // doigt ou souris posé -> on retient le point de départ
  function surAppui(evenement) {
    const largeurCarte = evenement.currentTarget.firstElementChild.offsetWidth;
    glisser.current = { departX: evenement.clientX, departPosition: position, largeurCarte, aBouge: false };
  }

  // doigt ou souris qui bouge -> les cartes suivent
  function surDeplacement(evenement) {
    if (!glisser.current) return;
    const { departX, departPosition, largeurCarte, aBouge } = glisser.current;
    const distance = evenement.clientX - departX;

    if (!aBouge) {
      if (Math.abs(distance) < SEUIL_CLIC) return; // encore un clic, pas un glisser
      glisser.current.aBouge = true;
      setEnMouvement(true);
      // la scène reçoit le mouvement même si le pointeur sort
      evenement.currentTarget.setPointerCapture(evenement.pointerId);
    }

    // glisser vers la gauche fait avancer
    deplacer(departPosition - (distance / largeurCarte) * SENSIBILITE_GLISSER);
  }

  // doigt ou souris relâché -> on se cale sur une carte si on a vraiment glissé
  function surRelache() {
    const avaitBouge = glisser.current?.aBouge;
    glisser.current = null;
    if (avaitBouge) caler();
  }

  // après un glisser, le relâchement compte pas comme un clic sur une carte
  function surClicCapture(evenement) {
    if (enMouvement) evenement.stopPropagation();
  }

  // --- pavé tactile, on suit le mouvement de côté puis on se cale après une pause

  function surMolette(evenement) {
    if (Math.abs(evenement.deltaX) <= Math.abs(evenement.deltaY)) return;
    setEnMouvement(true);
    deplacer(positionActuelle.current + evenement.deltaX * SENSIBILITE_MOLETTE);
    clearTimeout(minuterie.current);
    minuterie.current = setTimeout(caler, DELAI_CALAGE);
  }

  // le carrousel met les gestionnaires sur la scène avec <Scene {...gestionnaires}>
  return {
    position,
    enMouvement,
    aller,
    gestionnaires: {
      onPointerDown: surAppui,
      onPointerMove: surDeplacement,
      onPointerUp: surRelache,
      onPointerCancel: surRelache,
      onClickCapture: surClicCapture,
      onWheel: surMolette,
    },
  };
}

export default useDefilement;
