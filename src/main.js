import {station} from './scene/station.js'
import {View} from './render/renderer.js'
import {makeTextures} from './render/assets.js'
import {Controls} from './controls.js'

const canvas=document.getElementById('scene')
const loading=document.getElementById('loading')
const loadText=document.getElementById('loadText')
const inspect=new URLSearchParams(location.search).has('inspect')
const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
async function main(){
  await nextFrame()
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'})
  if(!gl||!gl.getExtension('EXT_color_buffer_float')){
    throw new Error('Do zwiedzania potrzebna jest przeglądarka z WebGL 2 i aktywną akceleracją sprzętową.')
  }
  const stationModel=station()
  loadText.textContent='Wczytywanie światła i materiałów'
  const textures=await makeTextures(stationModel,DATA)
  loadText.textContent='Przygotowywanie odbić'
  await nextFrame()
  const view=new View(canvas,stationModel,textures)
  window.addEventListener('resize',()=>view.resize())
  const controls=new Controls(canvas,stationModel,view)
  const p=controls.p
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault()
    controls.pause()
    loading.hidden=false
    loading.style.opacity=1
    loadText.textContent='Przywracanie obrazu'
  })
  canvas.addEventListener('webglcontextrestored',()=>location.reload())
  let then=0,time=0
  // Fixed instants for repeatable lighting / camera comparisons by the
  // local verification tools. No control object is exposed in normal use.
  const clock={fixed:null,freeze:false}
  function tick(t){
    const elapsed=then?(t-then)*.001:0
    const dt=Math.min(.075,elapsed)
    then=t
    time+=dt
    if(!document.hidden&&!gl.isContextLost()&&!clock.freeze){
      view.measure(elapsed)
      controls.update(dt)
      view.draw(controls.deck.camera(p),clock.fixed??time,controls.deck.mode?0:controls.walk.zoom)
      controls.afterDraw()
    }
    requestAnimationFrame(tick)
  }
  view.draw(p,0)
  if(inspect){
    window.demo={view,p,controls,clock,move(x,y,z,yaw,pitch){
      controls.external=true
      controls.seated=false
      controls.walk.reset({x,y,z,yaw,pitch})
      view.history=0
    }}
    loading.hidden=true
  }
  loading.style.opacity=0
  setTimeout(()=>loading.hidden=true,700)
  requestAnimationFrame(tick)
}
main().catch(e=>{
  console.error(e)
  loadText.textContent=e.message
  loading.querySelector('.bar').hidden=true
})
