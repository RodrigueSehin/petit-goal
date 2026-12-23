// Discipline de la Coupe du Monde de Maracana : cartons bleu, jaune et rouge.
// Ce fichier et src/ui/gradeLabels.ts sont les seuls à nommer les sanctions : le reste du jeu
// n'en connaît ni les couleurs ni les mots (voir tests/tacles.test.mjs).

/** Gravité : 0 faute technique (bleu), 1 avertissement (jaune), 2 exclusion (rouge). */
export const GRADE = { tech: 0, warn: 1, out: 2 } as const
export type Grade = typeof GRADE[keyof typeof GRADE]

/** Durée de jeu pendant laquelle l'équipe reste en infériorité après une exclusion. */
export const OUT_SECONDS = 120

export interface Card { id: number; team: 0 | 1; grade: Grade; time: number; half: number }

export class Discipline {
  readonly cards: Card[] = []
  readonly techs: number[]
  readonly warnings: number[]
  /** Secondes d'infériorité restantes pour chaque corps (0 s'il est en jeu). */
  readonly away: number[]
  /** Fautes techniques d'équipe de la mi-temps en cours. */
  teamFouls: [number, number] = [0, 0]
  /** Dernière sanction, pour les annonces. */
  last: Card | null = null

  constructor(count: number) {
    this.techs = Array(count).fill(0)
    this.warnings = Array(count).fill(0)
    this.away = Array(count).fill(0)
  }

  isAway(id: number) { return this.away[id] > 0 }
  /** Les décisions de l'arbitre, sous un nom neutre pour le reste du jeu. */
  get decisions(): readonly Card[] { return this.cards }

  /** Joueurs de l'équipe actuellement exclus. */
  awayCount(team: 0 | 1, teamOf: (id: number) => number) {
    return this.away.filter((s, id) => s > 0 && teamOf(id) === team).length
  }

  /** Délivre une sanction et renvoie celles qui en résultent (un second avertissement ajoute une exclusion). */
  give(id: number, team: 0 | 1, grade: Grade, time: number, half: number): Card[] {
    const given: Card[] = []
    const add = (g: Grade) => {
      const card = { id, team, grade: g, time, half }
      this.cards.push(card)
      given.push(card)
      this.last = card
    }
    if (grade === GRADE.tech) {
      this.techs[id]++
      this.teamFouls[team]++
      add(GRADE.tech)
    } else if (grade === GRADE.warn) {
      this.warnings[id]++
      add(GRADE.warn)
      if (this.warnings[id] >= 2) add(GRADE.out)
    } else add(GRADE.out)
    if (given.some(c => c.grade === GRADE.out)) this.away[id] = OUT_SECONDS
    return given
  }

  newHalf() { this.teamFouls = [0, 0] }

  /** Fait avancer le chronomètre des exclusions ; renvoie les corps qui reviennent en jeu. */
  tick(dt: number): number[] {
    const back: number[] = []
    for (let id = 0; id < this.away.length; id++) {
      if (this.away[id] <= 0) continue
      this.away[id] = Math.max(0, this.away[id] - dt)
      if (this.away[id] === 0) back.push(id)
    }
    return back
  }
}
