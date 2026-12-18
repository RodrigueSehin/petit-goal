import { onSquads } from './squads.ts'
import { signature } from './specials/catalog.ts'

// Indices du moteur conservés pour le HUD, la galerie et le réseau.
export const SIGNATURES = Array.from({length:8},(_,id)=>signature(id))
onSquads(()=>{for(let i=0;i<SIGNATURES.length;i++)SIGNATURES[i]=signature(i)})
