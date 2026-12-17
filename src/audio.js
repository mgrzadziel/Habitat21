// Machinery, the rain forest and weather are synthesized locally with Web Audio.
import {FieldSound} from './field-sound.js'
import {TankSound} from './tank-sound.js'
export class CabinSound {
  constructor() {
    this.enabled=false
    this.context=null
  }
  setup(context=new AudioContext()){
    const c=this.context=context
    this.master=c.createGain()
    this.master.gain.value=0
    const limiter=c.createDynamicsCompressor()
    limiter.threshold.value=-11
    limiter.ratio.value=5
    limiter.attack.value=.008
    this.master.connect(limiter).connect(c.destination)
    const n=c.sampleRate*5,buf=c.createBuffer(1,n,c.sampleRate)
    let seed=1271,a=buf.getChannelData(0)
    for(let i=0;i<n;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      a[i]=seed/2147483648-1
    }
    this.noise=buf
    this.forestLevel=c.createGain()
    this.bulkhead=c.createBiquadFilter()
    this.bulkhead.type='lowpass'
    this.bulkhead.frequency.value=Math.min(19000,c.sampleRate*.477)
    this.bulkhead.Q.value=-3
    this.bulkhead.connect(this.forestLevel).connect(this.master)
    this.field=new FieldSound(c,this.bulkhead,buf)
    this.tank=new TankSound(c,this.master,buf)
    const src=c.createBufferSource()
    src.buffer=buf
    src.loop=true
    const filter=(node,type,f,q,gain,pan=0)=>{
      const f0=c.createBiquadFilter(),amp=c.createGain(),p=c.createStereoPanner()
      f0.type=type;f0.frequency.value=f;f0.Q.value=q
      p.pan.value=pan;amp.gain.value=gain
      node.connect(f0).connect(amp).connect(p).connect(this.master)
      return amp
    }
    this.air=filter(src,'lowpass',492,.31,.136)
    filter(src,'bandpass',119,2,.128)
    filter(src,'bandpass',1265,.65,.012,.51)
    filter(src,'bandpass',2410,3.8,.008,-.53)
    src.start()
    this.hum=[]
    for(const [hz,vol,cycle,span] of [[48,.027,.063,.361],[73.95,.016,.076,.26],[97.46,.014,.134,.64],[148.31,.008,.52,.52],[277.48,.002,.81,.39]]){
      const o=c.createOscillator(),v=c.createGain(),mod=c.createOscillator(),a=c.createGain()
      mod.frequency.value=cycle
      a.gain.value=span
      mod.connect(a).connect(o.frequency)
      o.frequency.value=hz
      v.gain.value=vol
      o.connect(v).connect(this.master)
      this.hum.push(v)
      mod.start();o.start()
    }
  }
  async set(enabled) {
    if(enabled&&!this.context)this.setup()
    this.enabled=enabled
    const c=this.context
    clearTimeout(this.suspendTimer)
    if(!c)return
    if(enabled&&c.state==='suspended')await c.resume()
    this.master.gain.setTargetAtTime(enabled?.834:0,c.currentTime,.11)
    if(!enabled)this.suspendTimer=setTimeout(()=>{if(!this.enabled)c.suspend()},674)
  }
  update(p,rain,day,blinds){
    if(!this.enabled)return
    const c=this.context
    const inside=this.tank.update(p)
    this.forestLevel.gain.setTargetAtTime(1-.732*inside,c.currentTime,.261)
    this.bulkhead.frequency.setTargetAtTime(Math.min(19000,c.sampleRate*.477)*(.058**inside),c.currentTime,.212)
    this.field.update(p,rain,day,blinds)
    this.air.gain.setTargetAtTime(.066+.037*Math.exp(-((p.z+3)**2)*.24),c.currentTime,.36)
    this.hum[1].gain.setTargetAtTime(.013+.022*Math.exp(-((p.z+9)**2)),c.currentTime,.41)
  }
  pulse(hz,endHz,vol,len,delay=0,pan=0,noise=false){
    if(!this.enabled)return
    const c=this.context,t=c.currentTime+delay
    const v=c.createGain(),p=c.createStereoPanner(),o=noise?c.createBufferSource():c.createOscillator()
    v.gain.setValueAtTime(.00001,t)
    v.gain.linearRampToValueAtTime(vol,t+Math.min(.008,len*.14))
    v.gain.exponentialRampToValueAtTime(.0001,t+len)
    p.pan.value=pan
    if(noise){
      const f=c.createBiquadFilter()
      f.type='lowpass';f.Q.value=1.3;f.frequency.setValueAtTime(hz,t)
      f.frequency.exponentialRampToValueAtTime(endHz,t+len)
      o.buffer=this.noise
      o.connect(f).connect(v)
      o.start(t,Math.random()*1.8)
    }else{
      o.frequency.setValueAtTime(hz,t)
      o.frequency.exponentialRampToValueAtTime(endHz,t+len)
      o.connect(v)
      o.start(t)
    }
    v.connect(p).connect(this.master)
    o.stop(t+len+.01)
  }
  foot(phase,fast,low){
    const v=low?.44:fast?1:.75,pan=Math.floor(phase/Math.PI)%2?.25:-.25
    this.pulse(167,51,.091*v,.198,0,pan)
    this.pulse(1680,277,.136*v,.199,0,pan,true)
    this.pulse(882,217,.069*v,.168,.073,pan,true)
    this.pulse(307,268,.018*v,.28,.009,-pan)
  }
  click(){
    this.pulse(426,113,.076,.107)
    this.pulse(3411,714,.092,.097,0,0,true)
    this.pulse(2413,1263,.055,.077,.053,0,true)
  }
  relay(dim){
    this.click()
    this.pulse(1851,335,.048,.161,.147,-.32,true)
    this.pulse(238,129,.028,.23,.157,-.27)
    this.pulse(dim?364:134,dim?134:364,.006,.767,.168,.34)
  }
  thunder(){
    if(this.enabled)this.field.thunder()
  }
  motor(){
    this.click()
    this.pulse(322,216,.023,1.723,.036,-.474)
    this.pulse(681,471,.091,1.79,.035,-.356,true)
    this.pulse(208,132,.047,.145,1.738,-.434)
  }
}
