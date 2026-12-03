-- ============================================================================
-- Athlète Magique (INF1011) — Seed des 10 personnages officiels
-- Source officielle : frontend/src/data/personnages/personnages.js
-- Script idempotent (ON DUPLICATE KEY UPDATE) compatible DreamHost / MySQL 8.0
-- ============================================================================

SET NAMES utf8mb4;

INSERT INTO characters (id, name, initials, power_description, power_timing, is_active)
VALUES
  (
    'banana',
    'Banana',
    'BA',
    'Lorsqu’un personnage me dépasse, il trébuche à la fin de son déplacement.',
    'passive',
    TRUE
  ),
  (
    'lievre',
    'Lièvre',
    'LI',
    'J’ajoute 2 cases à mon déplacement principal. Toutefois, si je commence mon tour seul en tête, je saute mon déplacement principal.',
    'movement',
    TRUE
  ),
  (
    'centaure',
    'Centaure',
    'CE',
    'Chaque personnage que je dépasse pendant mon déplacement recule de 2 cases, sans jamais reculer au-delà de la case Départ.',
    'movement',
    TRUE
  ),
  (
    'flipflop',
    'Flip Flop',
    'FF',
    'Je peux renoncer à mon lancer de dé et échanger ma position avec celle d’un autre personnage. Cet échange est une téléportation.',
    'dice_roll',
    TRUE
  ),
  (
    'hypnotiste',
    'Hypnotiste',
    'HY',
    'Avant mon déplacement principal, je peux téléporter un personnage sur ma case.',
    'turn_start',
    TRUE
  ),
  (
    'partyanimal',
    'Party Animal',
    'PA',
    'Avant mon déplacement principal, tous les autres personnages se déplacent de 1 case vers moi. J’ajoute ensuite 1 case à mon déplacement pour chaque personnage qui partage ma case.',
    'turn_start',
    TRUE
  ),
  (
    'magicien',
    'Magicien',
    'MA',
    'Je peux relancer le dé de mon déplacement principal jusqu’à 2 fois. Je dois conserver le résultat de mon dernier lancer.',
    'dice_roll',
    TRUE
  ),
  (
    'scientifique',
    'Scientifique Fusé',
    'SF',
    'Après mon lancer final, je peux doubler mon déplacement principal. Si je le fais, je trébuche après mon déplacement.',
    'dice_roll',
    TRUE
  ),
  (
    'bouche',
    'B.O.U.C.H.E.',
    'BO',
    'Lorsque je m’arrête sur une case occupée par exactement un autre personnage, celui-ci est éliminé de la course.',
    'stop_on_tile',
    TRUE
  ),
  (
    'duelliste',
    'Duelliste',
    'DU',
    'Lorsqu’un autre personnage partage ma case, je peux déclarer un duel. Chacun lance un dé : le plus haut avance de 2 cases. Je gagne les égalités.',
    'shared_tile',
    TRUE
  )
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  initials = VALUES(initials),
  power_description = VALUES(power_description),
  power_timing = VALUES(power_timing),
  is_active = VALUES(is_active);
