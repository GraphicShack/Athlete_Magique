import { piste } from './piste.js';

// Le total du championnat contient déjà les primes et les étoiles de la course.
export function bilan(numero = 3) {
  const p = piste(31, 31, 24);
  p.course = { numero, nombreCourses: 3 };
  p.finie = true;
  p.arrivees = ['a', 'b'];
  Object.assign(p.joueurs[0], { nom: 'Alice', numero: 1, bot: false,
    points: 9, victoires: 1, place: 1, pointsCourse: numero + 2 });
  Object.assign(p.joueurs[1], { nom: 'Bob', numero: 2, bot: true,
    points: 6, victoires: 0, place: 2, pointsCourse: numero });
  Object.assign(p.joueurs[2], { nom: 'Camille', numero: 3, bot: false,
    points: 7, victoires: 0, etoiles: 1 });
  return p;
}

export function deuxProprietaires() {
  const p = piste(31, 16, 31, 21);
  p.finie = true;
  p.arrivees = ['a', 'c'];
  for (const pion of [p.joueurs[0], p.joueurs[2]]) {
    Object.assign(pion, { idJoueur: 'A', nom: 'Alice', numero: 1, bot: false, points: 12, victoires: 1 });
  }
  for (const pion of [p.joueurs[1], p.joueurs[3]]) {
    Object.assign(pion, { idJoueur: 'B', nom: 'Bob', numero: 2, bot: true, points: 7, victoires: 1 });
  }
  Object.assign(p.joueurs[0], { place: 1, pointsCourse: 4, etoiles: 2 });
  Object.assign(p.joueurs[2], { place: 2, pointsCourse: 2, etoiles: 1 });
  return p;
}
