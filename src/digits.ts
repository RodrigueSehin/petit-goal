import * as pc from 'playcanvas'
// Dix cellules de largeur constante. Le numéro est projeté sur le tissu déformé.
export function digits(device:pc.GraphicsDevice){
  const canvas=document.createElement('canvas')
  canvas.width=1280;canvas.height=160
  const ctx=canvas.getContext('2d')!
  ctx.fillStyle='#fff';ctx.strokeStyle='#171631';ctx.lineWidth=7;ctx.lineJoin='round'
  ctx.font='900 174px sans-serif';ctx.textAlign='center';ctx.textBaseline='alphabetic'
  for(let n=0;n<10;n++){
    ctx.strokeText(String(n),n*128+64,142,110)
    ctx.fillText(String(n),n*128+64,142,110)
  }
  const tex=new pc.Texture(device,{name:'Dossards',width:1280,height:160,format:pc.PIXELFORMAT_RGBA8,mipmaps:true,flipY:true})
  tex.setSource(canvas)
  return tex
}