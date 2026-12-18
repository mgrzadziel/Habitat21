import {UPPER,pots,windows} from './scene/upper-plan.js'

const species=[
  ['Mrokwa','Bulwy gromadzą skrobię pod warstwą torfu. Na targu na palach jedną bulwą płaci się za przeprawę.','ATGC CTAA TGGC'],
  ['Żagiel','Szerokie liście oddają najwięcej tlenu. Żeglarze z koron drzew suszą je na płótno, zanim zasiedli je świecący pasożyt.','GCTA AGGT CATA'],
  ['Iskra','Kwaśne owoce dojrzewają w mgle. Kamienne miasta zakazały wywozu nasion po tym, jak sad w jedną noc wrósł w mur.','TTAC GGAC ATCG']
]
export function target({x,z,yaw=0}){
  if(Math.hypot(x,z+9.96)<.94)return 'scope'
  if(x>11.8&&z> -4&&z< -2.44)return 'bunk'
  if(z< -4.85&&z> -6.5&&pots.some(v=>Math.abs(v-x)<.64))return 'crop'
  for(const [a,b,angle,w] of windows){
    const dx=x-a,dz=z-b
    if(Math.cos(yaw-angle)>.55 && Math.abs(dx*Math.cos(angle)-dz*Math.sin(angle))<w/2 &&
       Math.abs(dx*Math.sin(angle)+dz*Math.cos(angle))<2.1)return 'blind'
  }
  return ''
}

export class Upper{
  constructor(view){
    this.view=view
    this.water=[0,0,0]
    this.lit=[0,0,0]
    this.oxygen=20.6
    this.food=0
    this.panel=document.createElement('aside')
    this.panel.style.cssText='position:fixed;top:5%;left:4%;z-index:12;width:min(330px,85vw);padding:16px;background:#091c20ed;border-left:3px solid #e8ad58;color:#d4ede1;font:14px/1.5 monospace;white-space:pre-line;max-height:65vh;overflow:auto'
    this.reticle=document.createElement('div')
    this.reticle.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:10;background:radial-gradient(circle,transparent 39vmin,#061214bc 48vmin),linear-gradient(#c0f5dd90 0 0) center/1px 5vmin no-repeat,linear-gradient(#c0f5dd90 0 0) center/5vmin 1px no-repeat'
    this.reticle.hidden=true
    document.body.append(this.reticle,this.panel)
    this.panel.hidden=true
    window.addEventListener('wheel',e=>{
      if(this.mode==='scope'){e.preventDefault();this.change(-Math.sign(e.deltaY))}
    },{passive:false})
  }
  close(){
    this.reticle.hidden=true
    this.mode=''
    this.panel.hidden=true
    this.view.history=0
  }
  open(mode,p){
    this.reticle.hidden=mode!=='scope'
    this.mode=mode
    this.mag=3
    this.i=pots.findIndex(v=>Math.abs(v-p.x)<.64)
    if(mode==='scope'){p.yaw=0;p.pitch=-.12}
    this.draw()
  }
  change(n){
    this.view.history=0
    this.mag=Math.min(12,Math.max(1,this.mag+n))
    this.draw()
  }
  key(code){
    if(!this.mode)return false
    const i=this.i
    if(this.mode==='crop'){
      if(code==='KeyV')this.water[i]=Math.min(100,this.water[i]+25)
      else if(code==='KeyX')this.lit[i]=1-this.lit[i]
      else return false
      this.view.history=0
      this.draw()
      return true
    }
    if(this.mode!=='scope')return false
    if(['Equal','NumpadAdd','Minus','NumpadSubtract'].includes(code)){
      this.change(['Equal','NumpadAdd'].includes(code)?1:-1)
      return true
    }
    return false
  }
  draw(){
    const el=this.panel,i=this.i
    el.hidden=false
    const button=(label,fn)=>{
      const b=document.createElement('button')
      b.style.cssText='background:#21504d;color:white;padding:8px;margin:6px 6px 0 0;cursor:pointer'
      b.textContent=label
      b.onclick=fn
      el.append(b)
    }
    if(this.mode==='scope'){
      el.textContent='⊕  TARAS   /   '+this.mag+'×   ·   mysz / strzałki · zoom ±\n'
      button('−',()=>this.change(-1))
      button('+',()=>this.change(1))
      return
    }
    if(this.mode==='bunk'){
      el.textContent='KOJA 02   /   odpoczynek\nPod poduszką tkwi węzeł z łyka. Kupiec ostrzegał, że rozplątanie go zatrzyma deszcz na godzinę. Nie pamiętał już imienia córki.'
      return
    }
    const [name,note,dna]=species[i]
    el.textContent=name.toUpperCase()+'   /   '+(i+1)+'\n'+note+'\n\nDNA · fragment podwójnej helisy\n5′ '+dna+' 3′\n3′ '+dna.replace(/[ATCG]/g,c=>({A:'T',T:'A',C:'G',G:'C'})[c])+' 5′\n\nWoda '+Math.ceil(this.water[i])+'%   O₂ '+this.oxygen.toFixed(2)+'%\nPorcje w zasobniku '+this.food+'\n'
    button(this.lit[i]?'X · Zgaś':'X · Włącz lampę',()=>this.key('KeyX'))
    button('V · Podlej',()=>this.key('KeyV'))
  }
  tick(dt){
    this.timer=(this.timer||0)+dt
    if(this.timer>=1){
      this.timer-=1
      let gain=0
      for(let i=0;i<3;i++)if(this.lit[i]&&this.water[i]>0){
        this.water[i]--
        gain+=i===1?.018:.007
        if(this.water[i]%25===0&&i!==1)this.food++
      }
      this.oxygen=Math.max(19.5,Math.min(21,this.oxygen+gain-.005))
      if(this.mode==='crop')this.draw()
    }
    const u=this.view.uniforms
    u.uGrow.value.fromArray(this.lit)
    u.uWater.value.fromArray(this.water)
  }
  camera(p){
    if(this.mode==='scope')return {...p,x:0,y:UPPER.y+1.42,z:-10.44,mag:this.mag}
    if(this.mode==='bunk')return {...p,x:12.52,y:UPPER.y+.98,z:-3.04,yaw:-Math.PI/2,pitch:.16}
    return p
  }
}
