import { bi } from '../i18n.ts'
import { GRADE, type Grade } from '../discipline.ts'

/** Libellés des sanctions de la Maracana (seul fichier d'interface qui les nomme). */
export const gradeName = (g: Grade) =>
  g === GRADE.tech ? bi('Carton bleu', 'Blue card') :
  g === GRADE.warn ? bi('Carton jaune', 'Yellow card') :
  bi('Carton rouge', 'Red card')

export const gradeHint = (g: Grade) =>
  g === GRADE.tech ? bi('Faute technique', 'Technical foul') :
  g === GRADE.warn ? bi('Avertissement', 'Warning') :
  bi('Exclusion', 'Sent off')
