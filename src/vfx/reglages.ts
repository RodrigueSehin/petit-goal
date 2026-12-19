import {instance} from './index.ts'
import {LEVELS,qualityKey,type Level} from './quality.ts'
import './effets.css'

export function effectsLevel():Level{
  if(instance)return instance.quality.level
  try{
    const value=localStorage.getItem(qualityKey) as Level
    if(LEVELS.includes(value))return value
  }catch{}
  return 'auto'
}

export function setEffectsLevel(level:Level){
  if(instance)instance.setLevel(level)
  else try{localStorage.setItem(qualityKey,level)}catch{}
}
