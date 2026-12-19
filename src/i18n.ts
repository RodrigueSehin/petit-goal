// index.html détermine la langue dès l'affichage du chargeur. Les scripts
// hors navigateur conservent la langue des données originales du jeu.
export const english = typeof document !== 'undefined' && document.documentElement?.lang === 'en'

export function bi(fr:string, en:string):string {
  return english ? en : fr
}
