// Outils des tests : un salon, un espion et un humain qui joue tout seul.

import { RegistreSalons } from '../../src/services/salons/RegistreSalons.js';
import { ObservateurSalon } from '../../src/services/salons/ObservateurSalon.js';
import { FabriqueMoteurSimulation } from '../../src/adaptateurs/MoteurCourseSimulation.js';
import { BotSimple } from '../../src/adaptateurs/BotSimple.js';
import { HorlogeManuelle } from './HorlogeManuelle.js';

export const GRACE = 20_000;

export class Espion extends ObservateurSalon {
  evenements = [];

  salonChange(salon) {
    this.evenements.push({ type: 'salon', statut: salon.statut });
  }

  selectionChangee() {
    this.evenements.push({ type: 'selection' });
  }

  courseChangee() {
    this.evenements.push({ type: 'course' });
  }

  courseFinie(salon, resultat) {
    this.evenements.push({ type: 'fin', resultat });
  }

  avis(salon, avis) {
    this.evenements.push({ type: 'avis', avis });
  }

  membreRetire(salon, idMembre, avis) {
    this.evenements.push({ type: 'retire', idMembre, avis });
  }

  salonFerme(salon, avis) {
    this.evenements.push({ type: 'ferme', avis });
  }

  partieTerminee(salon, partie) {
    this.evenements.push({ type: 'terminee', partie });
  }

  de(type) {
    return this.evenements.filter((evenement) => evenement.type === type);
  }
}

export function preparerSalon({ pseudoHote = 'Alec', strategieBot = new BotSimple(), fabriqueMoteur = new FabriqueMoteurSimulation() } = {}) {
  const horloge = new HorlogeManuelle();
  const espion = new Espion();
  const registre = new RegistreSalons({
    dependances: { fabriqueMoteur, strategieBot, horloge, delaiGrace: GRACE },
    observateurs: [espion],
  });
  const salon = registre.creer(pseudoHote);
  return { salon, horloge, espion, registre };
}

// Clique la 1re action permise, comme l'interface.
export function jouerHumain(salon, idMembre) {
  if (salon.statut === 'selection') {
    const vue = salon.vueSelection(idMembre);
    if (!salon.membre(idMembre) || !vue.idChoisit || vue.idChoisit !== vue.idMoi) return false;
    const libre = vue.personnagesTires.find((id) => !vue.choix.some(({ idPersonnage }) => idPersonnage === id));
    salon.choisirPersonnage(idMembre, libre);
    return true;
  }
  if (salon.statut === 'course') {
    const vue = salon.vueCourse(idMembre);
    if (vue.duel) {
      if (vue.duel.valeurs || vue.duel.idDuelliste !== vue.idMoi) return false;
      salon.repondreDuel(idMembre, true);
      return true;
    }
    const [action] = vue.tour.actions;
    if (vue.idActif !== vue.idMoi || !action) return false;
    salon.jouerAction(idMembre, action.type, action.ciblesPossibles?.[0]);
    return true;
  }
  if (salon.statut === 'fin' && salon.resultatCourse().numero < salon.resultatCourse().nombreCourses) {
    salon.courseSuivante(); // le bouton « Course suivante »
    return true;
  }
  return false;
}

export function jouerJusqua(salon, horloge, idsHumains, condition, maxEtapes = 20_000) {
  for (let etape = 0; etape < maxEtapes; etape += 1) {
    if (condition()) return;
    const quelquUnAJoue = idsHumains.some((id) => jouerHumain(salon, id));
    if (!quelquUnAJoue) horloge.avancer(500);
  }
  throw new Error("La partie n'a jamais atteint la condition attendue.");
}
