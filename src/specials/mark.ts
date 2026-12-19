import { catalog } from './catalog.ts'

// Les 44 marques : un tracé au trait par spéciale, dans un repère de 24
// unités (de -12 à 12), pointe vers la droite. Elles ne sont plus
// dessinées ici : src/vfx/familles/speciales-marques.ts les peint une
// fois dans l'atlas des effets, et le système 3D les pose au sol, dans
// le sillage et à l'arrivée, avec la profondeur.
const ink=[
  'M-7 11 1 0H-6L5-11 2-2H8Z',
  'M-11 8Q-4-10 9-7M-7 10Q-1-3 11-5',
  'M-12-6-6 0-12 6M-4-6 2 0-4 6M4-6 10 0 4 6',
  'M-10-5 9-3M-6 0H12M-8 6 9 3',
  'M0-10Q10 0 0 10M-6-8Q0 0-6 8M6-8Q12 0 6 8',
  'M-7 9Q-12-12 9-8Q9 7-7 9L5-5',
  'M-2 9C-13 8-8-11 3-9S9 10-2 9ZM-10 3L11-4',
  'M-9 6Q-12 2-6 0Q-8-9-1-5Q5-10 7-2Q13 3 8 6Z',
  'M-9-1Q-5-13 9-5L11 1 6 0Q0 0-2 3L-7 9-5 2-11 1Z M2-7 0-1M-3-6-5 0',
  'M-10-6-3 7 0-10 3 7 10-5M-12 10H12',
  'M-11 6Q-3-13 10-6Q3-1 11 6Q3 2 1 7Z',
  'M-7 8-9 1-6-7-2-5-3 2ZM3 2 5-6 9-7 10-1 8 5Z',
  'M-11-5Q-3-10 6-5M-6 0Q0-6 11 0M-11 7Q-4 1 7 6',
  'M0-10 7-4 6 5 0 10-6 5-7-4ZM-6 4 5-5M6 4-5-5',
  'M0-11-6-4H-3L-9 3H-5L-11 8H11L5 3H9L3-4H6Z',
  'M-9 10-5 2-8-6M-5 2 0-3V-11M0-3 6 1 10 9M6 1 8-5M0-3 1 10',
  'M-9-8Q-3-5-7 8M-3-11Q4-3-2 7M4-9Q11-3 7 11',
  'M-11 3Q-3 10 10-7L4 2Q-3 10-11 3Z',
  'M-10-5 5 10M-5-10 10 5M-10 5 5-10M-5 10 10-5M0-10 10 0 0 10-10 0Z',
  'M-10-5Q-6-10-1-5T9-5M-10 1Q-6-4-1 1T9 1M-10 7Q-6 2-1 7T9 7',
  'M-8-8H8V8H-8ZM0 6V10M6 0H10M-10 0H-6M0-6V-10',
  'M-10-5H10M-10 5H10M-6-7V7M0-7V7M6-7V7',
  'M0-10 3-3 10-3 5 2 6 9 0 5-6 9-5 2-10-3-3-3Z',
  'M8-4A9 9 0 1 0 8 4M3-6 8-4 10-9',
  'M0-12 2-2 10 0 2 2 0 12-2 2-10 0-2-2Z',
  'M-9 7 9-7 4-8M9-7 8-2M-9-7 9 7 4 8M9 7 8 2',
  'M-11 1A11 6 0 1 0 11 1A11 6 0 1 0-11 1M-5-7 0-10 5-7',
  'M-10 9Q9 7 10-9M-10 9Q-9-8 10-9',
  'M-8-8 8 8M-8 8 8-8M-5-8 8 5M-5 8 8-5',
  'M0-6A6 6 0 1 1 0 6A6 6 0 1 1 0-6M0-8V-12M0 8V12M8 0H12M-8 0H-12M6 6 9 9M-6 6-9 9M6-6 9-9M-6-6-9-9',
  'M-11-4C-10 9 8 9 11-6Q0 4-11-4Z',
  'M-10-4-1 0 9-7M-1 0H11M-1 0 8 8',
  'M-1 1Q2-4 4 0C7 8-9 8-7-2S13-11 9 5',
  'M-11 7 0-1C0-13 16-10 7-1Q4 3 0-1',
  'M-10 8Q2-17 10 7L4 4M10 7V0',
  'M-11-7Q-1-4 11-7M-8-6-6 7 5 9 8-6M-2-4-3 1',
  'M-11 6-4 2-10-5-2-2 1-11 4-3 11-6 6 1 12 5Z',
  'M-8-8H8V8H-8ZM-3-8V8M3-8V8M-8-3H8M-8 3H8',
  'M-11 6C-4-12 6-11 11 6M-10 10H10',
  'M-10 8-6-8 4-8 6-1-8 1M-2 7H11',
  'M-10 7C2 12 10 1 0 0S-2-12 10-7',
  'M7-8-10 0 7 8M0 0H12',
  'M-11 0Q0-13 11 0Q0 13-11 0ZM-3 0A3 3 0 1 0 3 0A3 3 0 1 0-3 0',
  'M-4 9-6 2-6-6Q-4-12 4-8L5 1 2 9ZM-6-3H4M-4 2H3'
]
const strokes=new Map(catalog.map((s,i)=>[s.id as string,ink[i]]))
/** Demi-côté du repère des tracés. */
export const BOX=12
/** Tracé SVG de la marque d'une spéciale (`catalog[i].id`). */
export const trace=(id:string)=>strokes.get(id)!
