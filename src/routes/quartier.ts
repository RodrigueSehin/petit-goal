// En grand format, la piste et les maisons reculent ensemble pour laisser
// la touche libre aux ramasseurs de balle.
export const streetOffset=(small:boolean)=>small?0:-1.7

// Les rayons incluent les rétroviseurs et la queue qui balance.
// La piste longe le terrain au nord, entre les supporters et les boutiques.
export default [
  {kind:'moto',color:0xdb3926,speed:7.7,delay:2.2,gap:42,lane:0,promenade:-13.79,radius:.52,label:'Moto-taxi vermillon du quartier'},
  {kind:'moto',color:0x2958ae,speed:8.6,delay:17,gap:39,lane:1,promenade:-15.04,radius:.52,label:'Moto-taxi bleue du quartier'},
  {kind:'dog',color:0xc47337,speed:2.36,delay:5,gap:45,lane:1,promenade:-12.8,radius:.37,label:'Chien de la piste'}
] satisfies {kind:'moto'|'dog',color:number,speed:number,delay:number,gap:number,lane:number,promenade:number,radius:number,label:string}[]
