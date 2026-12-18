// Les octets lus par fetch sont décompressés par le navigateur. Les tailles proviennent
// des GLB livrés par Vite, et restent exactes avec Brotli, le cache ou une URL blob.
declare const __GLB_BYTES__: Record<string,number>
export function modelStreams(files:string[],asset:(s:string)=>string,progress:(n:number,s:string)=>void,sizes=__GLB_BYTES__){
 const total=files.reduce((a,f)=>a+sizes[f],0)
 let bytes=0,last=-1
 function receive(n:number){
   bytes+=n
   const value=Math.min(100,Math.floor(100*bytes/total))
   if(last===value)return
   last=value
   progress(value,value===100?'On installe les cages…':value<35?'On ouvre le terrain…':value<78?'Les équipes arrivent…':'Derniers appuis…')
 }
 return async(file:string)=>{
   const response=await fetch(asset('models/'+file))
   if(!response.ok)throw Error('Fichier indisponible '+file)
   const out=new Uint8Array(sizes[file])
   if(!response.body){
     const data=await response.arrayBuffer()
     if(data.byteLength!==out.length)throw Error('Modèle incomplet '+file)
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
   if(offset!==out.length)throw Error('Version inattendue '+file)
   return out.buffer
 }
}
