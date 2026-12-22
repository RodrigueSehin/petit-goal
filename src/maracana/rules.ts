// Règlement de la Maracana affiché dans le menu de la Coupe du Monde. Avec src/discipline.ts et
// src/ui/gradeLabels.ts, c'est l'un des seuls fichiers qui nomment les sanctions (tests/tacles.test.mjs).
import { bi } from '../i18n.ts'

export const rules = () => [
  {
    title: bi('Le terrain', 'The pitch'),
    lines: [
      bi('44 × 22 m, cages de 3 m de large sur 2 m de haut.', '44 × 22 m, goals 3 m wide and 2 m high.'),
      bi('Six joueurs par équipe, sans gardien.', 'Six players a side, no goalkeeper.'),
      bi('Deux mi-temps.', 'Two halves.'),
    ],
  },
  {
    title: bi('Les zones', 'The zones'),
    lines: [
      bi('Zone des 6 m interdite à tous : un défenseur qui y entre donne un penalty, un attaquant qui y entre fait annuler le but.',
        'The 6 m zone is out of bounds for everyone: a defender inside gives away a penalty, an attacker inside has the goal ruled out.'),
      bi('Un but n’est valable que si le tir part de l’intérieur de la ligne pointillée des 9 m.',
        'A goal only counts if the shot is struck inside the dotted 9 m line.'),
      bi('Ni hors-jeu ni corner : derrière la ligne de but, la remise se fait au pied depuis la ligne des 6 m.',
        'No offside, no corners: behind the goal line, play restarts with a kick from the 6 m line.'),
    ],
  },
  {
    title: bi('Le contact', 'Contact'),
    lines: [
      bi('Jeu sans contact : tacles, charges, poussettes et jeu au sol sont interdits.',
        'No contact: tackles, charges, pushes and playing on the ground are forbidden.'),
      bi('Carton bleu : faute technique, comptée dans les fautes d’équipe.', 'Blue card: technical foul, counted in team fouls.'),
      bi('Carton jaune : avertissement. Deux jaunes valent un rouge.', 'Yellow card: warning. Two yellows make a red.'),
      bi('Carton rouge : exclusion, l’équipe joue à cinq pendant deux minutes.', 'Red card: sent off, the team plays with five for two minutes.'),
    ],
  },
  {
    title: bi('Le penalty', 'The penalty'),
    lines: [
      bi('Tiré depuis le point central vers le but vide.', 'Taken from the centre spot towards the empty goal.'),
      bi('Le ballon doit entrer directement ou après un seul rebond.', 'The ball must go in directly or after a single bounce.'),
    ],
  },
]
