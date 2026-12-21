import type {Match} from '../match.ts'

// Information de mise en scène exclusivement. Les matchs rapides et les
// parties à deux ne reçoivent ni la lumière ni les tribunes du tournoi.
export function audienceSize(game?:Match){
  const round=game?.options?.cupRound
  return round===0?12:round===1?18:round===2?27:36
}
export function openingCall(game:Match){
  const round=game.options.cupRound
  return round===0?'On est ensemble !':round===1?'Allez le quartier !':round===2?'On veut la finale !':round===3?'C’est la finale hein !':''
}
