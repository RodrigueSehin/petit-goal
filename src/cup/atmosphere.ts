import type {Match} from '../match.ts'

// Information de mise en scène exclusivement. Les matchs rapides et les
// parties à deux ne reçoivent ni la lumière ni les tribunes du tournoi.
export function audienceSize(game?:Match){
  const round=game?.options?.cupRound
  return round===0?18:round===1?27:36
}
export function openingCall(game:Match){
  const round=game.options.cupRound
  return round===0?'Allez le quartier !':round===1?'On veut la finale !':round===2?'C’est la finale hein !':''
}
