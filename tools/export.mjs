import {station} from '../src/scene/station.js'
import {STRIDE,WIDTH} from '../src/scene/forge.js'
import {SUN,SUN_B,SUN_C} from '../src/scene/plan.js'
import {mkdirSync,writeFileSync,openSync,writeSync,closeSync} from 'node:fs'
import {BULB,LED,CRT} from '../src/scene/materials.js'
import {createHash} from 'node:crypto'
mkdirSync('.work',{recursive:true})
const g=station({offline:true})
const parts=g.parts.filter(b=>!b.flags.glass)
let nv=0,nt=0
for(const p of parts){nv+=p.n;nt+=p.count/3}
const vertices=new Float32Array(nv*3),triangles=new Uint32Array(nt*3),colors=new Float32Array(nt*6)
let base=0,idx=0
for(const b of parts){
  const v=b.vertices
  for(let i=0;i<b.n;i++)for(let j=0;j<3;j++)vertices[(base+i)*3+j]=v[i*STRIDE+j]
  for(let i=0;i<b.count;i+=3){
    const s=b.indices[i]*STRIDE
    const metal=v[s+10],type=v[s+11]
    for(let j=0;j<3;j++){
      triangles[idx+j]=base+b.indices[i+j]
      const a=v[s+6+j]**2.2
      colors[idx*2+j]=a*(type===CRT?.023:1-metal*.61)
      colors[idx*2+j+3]=a*(type===BULB?Math.min(16,v[s+12]*1.3):type===LED?1.7:type===CRT?[.044,.065,.044][j]:0)
    }
    idx+=3
  }
  base+=b.n
}
const {h,n,samples}=g.atlas
const digest=createHash('sha256')
console.log(nv+' vertices, '+nt+' triangles, '+n+' samples, '+g.lights.length+' lights, '+WIDTH+' × '+h)
let fd=openSync('.work/world.bin','w')
for(const data of [
  new Uint32Array([WIDTH*h,nv,nt,g.lights.length]),new Float32Array([...SUN,...SUN_B,...SUN_C]),
  vertices,triangles,colors,new Float32Array(g.lights.flat()),samples.subarray(0,WIDTH*h*6)
]){writeSync(fd,data);digest.update(data)}
closeSync(fd)
writeFileSync('.work/meta.json',JSON.stringify({
  height:h,width:WIDTH,count:n,objects:g.count,triangles:nt,lights:g.lights.length,
  samplesPerPoint:Number(process.argv[2]||256),bounces:Number(process.argv[3]||4),hash:digest.digest('hex')
}))
