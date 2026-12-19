import {bi} from './i18n.ts'
// Les octets lus par fetch sont décompressés par le navigateur. Les tailles proviennent
// des GLB livrés par Vite, et restent exactes avec Brotli, le cache ou une URL blob.
declare const __GLB_BYTES__: Record<string,number>
export function localAsset(path:string) {
  return (window as Window&{__pg?:Record<string,string>}).__pg?.[path] ?? './'+path
}
export function modelStreams(files:string[],asset:(s:string)=>string,progress:(n:number,s:string)=>void,sizes=__GLB_BYTES__){
 const total=files.reduce((a,f)=>a+sizes[f],0)
 let bytes=0,last=-1
 function receive(n:number){
   bytes+=n
   const value=Math.min(100,Math.floor(100*bytes/total))
   if(last===value)return
   last=value
   progress(value,value===100?bi('On installe les cages…','Setting up the goals…'):value<35?bi('On ouvre le terrain…','Opening the pitch…'):value<78?bi('Les équipes arrivent…','The teams are arriving…'):bi('Derniers appuis…','Warming up…'))
 }
 return async(file:string)=>{
   const response=await fetch(asset('models/'+file))
   if(!response.ok)throw Error(bi('Fichier indisponible ','File unavailable ')+file)
   const out=new Uint8Array(sizes[file])
   if(!response.body){
     const data=await response.arrayBuffer()
     if(data.byteLength!==out.length)throw Error(bi('Modèle incomplet ','Incomplete model ')+file)
     receive(out.length)
     return data
   }
   const reader=response.body.getReader()
   let offset=0
   while(true){
     const {done,value}=await reader.read()
     if(done)break
     out.set(value,offset);offset+=value.byteLength
     receive(value.byteLength)
   }
   if(offset!==out.length)throw Error(bi('Version inattendue ','Unexpected version ')+file)
   return out.buffer
 }
}
