// Responsabilité : le texte affiché pendant le tour d'un autre.

// joueur = son nom, bot = c'est un bot, blague = on troll, juste pour un bot
export function texteAttente({ joueur, bot, blague }) {
  if (!bot) return `${joueur} complète son tour.`;
  if (blague) return 'Je sais où tu vis lol';
  return `Le joueur ${joueur} complète son tour.`;
}
