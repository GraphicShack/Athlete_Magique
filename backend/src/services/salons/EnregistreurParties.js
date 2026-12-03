// Envoie le cycle complet de chaque partie (démarrage, 3 courses, clôture ou abandon) à la base de données.

import { ObservateurSalon } from './ObservateurSalon.js';

export class EnregistreurParties extends ObservateurSalon {
  #depot;
  #filesParSalon = new Map();
  #contextesParSalon = new Map();

  constructor(depot) {
    super();
    this.#depot = depot;
  }

  partieDemarree(salon, info) {
    if (typeof this.#depot.creerPartieEnCours !== 'function') return;

    this.#enfiler(salon.code, async () => {
      const contexte = await this.#depot.creerPartieEnCours(info);
      this.#contextesParSalon.set(salon.code, contexte);
    });
  }

  courseTermineeDetail(salon, detail) {
    if (typeof this.#depot.enregistrerCourse !== 'function') return;

    this.#enfiler(salon.code, async () => {
      const contexte = this.#contextesParSalon.get(salon.code);
      if (!contexte) return;
      await this.#depot.enregistrerCourse({
        ...contexte,
        ...detail,
      });
    });
  }

  membreRemplaceParBot(salon, membre) {
    if (typeof this.#depot.marquerRemplaceParBot !== 'function') return;

    this.#enfiler(salon.code, async () => {
      const contexte = this.#contextesParSalon.get(salon.code);
      if (!contexte) return;
      await this.#depot.marquerRemplaceParBot({
        gameId: contexte.gameId,
        memberKey: membre.id,
        dateDepart: new Date().toISOString(),
      });
    });
  }

  partieAbandonnee(salon, info) {
    if (typeof this.#depot.abandonnerPartie !== 'function') return;

    this.#enfiler(salon.code, async () => {
      const contexte = this.#contextesParSalon.get(salon.code);
      if (!contexte) return;
      this.#contextesParSalon.delete(salon.code);
      await this.#depot.abandonnerPartie({
        ...contexte,
        ...info,
      });
    });
  }

  partieTerminee(salon, partie) {
    this.#enfiler(salon.code, async () => {
      const contexte = this.#contextesParSalon.get(salon.code);
      if (contexte && typeof this.#depot.finaliserPartie === 'function') {
        this.#contextesParSalon.delete(salon.code);
        await this.#depot.finaliserPartie({
          ...contexte,
          partie,
        });
        return;
      }
      await this.#depot.enregistrerPartie(partie);
    });
  }

  async attendreEnregistrements() {
    await Promise.all([...this.#filesParSalon.values()]);
  }

  #enfiler(codeSalon, travail) {
    const precedent = this.#filesParSalon.get(codeSalon) ?? Promise.resolve();
    const suivant = precedent
      .then(() => travail())
      .catch((erreur) => {
        console.error(`[enregistrement] Erreur BD pour le salon ${codeSalon} :`, erreur);
      });
    this.#filesParSalon.set(codeSalon, suivant);
    return suivant;
  }
}
