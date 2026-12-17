// Capture the real offline application on a deterministic clock. The same
// camera, shaders, light switches, sound graph and poses work in the browser.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {writeFileSync} from 'node:fs'
import {inspect} from '../tests/browser.mjs'
import {soundtrack} from '../tests/sound.mjs'
import {station} from '../src/scene/station.js'
import {roomAt} from '../src/scene/plan.js'
import {slide} from '../src/walk.js'

const shots=[
  // Seconds, camera at start and end [x, eye, z, yaw, pitch, zoom].
  [5.4,[.177,1.44,-7.351,.615,-.041,0],[-.424,1.505,-8.262,.042,-.021,.17]],
  [3.7,[-.906,1.46,-3.777,1.704,-.102,.07],[-1.123,1.557,-3.033,1.425,.031,.18]],
  [4.5,[.017,1.363,2.053,.052,-.08,.085],[-.038,1.442,-1.323,-.119,-.042,0]],
  [5.9,[-.454,1.416,-4.504,-1.556,-.036,.092],[3.673,1.37,-4.548,-1.59,-.068,0]],
  [4.1,[3.243,1.267,-3.958,-2.712,-.168,.147],[4.052,1.394,-3.81,-3.454,-.36,.063]],
  [2.8,[5.147,1.397,-4.053,-3.064,-.208,.142],[5.65,1.345,-3.789,-3.393,-.118,.224]],
  [3.2,[5.038,1.323,-4.997,-.373,-.288,.216],[5.928,1.21,-4.897,.105,-.121,.091]],
  [6.9,[3.454,1.417,-4.914,-1.682,-.092,0],[5.272,1.503,-4.034,-1.334,-.011,.036]],
  [4.2,[5.852,1.454,-4.776,-1.712,.136,.267],[5.793,1.59,-4.118,-1.352,.097,.241]]
]
const length=+shots.reduce((a,b)=>a+b[0],0).toFixed(2)
const switchAt=+(length-shots.at(-1)[0]-shots.at(-2)[0]+1.5).toFixed(1)
function frame(sec){
  let start=0
  for(const [id,[duration,a,b]] of shots.entries()){
    if(sec<start+duration-.000001){
      const t=Math.max(0,(sec-start)/duration)
      const w=t*(.57+.43*t*(3-2*t))
      const [x,y,z,yaw,pitch,zoom]=a.map((n,j)=>n+(b[j]-n)*w)
      const rise=(id===2||id===3)?.061*Math.exp(-((id===2?z:x-2.03)**2)*1.3):0
      return {id,x,y:y+rise,z,yaw,pitch,zoom,time:7.94+sec,day:1,rain:.37,
        dim:sec>=switchAt,relay:Math.abs(sec-switchAt)<.001?true:undefined}
    }
    start+=duration
  }
  throw Error('Past end of tour')
}
function check(){
  const {obstacles}=station()
  let prev=null
  for(let i=0;i<Math.round(30*length);i++){
    const f=frame(i/30)
    const p={...(prev?.id===f.id?prev:f)}
    slide(p,f.x-p.x,f.z-p.z,obstacles)
    if(roomAt(f.x,f.z)<0||Math.hypot(p.x-f.x,p.z-f.z)>.001){
      console.warn(`Check camera path of shot ${f.id} at ${(i/30).toFixed(2)}s, expected (${f.x}, ${f.z}), collision at (${p.x}, ${p.z})`)
      return false
    }
    prev=f
  }
  console.log(`All ${shots.length} camera paths checked, ${length} s`)
  return true
}
if(!check())process.exit(1)
if(process.argv.includes('--check'))process.exit(0)

const board=process.argv.includes('--board')
const fps=Number(process.env.FPS||30),spp=Number(process.env.SPP||2)
const width=Number(process.env.W||(board?1024:1920)),height=width*9/16
const dpr=Number(process.env.DPR||(board?1:4/3))
const {browser,page,errors}=await inspect({width,height,dpr})
async function capture(sec,dt,master=false){
  const jpeg=await page.evaluate(({data,dt,spp,master})=>{
    const {view,p}=window.demo
    const {x,y,z,yaw,pitch,zoom,time,dim}=data
    Object.assign(p,{x,y,z,yaw,pitch})
    view.lighting.observe(dim,master)
    view.lighting.update(dt,p)
    for(let i=0;i<spp;i++)view.draw(p,time,zoom)
    return view.renderer.domElement.toDataURL('image/jpeg',.974).split(',')[1]
  },{data:frame(sec),dt,spp,master})
  if(errors.length)throw Error(errors[0])
  if(!jpeg)throw Error('Empty image, inspect GPU memory')
  return Buffer.from(jpeg,'base64')
}
async function proofs(){
  let start=0
  for(const [id,[len]] of shots.entries()){
    for(const [i,t] of [.015,.49,.977].entries()){
      writeFileSync(`.work/screens/shot${id}-${i}.jpg`,await capture(start+len*t,1,true))
    }
    start+=len
  }
}
async function record(){
  const samples=Array.from({length:Math.round(10*length)},(_,i)=>frame(i/10))
  const rate=48000,pcm='.work/tour.pcm'
  await soundtrack(page,samples,pcm,rate)
  const filter=`scale=${width}:${height}:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p,fade=t=out:st=${length-.8}:d=0.8`
  const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y',
    '-f','image2pipe','-c:v','mjpeg','-framerate',String(fps),'-i','pipe:0',
    '-f','s16le','-ar',String(rate),'-ac','2','-i',pcm,
    '-vf',filter,'-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',
    '-c:v','libx264','-preset','medium','-threads','4','-crf','16','-movflags','+faststart',
    '-metadata','title=Habitat 21 · Laboratorium',
    '-af',`volume=1.48,afade=t=out:st=${length-1.08}:d=1.08`,
    '-c:a','aac','-b:a','192k','.work/habitat21.mp4'],{stdio:['pipe','ignore','inherit']})
  const done=once(ff,'exit')
  const start=Date.now()
  let closed=false
  ff.stdin.on('error',()=>closed=true)
  try {
    const n=Math.round(length*fps)
    for(let i=0;i<n;i++){
      const buf=await capture(i/fps,i===0?1:1/fps)
      if(closed||ff.exitCode!==null)throw Error('Encoder exited early')
      if(!ff.stdin.write(buf))await once(ff.stdin,'drain')
      if(i%(2*fps)===0)console.log(`${i/fps} s  /  ${length} s    ${((Date.now()-start)/1000).toFixed(1)} s elapsed`)
    }
  }finally{ff.stdin.end()}
  const [code]=await done
  if(code)throw Error('ffmpeg '+code)
  console.log(`${Math.round(length*fps)} frames exported to .work/habitat21.mp4`)
}
try{
  console.log(await page.evaluate(()=>{
    const {clock,view}=window.demo
    clock.freeze=true
    view.quality=2
    view.resize()
    return [view.hdr.width,view.hdr.height]
  }))
  if(board)await proofs()
  else await record()
}finally{await browser.close()}
