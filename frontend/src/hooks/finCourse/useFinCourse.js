// Responsabilité : donne la fin de course à la page, avec le perso complet de chaque joueur.

import useBoite from '@/hooks/useBoite.js';
import { finRecue } from '@/services/serveur/finCourse.js';
import { lireFinCourse } from '@/utils/finCourse/lireFinCourse.js';

// send back numero, nombreCourses, joueurs pis ordreChoix, ou null si aucune course est finie
function useFinCourse() {
  const fin = useBoite(finRecue);
  return lireFinCourse(fin);
}

export default useFinCourse;
