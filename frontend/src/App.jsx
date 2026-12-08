// Responsabilité : le cadre commun de toutes les pages (fond, musique, messages du serveur, boutons Règles et Paramètres).

import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import AccesParametres from './components/parametres/AccesParametres.jsx';
import AccesRegles from './components/regles/AccesRegles.jsx';
import MusiqueFond from './components/son/MusiqueFond.jsx';
import FondAnime from './components/commun/ui/FondAnime.jsx';
import BandeauAvis from './components/commun/ui/BandeauAvis.jsx';
import useVictoireForfait from './hooks/salon/useVictoireForfait.js';
import useRideauAuHasard from './hooks/useRideauAuHasard.js';
import useAnimationsReduites from './hooks/useAnimationsReduites.js';
import { Cadre, CoinFlottant } from './App.styles.js';

// garde les réglages pis place la page dans le cadre commun
function App() {
  useRideauAuHasard(); // la transition entre les pages

  // les réglages du son sont ici parce que c'est le parent commun de la musique pis des paramètres
  const [musiqueActive, setMusiqueActive] = useState(true);
  const [volume, setVolume] = useState(15); // 0 à 100
  const son = { musiqueActive, setMusiqueActive, volume, setVolume };

  // les numéros sur la piste sont ici parce que les paramètres les changent pis la course les affiche
  const [numerosVisibles, setNumerosVisibles] = useState(true);
  const [animationsReduites, setAnimationsReduites] = useAnimationsReduites();
  const affichage = { numerosVisibles, setNumerosVisibles, animationsReduites, setAnimationsReduites };

  useVictoireForfait(); // un joueur part : ceux qui restent vont à l'écran de victoire

  return (
    <Cadre>
      <FondAnime />

      {/* context = ce que les pages peuvent lire avec useOutletContext */}
      <Outlet context={{ numerosVisibles }} />

      <MusiqueFond active={musiqueActive} volume={volume} />

      {/* Messages du serveur, par-dessus toutes les pages. */}
      <BandeauAvis />

      <CoinFlottant>
        <AccesRegles />
        <AccesParametres son={son} affichage={affichage} />
      </CoinFlottant>
    </Cadre>
  );
}

export default App;
