// The canopy is audible through the glazing. Closer sounds on the roof stay
// in the room. All sample buffers are synthesized after an explicit gesture.
const tau=Math.PI*2
const rand=(a,b)=>a+(b-a)*Math.random()
// A pair of independently timed showers of impulses. Each hit has a short
// noisy attack and a pitched decay. Stereo drift comes from the two clocks.
function sheets(c,seconds,density){
  const rate=c.sampleRate,n=Math.ceil(rate*seconds)
  const buffer=c.createBuffer(1,n,rate),out=buffer.getChannelData(0)
  for(let i=0;i<density*seconds;i++){
    const start=Math.floor(Math.random()*n)
    const size=Math.random()
    const volume=rand(.018,.086)*(.45+.93*size**3)
    const hz=rand(1100,2800)*(1.32-.693*size)
    const dt=tau*hz/rate
    const length=.009+size*.031
    const end=Math.floor(rate*length)
    let phase=0
    for(let j=0;j<end;j++){
      const t=j/end
      phase+=dt*(1+.67*t)
      const impulse=Math.min(t*36,1)*volume*Math.exp(-t*7)
      out[(start+j)%n]+=impulse*(Math.sin(phase)*.644+rand(-1,1)*1.062)
    }
  }
  return buffer
}
// A small bank of notes with continuous phase, pitch gestures, irregular
// amplitude modulation and harmonic formants. Lower voices emerge after dusk.
function cry(c,mode,k){
  const night=mode===0,trill=mode===1
  const rate=c.sampleRate
  const length=night?.357:trill?.163:.339
  const n=Math.ceil(rate*length),buf=c.createBuffer(1,n,rate),data=buf.getChannelData(0)
  const hz=night?rand(388,576):trill?rand(2120,3277):rand(1240,2100)
  let phase=0
  for(let i=0;i<n;i++){
    const t=i/n,s=i/rate
    const pitch=night?1-.19*t+.063*Math.sin(t*7):trill?(1.15-.23*t+.12*Math.sin(5.5*t+k)):(.952+.181*Math.sin(t*3.4)-.246*t*t)
    phase+=tau*hz*(pitch+.0091*Math.sin(t*51)+rand(-.004,.004))/rate
    let envelope=Math.sin(Math.PI*t)**1.43
    if(night)envelope*=.51+.49*Math.sin(tau*s*(31-t*7))
    if(trill)envelope*=.72+.28*Math.sin(tau*s*25.8)
    data[i]=envelope*(.71*Math.sin(phase)+.132*Math.sin(phase*2)+(night?.229:.042)*Math.sin(phase*3)+rand(-.016,.016))
  }
  return buf
}
export class FieldSound {
  constructor(context,output,noise) {
    this.c=context
    this.out=output
    this.noise=noise
    this.nextCall=context.currentTime+1
    this.calls=Array.from({length:3},(_,m)=>Array.from({length:5},(_,i)=>cry(context,m,i)))
    this.rainL=this.loop(sheets(context,7.127,436),'lowpass',3400,.42,-.75)
    this.rainR=this.loop(sheets(context,8.314,479),'lowpass',3880,.49,.69)
    this.hissL=this.loop(noise,'bandpass',1074,.62,-.91,2.1)
    this.hissR=this.loop(noise,'bandpass',1340,.56,.94,.694)
    this.thrum=this.loop(noise,'lowpass',590,.371,0,1.115)
    this.leaves=this.loop(noise,'bandpass',3696,2.871,0,3.8)
    this.chorus=[3950,4922,6080,5430].map((hz,i)=>this.loop(noise,'bandpass',hz,22,i%2?-.69:.74,i*.73))
    // Dispersed early reflections soften calls arriving across the gorge.
    const c=context
    this.echo=c.createConvolver()
    const N=Math.floor(.93*c.sampleRate),ir=c.createBuffer(2,N,c.sampleRate)
    for(let j=0;j<2;j++){
      const channel=ir.getChannelData(j)
      for(let i=0;i<N;i++){
        const t=i/N
        channel[i]=rand(-1,1)*Math.exp(-5.3*t)*Math.min(1,t*17)
      }
    }
    this.echo.buffer=ir
    const lp=c.createBiquadFilter(),amp=c.createGain()
    lp.type='lowpass';lp.frequency.value=2700
    amp.gain.value=.468
    this.echo.connect(lp).connect(amp).connect(output)
  }
  loop(buffer,type,cutoff,q,pan,offset=0){
    const c=this.c,src=c.createBufferSource(),f=c.createBiquadFilter(),v=c.createGain(),p=c.createStereoPanner()
    src.buffer=buffer
    src.loop=true
    f.type=type;f.frequency.value=cutoff;f.Q.value=q
    v.gain.value=0;p.pan.value=pan
    src.connect(f).connect(v).connect(p).connect(this.out)
    src.start(0,offset)
    return {gain:v.gain,pan:p.pan,freq:f.frequency}
  }
  playCall(day,gain,pan){
    const c=this.c,t=c.currentTime+.056
    const index=Math.random()>day?0:Math.random()>.48?1:2
    const bank=this.calls[index]
    const count=Math.floor(index===2?rand(1.7,3.91):rand(2,6))
    const buf=bank[Math.floor(rand(0,bank.length))]
    const rate=rand(.851,1.05),step=[.467,.214,.453][index]*rand(.866,1.23)/rate
    const level=gain*[.034,.017,.024][index]*rand(.705,1.059)
    const p=c.createStereoPanner()
    p.pan.value=pan
    p.connect(this.out)
    p.connect(this.echo)
    for(let i=0;i<count;i++){
      const s=c.createBufferSource(),amp=c.createGain()
      s.buffer=buf
      s.playbackRate.value=rate*rand(.979,1.021)*(index===2?[1,1.184,.91,1][i]:1)
      amp.gain.value=level*rand(.73,1)
      s.connect(amp).connect(p)
      s.start(t+i*step+rand(-.011,.011))
    }
  }
  update(p,rain,day,blinds){
    const c=this.c,t=c.currentTime
    const near=Math.max(Math.exp(-((p.x+2.108)**2)*.38),
      Math.exp(-((p.z+10.91)**2)*.327),Math.exp(-((p.z-5.45)**2)*.282))
    const orient=Math.cos(p.yaw)
    const glass=(.748+.294*near)*(1-.215*blinds)
    const wind=.754+.154*Math.sin(t*.416)+.091*Math.sin(t*1.586)
    const set=(a,v)=>a.setTargetAtTime(v,t,.171)
    const patter=(.36*Math.sqrt(rain)+.67*rain)*glass
    const wash=rain*glass*(.68+.37*wind)
    set(this.rainL.gain,patter*(.739+.167*wind))
    set(this.rainR.gain,patter*(.919-.147*wind))
    set(this.rainL.freq,2160+1390*near)
    set(this.rainR.freq,2290+1190*near)
    set(this.hissL.gain,wash*.112)
    set(this.hissR.gain,wash*.105)
    set(this.thrum.gain,wash*.248)
    set(this.leaves.gain,.024*glass*wind*(1+rain))
    set(this.leaves.pan,-.611*orient)
    const hush=glass*(1-rain*.764)
    this.chorus.forEach(({gain},i)=>{
      const pulse=.44+.28*Math.sin(t*(.67+i*.11)+i*4.211)+.24*Math.sin(t*2.7+i)
      set(gain,.045*hush*(1-day*.687)*pulse)
    })
    if(t>this.nextCall){
      this.playCall(day,hush,rand(-.59,.61)-.235*orient)
      this.nextCall=t+rand(2.6,6.8)+2.07*rain
    }
  }
  thunder(){
    const c=this.c,t=c.currentTime
    for(let i=0;i<8;i++){
      const s=c.createBufferSource(),f=c.createBiquadFilter(),v=c.createGain(),pan=c.createStereoPanner()
      const at=t+.363*i+rand(0,.162),tail=rand(1.5,3.83)
      s.buffer=this.noise;s.loop=true
      s.playbackRate.value=rand(.75,1.13)
      f.type='lowpass';f.Q.value=1.5
      f.frequency.setValueAtTime(i===1?305:rand(105,195),at)
      f.frequency.exponentialRampToValueAtTime(rand(45,76),at+tail*.51)
      pan.pan.value=rand(-.32,.27)+.102*(i-3)
      v.gain.setValueAtTime(.00001,at)
      v.gain.linearRampToValueAtTime(rand(1.48,2.081)*(1-i*.083),at+(i===1?.036:rand(.16,.42)))
      v.gain.exponentialRampToValueAtTime(.0001,at+tail)
      s.connect(f).connect(v).connect(pan).connect(this.out)
      s.start(at,rand(0,3));s.stop(at+tail)
    }
  }
}
