import {inspect} from './browser.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {TANK} from '../src/scene/plan.js'

// Render the same Web Audio graph to a pair of sample arrays. No sound
// device or microphone is accessed to author the preview.
export async function soundtrack(page,frameList,dest,rate=44100){
  const blocks=await page.evaluate(async({rate,frameList})=>{
    const seed0=Math.random
    let seed=120871
    Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
    try{
      const ctx=new OfflineAudioContext(2,Math.ceil(rate*frameList.length/10),rate)
      const sound=new window.demo.controls.sound.constructor()
      sound.setup(ctx)
      sound.enabled=true
      sound.master.gain.setTargetAtTime(.834,0,.146)
      const tick=j=>{
        const {z,x,yaw,rain,day,blinds=0,thunder,step,relay}=frameList[j]
        sound.update({z,x,yaw},rain,day,blinds)
        if(thunder)sound.thunder()
        if(step)sound.foot(step*Math.PI,false,false)
        if(relay!==undefined)sound.relay(relay)
      }
      tick(0)
      for(let j=1;j<frameList.length;j++){
        ctx.suspend(j/10).then(()=>{tick(j);ctx.resume()})
      }
      const result=await ctx.startRendering()
      const a=result.getChannelData(0),b=result.getChannelData(1)
      const pcm=new Int16Array(a.length*2)
      const chunks=[]
      for(let i=0;i<a.length;i++){
        for(const [j,v] of [[0,a[i]],[1,b[i]]]){
          if(!Number.isFinite(v)||Math.abs(v)>1)throw Error('Clipped or invalid mix '+v)
          pcm[i*2+j]=Math.round(v*32767)
        }
      }
      const bytes=new Uint8Array(pcm.buffer)
      for(let i=0;i<bytes.length;i+=24576){
        chunks.push(btoa(String.fromCharCode(...bytes.subarray(i,i+24576))))
      }
      return chunks
    }finally{Math.random=seed0}
  },{rate,frameList})
  const bytes=Buffer.concat(blocks.map(s=>Buffer.from(s,'base64')))
  writeFileSync(dest,bytes)
  return new Int16Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/2)
}

if(fileURLToPath(import.meta.url)===resolve(process.argv[1])){
  const {browser,page,errors}=await inspect({width:800,height:500})
  try{
    await page.evaluate(()=>window.demo.clock.freeze=true)
    const rate=44100,frames=Array.from({length:200},(_,i)=>({
      z:-7.7,x:-1.049,yaw:1.04,rain:i<55?.37:i<145?1:0,day:i>139?0:1,thunder:i===84
    }))
    for(let i=0;i<80;i++)frames.push({
      x:TANK.x-1.024,z:TANK.z,yaw:i<40?0:Math.PI,rain:.07,day:1,relay:i===20?true:undefined
    })
    const pcm=await soundtrack(page,frames,'.work/sound.pcm',rate)
    const levels=[]
    let stereo=0
    for(let i=0;i<20;i++){
      let m=0,total=0
      for(let j=i*2*rate;j<(i+1)*2*rate;j+=2){
        const l=pcm[j]/32768,r=pcm[j+1]/32768
        stereo+=(l-r)**2
        total+=(l*l+r*r)*.5
        m=Math.max(m,Math.abs(l),Math.abs(r))
      }
      levels.push(+Math.sqrt(total/rate).toFixed(4))
      assert(m>0&&m<.941)
    }
    console.log('RMS / second',levels)
    assert(stereo>10)
    assert(levels[7]>levels[16])
    assert(Math.max(...levels.slice(8,12))>levels[7])
    // Measure energy above the ventilation hum on both sides of the
    // headset. Turning away should move the audible tank to the left.
    const air=(start,end)=>{
      const energy=[0,0]
      for(let j=start*rate*2;j<end*rate*2;j++)energy[j%2]+=((pcm[j]-pcm[j-2])/32768)**2
      return energy
    }
    const right=air(21,24),left=air(25,28)
    console.log('Aeration, L/R energy',right,left)
    assert(right[1]>right[0]&&left[0]>left[1])
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
