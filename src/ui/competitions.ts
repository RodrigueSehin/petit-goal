import { bi, onLanguageChange } from '../i18n.ts'
import type { ControlsState } from '../controls.ts'
import { moveFocus } from '../cup/desk.ts'
import './competitions.css'

interface Hooks {
  /** Coupe TCHIN-TCHIN : ouvre le bureau de la coupe, qui reprend la coupe en cours s'il y en a une. */
  tchin(): void
  /** Coupe du Monde de Maracana. */
  maracana(): void
  /** Une coupe TCHIN-TCHIN est en cours. */
  resumable(): boolean
}

/** Boîte de choix de la compétition, ouverte par le bouton « Coupe » de l'accueil. */
export class CompetitionChoice {
  private root = document.createElement('dialog')
  private hooks: Hooks
  constructor(hooks: Hooks) {
    this.hooks = hooks
    const root = this.root
    root.id = 'cupChoice'
    document.body.appendChild(root)
    root.addEventListener('click', e => {
      const btn = (e.target as Element).closest('button')
      if (!btn) return
      const act = btn.dataset.act
      this.close()
      if (act === 'tchin') hooks.tchin()
      if (act === 'maracana') hooks.maracana()
    })
    root.addEventListener('cancel', e => { e.preventDefault(); this.close() })
    onLanguageChange(() => { if (root.open) this.render() })
  }
  get active() { return this.root.open }
  read(input: ControlsState) {
    if (input.back || input.pause) this.close()
    else if (input.navX || input.navY) moveFocus(this.root, input.navX, input.navY)
    else if (input.confirm && document.activeElement instanceof HTMLButtonElement && this.root.contains(document.activeElement)) document.activeElement.click()
  }
  key(e: KeyboardEvent) {
    if (!e.key.startsWith('Arrow')) return
    e.preventDefault()
    moveFocus(this.root, Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft'), Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp'))
  }
  open() {
    this.root.showModal()
    this.render()
    this.root.querySelector<HTMLButtonElement>('button[data-act]')?.focus()
  }
  close() {
    if (this.root.open) this.root.close()
    this.root.replaceChildren()
  }
  private render() {
    const resume = this.hooks.resumable()
    this.root.innerHTML = `<div class="choiceWrap">
      <h2>${bi('Choisis ta compétition', 'Choose your competition')}</h2>
      <div class="choiceCards">
        <button data-act="tchin" class="choiceCard tchin">
          <b>${bi('Coupe TCHIN-TCHIN', 'TCHIN-TCHIN Cup')}</b>
          <span>${bi('16 équipes de quartier · élimination directe · petites cages avec gardien',
            '16 neighbourhood teams · knockout · small goals with keepers')}</span>
          <em>${resume ? bi('Reprendre la coupe', 'Resume cup') : bi('Jouer', 'Play')}</em>
        </button>
        <button data-act="maracana" class="choiceCard maracana">
          <b>${bi('Coupe du Monde de Maracana', 'Maracana World Cup')}</b>
          <span>${bi('Nations du monde · 6 contre 6 sans gardien · terrain de 44 × 22 m. 24 nations, poules puis phase finale.',
            'Nations of the world · 6 v 6 without keepers · 44 × 22 m pitch. 24 nations, groups then knockout.')}</span>
          <em>${bi('Ouvrir le menu', 'Open the menu')}</em>
        </button>
      </div>
      <button data-act="close" class="choiceClose">${bi('Retour', 'Back')}</button>
    </div>`
  }
}
