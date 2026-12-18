// Planche reproductible. Les vignettes restent dans docs, hors du paquet du jeu.
import sharp from 'sharp'
import {join,relative,basename} from 'node:path'
import {readdirSync,existsSync,mkdirSync} from 'node:fs'
const root='docs/renders'
async function board(files,labels,dest,w,h){
  const bg='#062731',gap=8
  const layers=[]
  for(let i=0;i<files.length;i++){
    const left=gap+(gap+w)*i
    const input=await sharp(files[i]).resize(w,h,{fit:'contain',background:bg}).png().toBuffer()
    layers.push({input,left,top:48},{input:Buffer.from('<svg width="'+w+'" height="42"><text fill="#ffe194" font-family="sans-serif" font-weight="bold" font-size="19" x="12" y="29">'+labels[i]+'</text></svg>'),left,top:2})
  }
  await sharp({create:{width:(w+gap)*files.length+gap,height:h+56,channels:3,background:bg}}).composite(layers).webp({quality:86}).toFile(dest)
}
async function visit(d){
  const sub=relative(root,d),folder=join(d,'apres')
  if(existsSync(folder)){
    const plan=join(d,'planches')
    mkdirSync(plan,{recursive:true})
    for(const n of readdirSync(folder).filter(n=>n.endsWith('.webp'))){
      const prior=join(d,'avant',n)
      if(!existsSync(prior))continue
      const kind=sub.split('/')[0],phone=n.includes('mobile')
      const ref=kind==='visages'?'visages':['pieds','tacles'].includes(kind)?'tissu':kind==='tenues'?'tenues':'terrain'
      const files=[prior,join(folder,n)],labels=['AVANT','APRÈS']
      if(kind==='stades'){files.push(join(root,'stades/biyem/apres',n));labels.push('BIYEM-ASSI')}
      else if(kind==='chargement'){files.push(join(folder,'menu'+(phone?'-mobile':'')+'.webp'));labels.push('ACCUEIL')}
      else if(kind!=='deux-joueurs'){files.push('docs/references/'+ref+'.webp');labels.push('RÉFÉRENCE')}
      if(files.every(f=>existsSync(f)))await board(files,labels,join(plan,n),phone?320:640,phone?690:360)
    }
  }
  for(const ent of readdirSync(d,{withFileTypes:true})){
    if(ent.isDirectory()&&!['avant','apres','planches'].includes(ent.name))await visit(join(d,ent.name))
  }
}
await visit(join(root,process.argv[2]||''))
