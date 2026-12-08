// Responsabilité : la liste des pages pis leurs adresses (le routeur).

import { createBrowserRouter } from 'react-router-dom';
import CHEMINS from './chemins.js';
import App from './App.jsx';
import AccueilPage from './pages/AccueilPage.jsx';
import ConfigurationPage from './pages/ConfigurationPage.jsx';
import SelectionPage from './pages/SelectionPage.jsx';
import CoursePage from './pages/CoursePage.jsx';
import FinCoursePage from './pages/FinCoursePage.jsx';
import ClassementPage from './pages/ClassementPage.jsx';
import HistoriquePage from './pages/HistoriquePage.jsx';
import ReglesPage from './pages/ReglesPage.jsx';
import ForfaitPage from './pages/ForfaitPage.jsx';
import IntrouvablePage from './pages/IntrouvablePage.jsx';
import PlantagePage from './pages/PlantagePage.jsx';

// Une ligne par page : son adresse pis le composant à afficher.
const PAGES = [
  { chemin: CHEMINS.accueil, Page: AccueilPage },
  { chemin: CHEMINS.configuration, Page: ConfigurationPage },
  { chemin: CHEMINS.selection, Page: SelectionPage },
  { chemin: CHEMINS.course, Page: CoursePage },
  { chemin: CHEMINS.finCourse, Page: FinCoursePage },
  { chemin: CHEMINS.classement, Page: ClassementPage },
  { chemin: CHEMINS.historique, Page: HistoriquePage },
  { chemin: CHEMINS.regles, Page: ReglesPage },
  { chemin: CHEMINS.forfait, Page: ForfaitPage },
  { chemin: '*', Page: IntrouvablePage }, // toutes les autres adresses
];

// App est la route « parente » : chaque page devient l'une de ses « enfants ».
// errorElement : ce qu'on affiche si une page plante (celui d'App sert si c'est le cadre lui-même).
const routeur = createBrowserRouter([
  {
    element: <App />,
    errorElement: <PlantagePage />,
    children: PAGES.map(({ chemin, Page }) => ({
      path: chemin,
      element: <Page />,
      errorElement: <PlantagePage />,
    })),
  },
]);

export default routeur;
