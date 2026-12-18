import assert from 'node:assert/strict'

// Les tests de commandes commencent balle reçue. Avancer le vrai moteur,
// y compris les courses et le contrôle de la remise par le destinataire.
export function delivered(m){
  assert.ok(m.retrieval,'la sortie doit lancer un ramasseur')
  const time=m.time
  let steps=0
  while(m.retrieval && steps<4*120){
    m.update(1/120)
    steps++
  }
  assert.equal(m.retrieval,null)
  assert.equal(m.time,time)
  assert.equal(m.owner,m.restartPlayer)
  return steps
}

// Partagé entre les situations de remise et la campagne de 180 matchs complets.
export function watchDelivery(){
  let started=-1
  return (m,frame)=>{
    if(m.events.includes('out')){
      assert.ok(m.retrieval,'sortie sans ramasseur')
      started=frame
    }
    if(m.retrieval)assert.ok(frame-started<4*60)
    for(const c of m.attendants){
      assert.ok(Math.abs(c.x)>m.pitch.halfLength || Math.abs(c.z)>m.pitch.halfWidth)
      for(const p of m.players){
        if(Math.abs(c.x-p.x)>.8||Math.abs(c.z-p.z)>.8)continue
        assert.ok(Math.hypot(c.x-p.x,c.z-p.z)>.8)
      }
    }
  }
}
