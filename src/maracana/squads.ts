// Effectifs des 24 nations de la Coupe du Monde de Maracana. Six joueurs de champ fictifs par
// nation (règle D6 : seuls les pays sont réels), quatre hommes et deux femmes comme les clubs
// mixtes du jeu. Prénoms courants du pays, sans nom de famille : aucun ne désigne une personne réelle.
import { nationTeam, type Club, type Entry } from '../squads.ts'
import { NATIONS, nationName, type Nation } from './nations.ts'
import { palette } from '../contrast.ts'

type Cut = Entry[3]
type Build = Entry[4]
// [prénom, genre, carnation (1 claire à 10 foncée), teinte des cheveux]
type Row = [string, 'F' | 'M', number, string?]

const DARK = '241a2e', BLACK = '15121c', BROWN = '4a2e20', CHESTNUT = '6b4226', BLOND = 'b8894a'

const ROSTERS: Record<string, Row[]> = {
  civ: [['Yao', 'M', 9], ['Koffi', 'M', 8], ['Adjoua', 'F', 9], ['Sékou', 'M', 10], ['Mariam', 'F', 8], ['Brou', 'M', 9]],
  bra: [['Thiago', 'M', 6, BROWN], ['Caio', 'M', 8], ['Rafaela', 'F', 5, CHESTNUT], ['Davi', 'M', 9], ['Juliana', 'F', 7], ['Matheus', 'M', 4, BROWN]],
  fra: [['Hugo', 'M', 3, CHESTNUT], ['Karim', 'M', 6], ['Léa', 'F', 2, BLOND], ['Mathis', 'M', 8], ['Inès', 'F', 6], ['Théo', 'M', 9]],
  arg: [['Facundo', 'M', 4, BROWN], ['Santiago', 'M', 3, CHESTNUT], ['Lucía', 'F', 3, BROWN], ['Mateo', 'M', 5], ['Valentina', 'F', 4, CHESTNUT], ['Joaquín', 'M', 4]],
  sen: [['Moussa', 'M', 10], ['Cheikh', 'M', 9], ['Awa', 'F', 10], ['Ibrahima', 'M', 10], ['Fatou', 'F', 9], ['Pape', 'M', 9]],
  mar: [['Youssef', 'M', 5], ['Hamza', 'M', 5, BROWN], ['Salma', 'F', 4], ['Mehdi', 'M', 6], ['Imane', 'F', 5], ['Ayoub', 'M', 6]],
  cmr: [['Junior', 'M', 9], ['Serge', 'M', 10], ['Nadège', 'F', 9], ['Fabrice', 'M', 9], ['Blandine', 'F', 10], ['Arnaud', 'M', 8]],
  nga: [['Chinedu', 'M', 9], ['Emeka', 'M', 10], ['Ngozi', 'F', 9], ['Tunde', 'M', 9], ['Funmi', 'F', 10], ['Ifeanyi', 'M', 9]],
  esp: [['Pablo', 'M', 3, BROWN], ['Álvaro', 'M', 3, CHESTNUT], ['Carmen', 'F', 3, BROWN], ['Sergio', 'M', 4], ['Marta', 'F', 2, CHESTNUT], ['Iker', 'M', 3]],
  ger: [['Lukas', 'M', 2, BLOND], ['Jonas', 'M', 2, CHESTNUT], ['Lena', 'F', 1, BLOND], ['Felix', 'M', 6], ['Mia', 'F', 2, BROWN], ['Leon', 'M', 8]],
  por: [['João', 'M', 4, BROWN], ['Tiago', 'M', 3], ['Beatriz', 'F', 3, CHESTNUT], ['Rúben', 'M', 7], ['Inês', 'F', 4, BROWN], ['Diogo', 'M', 4]],
  eng: [['Harry', 'M', 2, CHESTNUT], ['Jack', 'M', 1, BLOND], ['Ellie', 'F', 2, BLOND], ['Marcus', 'M', 9], ['Chloe', 'F', 7], ['Oliver', 'M', 2, BROWN]],
  gha: [['Kwame', 'M', 10], ['Kofi', 'M', 9], ['Akosua', 'F', 9], ['Yaw', 'M', 10], ['Ama', 'F', 10], ['Kojo', 'M', 9]],
  egy: [['Omar', 'M', 6], ['Mostafa', 'M', 6, BROWN], ['Nour', 'F', 5], ['Ahmed', 'M', 7], ['Yasmin', 'F', 5], ['Tarek', 'M', 6]],
  ita: [['Lorenzo', 'M', 3, BROWN], ['Matteo', 'M', 3, CHESTNUT], ['Giulia', 'F', 2, CHESTNUT], ['Davide', 'M', 4], ['Chiara', 'F', 3, BROWN], ['Federico', 'M', 3]],
  uru: [['Nicolás', 'M', 3, BROWN], ['Agustín', 'M', 4], ['Camila', 'F', 3, CHESTNUT], ['Bruno', 'M', 5], ['Sofía', 'F', 2, BROWN], ['Gonzalo', 'M', 3]],
  col: [['Andrés', 'M', 6], ['Juan', 'M', 9], ['Daniela', 'F', 5, BROWN], ['Camilo', 'M', 7], ['Paula', 'F', 6], ['Felipe', 'M', 5, BROWN]],
  mex: [['Diego', 'M', 6], ['Emiliano', 'M', 5, BROWN], ['Ximena', 'F', 6], ['Rodrigo', 'M', 7], ['Fernanda', 'F', 5, BROWN], ['Iván', 'M', 6]],
  usa: [['Tyler', 'M', 2, BLOND], ['Jordan', 'M', 9], ['Madison', 'F', 2, CHESTNUT], ['Brandon', 'M', 6], ['Kayla', 'F', 9], ['Marcus', 'M', 8]],
  jpn: [['Haruto', 'M', 3, BLACK], ['Sota', 'M', 3, BLACK], ['Yui', 'F', 2, BLACK], ['Ren', 'M', 3, BLACK], ['Aoi', 'F', 2, BLACK], ['Kaito', 'M', 3, BLACK]],
  kor: [['Minjun', 'M', 2, BLACK], ['Seojun', 'M', 3, BLACK], ['Jiwoo', 'F', 2, BLACK], ['Dohyun', 'M', 3, BLACK], ['Hayun', 'F', 2, BLACK], ['Jihoon', 'M', 2, BLACK]],
  ksa: [['Faisal', 'M', 6], ['Khalid', 'M', 6], ['Noura', 'F', 5], ['Abdullah', 'M', 7], ['Reem', 'F', 6], ['Saud', 'M', 6]],
  aus: [['Liam', 'M', 2, BLOND], ['Cooper', 'M', 2, CHESTNUT], ['Isla', 'F', 1, BLOND], ['Lachlan', 'M', 3, BROWN], ['Charlotte', 'F', 2, CHESTNUT], ['Mason', 'M', 8]],
  qat: [['Hamad', 'M', 6], ['Jassim', 'M', 6], ['Maryam', 'F', 5], ['Nasser', 'M', 7], ['Aisha', 'F', 6], ['Ali', 'M', 7]],
}

