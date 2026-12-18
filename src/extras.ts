import type { Entity } from 'playcanvas'

// Les rôles du décor sont inscrits à la construction du lieu. Le décor
// conserve l'objet pour déplacer les passants et les véhicules à chaque image.
// y désigne l'assise pour wall, rider et driver, sinon le sol sous les pieds.
export type LocalPerson={
  role:'vendor'|'passer'|'wall'|'rider'|'driver'
  x:number,y:number,z:number,yaw:number,speed?:number,cycle?:boolean,crank?:number,color?:number
}
const roster=new WeakMap<Entity,LocalPerson[]>()
export function localPerson(root:Entity,person:LocalPerson){
  if(!roster.has(root))roster.set(root,[])
  roster.get(root)!.push(person)
  return person
}
export function localPeople(root:Entity){return roster.get(root)??[]}
