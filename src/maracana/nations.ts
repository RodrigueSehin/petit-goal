// Les 24 nations de la Coupe du Monde de Maracana. Les pays sont réels, les joueurs
// restent fictifs (règle D6). Les couleurs sont celles des maillots, inspirées des drapeaux.
import { bi } from '../i18n.ts'

export type Confederation = 'africa' | 'europe' | 'south' | 'north' | 'asia'

export interface Nation {
  id: string
  fr: string
  en: string
  colors: [string, string, string]
  confederation: Confederation
  /** Chapeau du tirage au sort : 1 pour les têtes de série. */
  pot: 1 | 2 | 3 | 4
  /** Code du drapeau dans flag-icons (public/flags/<code>.svg). */
  flag: string
}

const FLAGS: Record<string, string> = {
  civ: 'ci', bra: 'br', fra: 'fr', arg: 'ar', sen: 'sn', mar: 'ma', cmr: 'cm', nga: 'ng', esp: 'es', ger: 'de', por: 'pt', eng: 'gb-eng',
  gha: 'gh', egy: 'eg', ita: 'it', uru: 'uy', col: 'co', mex: 'mx', usa: 'us', jpn: 'jp', kor: 'kr', ksa: 'sa', aus: 'au', qat: 'qa',
}
const n = (id: string, fr: string, en: string, colors: [string, string, string], confederation: Confederation, pot: Nation['pot']): Nation =>
  ({ id, fr, en, colors, confederation, pot, flag: FLAGS[id] })

export const NATIONS: readonly Nation[] = [
  n('civ', 'Côte d’Ivoire', 'Ivory Coast', ['#f77f00', '#ffffff', '#009e60'], 'africa', 1),
  n('bra', 'Brésil', 'Brazil', ['#ffdf00', '#009c3b', '#002776'], 'south', 1),
  n('fra', 'France', 'France', ['#002395', '#ffffff', '#ed2939'], 'europe', 1),
  n('arg', 'Argentine', 'Argentina', ['#75aadb', '#ffffff', '#75aadb'], 'south', 1),
  n('sen', 'Sénégal', 'Senegal', ['#00853f', '#fdef42', '#e31b23'], 'africa', 1),
  n('mar', 'Maroc', 'Morocco', ['#c1272d', '#006233', '#c1272d'], 'africa', 1),
  n('cmr', 'Cameroun', 'Cameroon', ['#007a5e', '#ce1126', '#fcd116'], 'africa', 2),
  n('nga', 'Nigeria', 'Nigeria', ['#008751', '#ffffff', '#008751'], 'africa', 2),
  n('esp', 'Espagne', 'Spain', ['#aa151b', '#f1bf00', '#aa151b'], 'europe', 2),
  n('ger', 'Allemagne', 'Germany', ['#000000', '#dd0000', '#ffce00'], 'europe', 2),
  n('por', 'Portugal', 'Portugal', ['#006600', '#ff0000', '#ff0000'], 'europe', 2),
  n('eng', 'Angleterre', 'England', ['#ffffff', '#cf081f', '#ffffff'], 'europe', 2),
  n('gha', 'Ghana', 'Ghana', ['#ce1126', '#fcd116', '#006b3f'], 'africa', 3),
  n('egy', 'Égypte', 'Egypt', ['#ce1126', '#ffffff', '#000000'], 'africa', 3),
  n('ita', 'Italie', 'Italy', ['#009246', '#ffffff', '#ce2b37'], 'europe', 3),
  n('uru', 'Uruguay', 'Uruguay', ['#7bafd4', '#ffffff', '#7bafd4'], 'south', 3),
  n('col', 'Colombie', 'Colombia', ['#fcd116', '#003893', '#ce1126'], 'south', 3),
  n('mex', 'Mexique', 'Mexico', ['#006847', '#ffffff', '#ce1126'], 'north', 3),
  n('usa', 'États-Unis', 'United States', ['#3c3b6e', '#ffffff', '#b22234'], 'north', 4),
  n('jpn', 'Japon', 'Japan', ['#ffffff', '#bc002d', '#ffffff'], 'asia', 4),
  n('kor', 'Corée du Sud', 'South Korea', ['#ffffff', '#cd2e3a', '#0047a0'], 'asia', 4),
  n('ksa', 'Arabie saoudite', 'Saudi Arabia', ['#006c35', '#ffffff', '#006c35'], 'asia', 4),
  n('aus', 'Australie', 'Australia', ['#00843d', '#ffcd00', '#00843d'], 'asia', 4),
  n('qat', 'Qatar', 'Qatar', ['#ffffff', '#8a1538', '#8a1538'], 'asia', 4),
]

export const nationName = (nation: Nation) => bi(nation.fr, nation.en)

export const confederationName = (c: Confederation) =>
  c === 'africa' ? bi('Afrique', 'Africa') :
  c === 'europe' ? bi('Europe', 'Europe') :
  c === 'south' ? bi('Amérique du Sud', 'South America') :
  c === 'north' ? bi('Amérique du Nord', 'North America') :
  bi('Asie et Océanie', 'Asia and Oceania')

/** Format : 6 poules de 4, les deux premiers et les 4 meilleurs troisièmes en huitièmes. */
export const FORMAT = { groups: 6, perGroup: 4, groupMatches: 36, knockout: [8, 4, 2, 1] } as const