const BUILDS: Build[] = ['vif', 'élancé', 'solide', 'compact', 'vif', 'solide']
const MEN_DARK: Cut[] = ['taper', 'afro', 'cornrows', 'locks', 'crête', 'vanilles']
const MEN_LIGHT: Cut[] = ['court', 'taper', 'boucles', 'crête', 'court', 'locks']
const WOMEN_DARK: Cut[] = ['tresses', 'chignon', 'couettes', 'locks']
const WOMEN_LIGHT: Cut[] = ['queue', 'chignon', 'boucles', 'couettes']

function entry([name, gender, tone, dye]: Row, i: number, n: number): Entry {
  const dark = tone >= 7
  const pool = gender === 'F' ? (dark ? WOMEN_DARK : WOMEN_LIGHT) : (dark ? MEN_DARK : MEN_LIGHT)
  return [name, gender, tone, pool[(i + n) % pool.length], BUILDS[i], dye ?? (dark ? BLACK : DARK)]
}

/** Identifiants à partir de 100 : ils ne croisent jamais ceux des clubs (palettes, écussons). */
export const NATION_ID = 100

export const nationSquads: readonly Club[] = NATIONS.map((nation, n) => {
  const team = nationTeam(NATION_ID + n, nation.fr, nation.id.toUpperCase(), nation.colors, nation.flag, ROSTERS[nation.id].map((row, i) => entry(row, i, n)))
  // Le nom suit la langue choisie, comme la ville des clubs.
  const name = { get: () => nationName(nation), enumerable: true }
  return Object.defineProperties(team, { name, city: name })
})

export const squadOf = (nation: Nation) => nationSquads[NATIONS.indexOf(nation)]

/** Tenue de rechange : couleurs principale et secondaire inversées, sous un autre identifiant de palette. */
export function alternate(team: Club): Club {
  return Object.create(team, {
    id: { value: team.id + NATIONS.length, enumerable: true },
    primary: { value: team.secondary, enumerable: true },
    secondary: { value: team.primary, enumerable: true },
  })
}

/** Les deux équipes d'un match, l'équipe visiteuse passant en tenue de rechange si les maillots se confondent. */
export function matchPair(home: Club, away: Club): [Club, Club] {
  try { palette(home, away); return [home, away] } catch { /* tenues trop proches */ }
  const other = alternate(away)
  palette(home, other)
  return [home, other]
}
