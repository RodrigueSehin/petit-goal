// Fenêtre de modification des noms des joueurs d'un club de la Coupe TCHIN-TCHIN.
import { bi } from '../i18n.ts'
import { squads, roleLabel } from '../squads.ts'
import { MAX_NAME, cleanName, originalNames, saveNames } from '../customNames.ts'
import { badge } from '../badges.ts'
import './nameEditor.css'

export class NameEditor {
  private root = document.createElement('dialog')
  private team = 0
  private done: () => void = () => {}

  constructor() {
    this.root.id = 'nameEditor'
    document.body.appendChild(this.root)
    this.root.addEventListener('cancel', e => { e.preventDefault(); this.close() })
    this.root.addEventListener('submit', e => { e.preventDefault(); this.save() })
    this.root.addEventListener('click', e => {
      const act = (e.target as Element).closest<HTMLButtonElement>('button')?.dataset.act
      if (act === 'cancel') this.close()
      if (act === 'reset') for (const [i, input] of this.inputs().entries()) input.value = originalNames(this.team)[i]
    })
  }

  get active() { return this.root.open }
  private inputs() { return [...this.root.querySelectorAll<HTMLInputElement>('input')] }

  open(team: number, done: () => void) {
    this.team = team
    this.done = done
    const club = squads[team]
    this.root.setAttribute('aria-label', bi('Noms des joueurs', 'Player names') + ' · ' + club.name)
    this.root.innerHTML = `<form method="dialog">
      <h2>${badge(club)}<span>${club.name}</span></h2>
      <p>${bi('Donne à tes joueurs les noms de ton choix. Un champ vide reprend le nom d’origine.', 'Give your players any names you like. An empty field restores the original name.')}</p>
      ${club.players.map((p, i) => `<label><span><b>${p.number}</b>${roleLabel(p.role)}</span>
        <input name="p${i}" value="${p.name.replace(/"/g, '')}" maxlength="${MAX_NAME}" autocomplete="off" spellcheck="false"
          placeholder="${originalNames(team)[i]}" aria-label="${bi('Nom du joueur', 'Player name')} ${p.number}"></label>`).join('')}
      <div class="neButtons">
        <button type="button" data-act="reset">${bi('Noms d’origine', 'Original names')}</button>
        <button type="button" data-act="cancel">${bi('Annuler', 'Cancel')}</button>
        <button type="submit" class="neSave">${bi('Enregistrer', 'Save')}</button>
      </div></form>`
    this.root.showModal()
    this.inputs()[0]?.select()
  }

  private save() {
    saveNames(this.team, this.inputs().map(input => cleanName(input.value)))
    this.close()
  }

  private close() {
    if (this.root.open) this.root.close()
    this.root.replaceChildren()
    this.done()
  }
}
