import {upperRooms} from './scene/upper-plan.js'
import {Upper,target} from './upper.js'
import {START,ROOMS,VIEWS,roomAt,HALL_VIEW,BIO,STORE,inRoom} from './scene/plan.js'
import {stockAt} from './stock.js'
import {phases} from './render/lighting.js'
import {Walk} from './walk.js'
import {CabinSound} from './audio.js'
import {Navigation,linkedRoom} from './navigation.js'
const $=id=>document.getElementById(id)
const group=s=>[...document.querySelectorAll(s)]
const icon=(id,name)=>$(id).querySelector('use').setAttribute('href','#'+name)
const pressed=(button,active)=>button.setAttribute('aria-pressed',String(active))
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
const percent=x=>Math.round(x*100)+'%'
const polish=x=>x.toFixed(2).replace('.',',')
const setBar=(input,v)=>{
  input.value=v
  input.style.setProperty('--progress',percent((input.valueAsNumber-Number(input.min))/(Number(input.max)-Number(input.min))))
}
const rainName=x=>x===0?'Bez deszczu':x<.45?'Mżawka':x<.865?'Deszcz':'Ulewa'
const opening=()=>innerWidth/innerHeight<1?{...START,x:-.163,yaw:1.018}:START
const movement=['KeyA','KeyW','KeyS','KeyD','ArrowUp','ArrowDown','ArrowRight','ArrowLeft','PageUp','PageDown','KeyC','ShiftLeft','ShiftRight','ControlLeft','KeyZ']
const standingMotion=['KeyA','KeyW','KeyS','KeyD','ArrowUp','ArrowDown']
const pages=['Map','Light','Camera','Photo','Help']
export class Controls {
  constructor(canvas,g,view){
    this.canvas=canvas
    this.view=view
    this.deck=new Upper(view)
    this.sun=view.lighting
    this.walk=new Walk(g.obstacles)
    const first=linkedRoom(location.hash)
    this.walk.reset(first<0?opening():VIEWS[first])
    this.sound=new CabinSound()
    this.p=this.walk.pose
    this.touch=matchMedia('(pointer:coarse)').matches
    this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
    this.sun.allowLightning=!this.reduced
    this.sun.thunder=()=>this.sound.thunder()
    this.walk.sway=this.reduced?0:1
    this.walk.onStep=(...args)=>this.sound.foot(...args)
    this.walk.onDeck=upper=>this.toast(upper?'GÓRNY POKŁAD':'03   ·   Kabina')
    this.walk.onRoom=i=>this.walk.upper?this.toast(upperRooms[i].name):this.toast(ROOMS[i].id+'   ·   '+ROOMS[i].name)
    this.panel=false
    this.locked=false
    this.active=false
    this.manual=false
    this.touchLook=null
    this.touchStick=null
    this.seated=false
    this.lastLamp=1
    this.navigation=new Navigation($('roomPlan'),$('roomChoices'),i=>this.chooseRoom(i))
    window.addEventListener('hashchange',()=>this.chooseRoom(linkedRoom(location.hash)))
    this.handleKeys()
    this.handlePointer()
    this.settings()
    this.updatePanel()
  }
  toast(text,ms=1750){
    clearTimeout(this.toastTimer)
    $('toast').textContent=text
    $('toast').classList.add('visible')
    this.toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),ms)
  }
  setActive(value){
    this.active=value
    if(!value)this.hintKey=''
    document.body.classList.toggle('active',value)
    $('hud').inert=value||this.panel
    if(!value) {
      this.deck.close()
      this.walk.clear()
      this.manual=false
      this.drag=null
      this.touchLook=null
      this.touchStick=null
      $('joystick').hidden=true
      $('interaction').hidden=true
    }
  }
  requestLook(){
    this.canvas.focus({preventScroll:true})
    if(this.touch||this.locked)return
    if(!this.canvas.requestPointerLock)return this.dragMode()
    try{
      const lock=this.canvas.requestPointerLock()
      lock?.catch(()=>this.dragMode())
    }catch{this.dragMode()}
  }
  dragMode(){
    if(this.locked||this.panel||this.manual)return
    this.manual=true
    this.setActive(true)
    this.toast('Przeciągaj myszą, by się rozejrzeć. Esc przywraca menu.',3600)
  }
  pause() {
    if(document.pointerLockElement===this.canvas)document.exitPointerLock()
    this.setActive(false)
  }
  phase(i,immediate=false) {
    this.sun.set(i,immediate||this.reduced)
    this.sound.click()
    if(!this.panel)this.toast(phases[i].name)
    this.updatePanel()
  }
  rain(){
    const now=this.sun.goalRain
    const intensity=now>=.864?0:now<.15?.37:1
    this.sun.setRain(intensity,this.reduced)
    this.sound.click()
    this.toast(rainName(intensity))
    this.updatePanel()
  }
  toggleBlinds(){
    const down=this.view.blinds.target<.5
    this.view.blinds.set(down?1:0,this.reduced)
    this.sound.motor()
    this.toast(down?'Opuszczanie osłon':'Podnoszenie osłon')
    this.updatePanel()
  }
  lamps(){
    if(this.sun.bulbs>.01){this.lastLamp=this.sun.bulbs;this.sun.bulbs=0}
    else this.sun.bulbs=this.lastLamp
    this.sound.click()
    this.toast(this.sun.bulbs?'Lampy włączone':'Lampy wyłączone')
    this.updatePanel()
  }
  async audio(){
    try{
      await this.sound.set(!this.sound.enabled)
      if(this.sound.enabled)this.sound.click()
      pressed($('audio'),this.sound.enabled)
      icon('audio',this.sound.enabled?'speaker':'mute')
      this.toast(this.sound.enabled?'Dźwięk włączony':'Dźwięk wyłączony')
    }catch{this.toast('Ta przeglądarka nie obsługuje dźwięku')}
  }
  async fullscreen(){
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch{this.toast('Pełny ekran jest niedostępny w tym oknie.')}
  }
  async photo(){
    const photo=this.view.photo
    const toggle=photo.set(!photo.enabled)
    if(photo.enabled&&!this.panel)this.toast('Tryb foto   ·   P zapisuje kadr, K wraca do spaceru',3000)
    if(!photo.enabled)this.toast('Tryb foto wyłączony')
    this.updatePanel()
    await toggle
    if(photo.error)this.toast(photo.error)
    this.updatePanel()
  }
  handlePointer(){
    const canvas=this.canvas,walk=this.walk
    document.addEventListener('pointerlockchange',()=>{
      this.locked=document.pointerLockElement===canvas
      this.setActive(this.locked)
      if(this.locked&&!this.introShown){
        this.introShown=true
        this.toast('WASD   ·   Ruch       Esc   ·   Menu',2400)
      }
    })
    document.addEventListener('pointerlockerror',()=>this.dragMode())
    canvas.addEventListener('contextmenu',e=>e.preventDefault())
    canvas.addEventListener('pointerdown',e=>{
      if(this.panel){this.dialog(null);return}
      if(e.pointerType==='touch'){
        this.touch=true
        this.setActive(true)
        canvas.setPointerCapture(e.pointerId)
        const info={id:e.pointerId,x:e.clientX,y:e.clientY}
        if(e.clientX<innerWidth*.46&&this.touchStick===null){
          this.touchStick=info
          const j=$('joystick')
          j.hidden=false
          j.style.left=info.x+'px';j.style.top=info.y+'px'
          j.firstElementChild.style.transform=''
        }else if(!this.touchLook)this.touchLook=info
      }else if(e.button===2&&this.locked)walk.focus=true
      else if(e.button===0&&!this.locked){
        canvas.setPointerCapture(e.pointerId)
        this.drag={x:e.clientX,y:e.clientY,distance:0}
      }
    })
    document.addEventListener('mousemove',e=>{
      if(this.locked&&!this.panel&&Math.abs(e.movementX)<innerWidth*.7&&Math.abs(e.movementY)<innerHeight*.72)
        walk.look(e.movementX,e.movementY)
    })
    canvas.addEventListener('pointermove',e=>{
      if(this.panel||this.locked)return
      if(e.pointerType==='touch'){
        const s=this.touchStick,t=this.touchLook
        if(s&&e.pointerId===s.id){
          const dx=e.clientX-s.x,dy=e.clientY-s.y,d=Math.max(43,Math.hypot(dx,dy))
          walk.stick.x=dx/d;walk.stick.y=dy/d
          $('joystick').firstElementChild.style.transform='translate('+dx/d*33+'px,'+dy/d*33+'px)'
        }else if(t&&e.pointerId===t.id){
          walk.look(e.clientX-t.x,e.clientY-t.y,2.24)
          t.x=e.clientX;t.y=e.clientY
        }
      }else if(this.drag){
        const dx=e.clientX-this.drag.x,dy=e.clientY-this.drag.y
        this.drag.distance+=Math.hypot(dx,dy)
        if(this.drag.distance>=3){
          this.setActive(true)
          walk.look(dx,dy,1.53)
        }
        this.drag.x=e.clientX;this.drag.y=e.clientY
      }
    })
    const release=e=>{
      if(e.pointerType==='touch') {
        if(this.touchStick?.id===e.pointerId) {
          this.touchStick=null
          walk.stick.x=walk.stick.y=0
          $('joystick').hidden=true
        }
        if(this.touchLook?.id===e.pointerId)this.touchLook=null
      }else {
        if(e.button===2)walk.focus=false
        if(e.button===0&&this.drag){
          const click=this.drag.distance<3
          this.drag=null
          if(e.type==='pointerup'&&click&&!this.manual)this.requestLook()
          else if(!this.manual&&!this.locked)this.setActive(false)
        }
      }
    }
    canvas.addEventListener('pointerup',release)
    canvas.addEventListener('pointercancel',release)
    $('enter').onclick=()=>this.requestLook()
    $('interaction').onclick=()=>this.interact()
    window.addEventListener('blur',()=>this.pause())
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden){this.pause();this.sound.context?.suspend()}
      else if(this.sound.enabled)this.sound.context?.resume()
    })
  }
  handleKeys(){
    window.addEventListener('keydown',e=>{
      if(e.metaKey||e.altKey||e.ctrlKey&&e.code!=='ControlLeft')return
      if(e.code==='Escape'){
        if(this.panel)this.dialog(null)
        else this.pause()
        document.body.classList.remove('clean')
        return
      }
      if(e.code==='KeyN'){
        if(!e.repeat)this.dialog(this.panelPage==='Map'?null:'Map')
        return
      }
      if(this.panelPage==='Map'&&/^Digit[1-9]$/.test(e.code)&&+e.code[5]<=ROOMS.length){
        if(!e.repeat)this.chooseRoom(+e.code[5]-1)
        return
      }
      if(e.code==='KeyO'||e.code==='Slash'){
        if(!e.repeat)this.dialog(this.panel?null:e.code==='KeyO'?'Light':'Help')
        return
      }
      if(this.panel)return
      if(this.deck.key(e.code)){e.preventDefault();return}
      if(movement.includes(e.code)){
        e.preventDefault()
        if(!this.active)this.setActive(true)
        if(this.seated&&standingMotion.includes(e.code))this.leaveSeat()
        this.walk.keys.add(e.code)
        return
      }
      if(e.repeat)return
      switch(e.code) {
        case 'KeyH':document.body.classList.toggle('clean');break
        case 'KeyF':this.fullscreen();break
        case 'KeyM':this.audio();break
        case 'KeyB':this.toggleBlinds();break
        case 'KeyL':this.lamps();break
        case 'KeyT':this.phase((Math.round(this.sun.goal)+1)%4);break
        case 'KeyG':this.rain();break
        case 'KeyP':this.save();break
        case 'KeyK':this.photo();break
        case 'KeyE':this.interact();break
        case 'Digit0':this.goto(-2);break
        case 'KeyR':this.goto(-1);break
        default:
          if(!/^Digit[1-9]$/.test(e.code)||Number(e.code[5])>VIEWS.length)return
          this.goto(Number(e.code[5])-1)
      }
      e.preventDefault()
    })
    window.addEventListener('keyup',e=>this.walk.keys.delete(e.code))
  }
  goto(n){
    this.deck.close()
    this.seated=false
    if(n>=0&&this.walk.upper){
      this.walk.reset(upperRooms[n].view)
      this.view.history=0
      this.toast(upperRooms[n].name)
      return
    }
    this.walk.reset(n===-2?HALL_VIEW:n<0?opening():VIEWS[n])
    this.view.history=0
    this.toast(n===-2?'Śluzy':n<0?'Habitat 21':ROOMS[n].id+'  ·  '+ROOMS[n].name)
  }
  chooseRoom(n){
    if(this.panel)this.dialog(null)
    this.goto(n)
    if(this.touch)this.setActive(true)
    this.canvas.focus({preventScroll:true})
  }
  action(){
    if(this.deck.mode)return 'exitDeck'
    if(this.walk.upper)return target(this.p)
    if(this.seated)return 'stand'
    const p=this.p,s=-Math.sin(p.yaw),c=-Math.cos(p.yaw)
    if(inRoom(BIO,p.x,p.z))return 'observe'
    if(inRoom(STORE,p.x,p.z))return 'stock'
    const dx=.321-p.x,dz=-9.121-p.z,d=Math.hypot(dx,dz)
    if(d<1.73&&(dx*s+dz*c)/d>(d<1.05?.65:.82)&&p.pitch<.18)return 'sit'
    if(s<-.23){
      const t=(-2.03-p.x)/s,z=p.z+c*t,y=p.y+Math.tan(p.pitch)*t
      if(t<2.66&&y>.716&&y<2.323&&((z<-.692&&z>-5.868)||(z<-7.32&&z>-10.08)))return 'blind'
    }
    return ''
  }
  leaveSeat(){
    if(!this.seated)return
    this.seated=false
    this.walk.reset(this.beforeSeat)
    this.view.history=0
  }
  interact(){
    const action=this.action()
    if(action==='exitDeck')return this.deck.close()
    if(this.walk.upper&&action&&action!=='blind'){
      this.walk.clear()
      return this.deck.open(action,this.p)
    }
    if(action==='stock')this.toast(stockAt(this.p).contents,4200)
    if(action==='blind')this.toggleBlinds()
    if(action==='observe'){
      this.sun.observe(!this.sun.observation,this.reduced)
      this.sound.relay(this.sun.observation)
      this.toast(this.sun.observation?'Obserwacja bioluminescencji':'Światło robocze')
    }
    if(action==='sit') {
      this.beforeSeat={...this.p}
      this.walk.reset({x:.318,z:-9.137,y:1.291,yaw:.263,pitch:-.108})
      this.seated=true
      this.seatTime=0
      this.view.history=0
      this.sound.click()
    }
    if(action==='stand'){this.leaveSeat();this.sound.click()}
  }
  dialog(which){
    this.panel=!!which
    this.panelPage=which
    if(which) {
      this.pause()
      document.body.classList.remove('clean')
      this.canvas.blur()
    }
    $('panel').hidden=!which
    $('hud').inert=!!which
    document.body.classList.toggle('panel',!!which)
    for(const key of pages){
      pressed($('tab'+key),which===key)
      $(key.toLowerCase()+'Page').hidden=key!==which
    }
    $('options').setAttribute('aria-expanded',String(which==='Light'||which==='Camera'))
    $('camera').setAttribute('aria-expanded',String(which==='Photo'))
    $('help').setAttribute('aria-expanded',String(which==='Help'))
    $('map').setAttribute('aria-expanded',String(which==='Map'))
    $('reset').hidden=which==='Map'
    if(which){
      $('panel').scrollTop=0
      if(which==='Map')this.navigation.update(this.p)
    }
    if(which)this.updatePanel()
  }
  setQuality(index) {
    this.view.quality=index
    this.view.pixelBudget=2304000
    this.view.resize()
    this.updatePanel()
  }
  restore(){
    this.sun.bulbs=this.lastLamp=1
    this.sun.observe(false,this.reduced)
    this.sun.ev=0
    const photo=this.view.photo
    photo.set(false)
    photo.distance=0
    photo.aperture=11
    photo.target=96
    this.walk.sensitivity=.0021
    this.view.uniforms.uAir.value=.385
    this.view.uniforms.uGrain.value=.79
    this.view.blinds.set(0,this.reduced)
    this.sun.set(2,this.reduced)
    this.sun.setRain(.37,this.reduced)
    this.setQuality(1)
    this.toast('Przywrócono ustawienia')
  }
  settings(){
    $('map').onclick=()=>this.dialog('Map')
    $('discover').onclick=()=>{
      if(this.action()==='observe')this.interact()
      else this.chooseRoom(BIO.index)
    }
    $('startView').onclick=()=>this.chooseRoom(-1)
    $('options').onclick=$('touchMenu').onclick=()=>this.dialog('Light')
    $('camera').onclick=()=>this.dialog('Photo')
    $('help').onclick=()=>this.dialog('Help')
    $('reset').onclick=()=>this.restore()
    $('dismiss').onclick=()=>this.dialog(null)
    $('resume').onclick=()=>{
      this.dialog(null)
      if(!this.touch)this.requestLook()
      else this.setActive(true)
    }
    $('audio').onclick=()=>this.audio()
    $('fullscreen').onclick=()=>this.fullscreen()
    if(!document.fullscreenEnabled)$('fullscreen').hidden=true
    document.addEventListener('fullscreenchange',()=>icon('fullscreen',document.fullscreenElement?'contract':'expand'))
    for(const page of pages)$('tab'+page).onclick=()=>this.dialog(page)
    for(const el of group('[data-phase]'))el.onclick=()=>this.phase(+el.dataset.phase)
    for(const el of group('[data-quality]'))el.onclick=()=>this.setQuality(+el.dataset.quality)
    $('cycle').onclick=()=>{
      this.sun.auto=!this.sun.auto
      this.sun.goal=this.sun.phase
      this.sun.timer=this.sun.duration
      this.updatePanel()
    }
    $('save').onclick=()=>this.save()
    $('trace').onclick=()=>this.photo()
    const photo=this.view.photo
    for(const el of group('[data-count]'))el.onclick=()=>{
      photo.target=Number(el.dataset.count)
      this.updatePanel()
    }
    this.ranges={
      phase:[()=>this.sun.phase,v=>this.sun.set(v,true)],
      rain:[()=>this.sun.goalRain,v=>this.sun.setRain(v,true),v=>v?rainName(v)+' · '+percent(v):rainName(v)],
      bulbs:[()=>this.sun.bulbs,v=>this.sun.bulbs=v],
      blinds:[()=>this.view.blinds.target,v=>this.view.blinds.set(v,true)],
      air:[()=>this.view.uniforms.uAir.value,v=>{this.view.uniforms.uAir.value=v;this.view.history=0}],
      exposure:[()=>this.sun.ev,v=>this.sun.ev=v,x=>(x>0?'+':'')+polish(x)+' EV'],
      grain:[()=>this.view.uniforms.uGrain.value,v=>this.view.uniforms.uGrain.value=v],
      sensitivity:[()=>this.walk.sensitivity/.0021,v=>this.walk.sensitivity=.0021*v],
      aperture:[()=>photo.aperture,v=>{photo.aperture=v;photo.reset()},x=>x+' mm'],
      distance:[
        ()=>photo.distance?Math.log(photo.distance/.2)/Math.log(120):0,
        v=>{photo.distance=v===0?0:.2*120**v;photo.reset()},
        v=>v>0?polish(photo.distance)+' m':photo.samples?'Auto · '+polish(photo.focus)+' m':'Auto'
      ]
    }
    for(const [name,[,change]] of Object.entries(this.ranges)) {
      $(name).oninput=e=>{change(e.target.valueAsNumber);this.updatePanel()}
    }
  }
  updatePanel(){
    const id=Math.round(this.sun.goal)
    $('phaseName').textContent=phases[id].name
    icon('cycle',this.sun.auto?'pause':'start')
    pressed($('cycle'),this.sun.auto)
    for(const el of group('[data-phase]'))pressed(el,+el.dataset.phase===id)
    for(const el of group('[data-quality]'))pressed(el,+el.dataset.quality===this.view.quality)
    for(const [name,[get,,format=percent]] of Object.entries(this.ranges)) {
      const v=get()
      setBar($(name),v)
      const label=document.querySelector('output[for="'+name+'"]')
      if(label)label.value=format(v)
    }
    $('phase').setAttribute('aria-valuetext',phases[id].name)
    const view=this.view
    const photo=view.photo
    pressed($('trace'),photo.enabled)
    $('photoSettings').hidden=!photo.enabled
    $('ptMessage').textContent=photo.status
    $('ptProgress').firstElementChild.style.width=percent(Math.min(1,photo.samples/photo.target))
    for(const el of group('[data-count]'))pressed(el,+el.dataset.count===photo.target)
    $('stats').textContent=[view.hdr.width+' × '+view.hdr.height,view.fps?view.fps+' kl./s':'WebGL 2'].join('   ·   ')
  }
  save(){
    this.pendingSave=true
  }
  afterDraw(){
    if(!this.pendingSave)return
    this.pendingSave=false
    this.canvas.toBlob(blob=>{
      if(!blob){this.toast('Nie udało się zapisać kadru');return}
      const url=URL.createObjectURL(blob)
      const a=document.createElement('a')
      a.href=url
      a.download='Habitat21-'+ROOMS[roomAt(this.p.x,this.p.z)].name+'-'+Date.now()+'.png'
      a.click()
      setTimeout(()=>URL.revokeObjectURL(url),20000)
      this.toast('Zapisano kadr')
    },'image/png')
  }
  update(dt) {
    const walk=this.walk,p=this.p
    this.deck.tick(dt)
    if(this.deck.mode){
      walk.rotateKeys(dt)
      if(this.deck.mode==='scope'){
        p.yaw=clamp(p.yaw,-1.45,1.45)
        const vertical=Number(walk.keys.has('ArrowUp'))-Number(walk.keys.has('ArrowDown'))
        p.pitch=clamp(p.pitch+vertical*dt*.8,-1.15,1.15)
      }
    }else if(this.seated) {
      this.seatTime+=dt
      walk.rotateKeys(dt)
      p.yaw=clamp(p.yaw,-1.286,1.887)
      p.pitch=clamp(p.pitch,-1.074,1.314)
      const zoom=Number(walk.keys.has('KeyZ')||walk.focus)
      walk.zoom+=(zoom-walk.zoom)*(1-Math.exp(-dt*13))
      if(Math.abs(walk.zoom-zoom)<.00001)walk.zoom=zoom
    }else if(!this.external)walk.update(dt)
    this.sun.update(dt,p)
    const photo=this.view.photo
    const badge=$('photoBadge')
    badge.hidden=this.panel||!photo.enabled
    if(!badge.hidden&&badge.lastElementChild.textContent!==photo.status)badge.lastElementChild.textContent=photo.status
    if(this.view.frame%6===0){
      this.sound.update(p,this.sun.rain,this.view.uniforms.uDay.value,this.view.blinds.value)
      if(this.panel)this.updatePanel()
      if(this.panelPage==='Map')this.navigation.update(p)
      const state=inRoom(BIO,p.x,p.z)?(this.sun.observation?'work':'observe'):'visit'
      const discover=$('discover')
      if(discover.dataset.state!==state){
        discover.dataset.state=state
        discover.firstElementChild.textContent=state==='visit'?String(BIO.index+1):'E'
        discover.lastElementChild.textContent=state==='visit'?'Laboratorium':state==='work'?'Światło robocze':'Bioluminescencja'
      }
      const key=this.active?this.action():''
      if(key!==this.hintKey){
        this.hintKey=key
        this.hintStart=performance.now()
      }
      const read=key==='observe'&&performance.now()-this.hintStart>6400
      $('interaction').hidden=!key||(!this.touch&&(read||key==='stand'&&this.seatTime>3))
      if(key)$('interaction').lastElementChild.textContent=key==='stock'?'Sprawdź zapasy · '+stockAt(p).name:{
        scope:'Luneta',crop:'DNA / uprawa',bunk:'Odpocznij',exitDeck:'Powrót',
        sit:'Usiądź przy pulpicie',stand:'Wstań',
        observe:this.sun.observation?'Przywróć światło robocze':'Obserwuj bioluminescencję',
        blind:this.view.blinds.target>.5?'Podnieś osłony':'Opuść osłony'
      }[key]
    }
  }
}
