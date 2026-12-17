import {station} from '../src/scene/station.js'
import {forestGeometry} from '../src/scene/exterior.js'
import sharp from 'sharp'
import {STRIDE,WIDTH} from '../src/scene/forge.js'
import {SUN,SUN_B,SUN_C,BIO,inRoom} from '../src/scene/plan.js'
import {mkdirSync,writeFileSync,openSync,writeSync,closeSync} from 'node:fs'
import {BULB,LED,CRT,LIQUID,SPECIMEN,FIBER} from '../src/scene/materials.js'
import {createHash} from 'node:crypto'
const verifyOnly=process.argv.includes('--hash')
if(!verifyOnly)mkdirSync('.work',{recursive:true})
const g=station({offline:true})
const parts=g.parts.filter(b=>!b.flags.glass)
let nv=0,nt=0
for(const p of parts){nv+=p.n;nt+=p.count/3}
const vertices=new Float32Array(nv*3),triangles=new Uint32Array(nt*3),colors=new Float32Array(nt*7)
let base=0,idx=0
for(const b of parts){
  const v=b.vertices
  for(let i=0;i<b.n;i++)for(let j=0;j<3;j++)vertices[(base+i)*3+j]=v[i*STRIDE+j]
  for(let i=0;i<b.count;i+=3){
    const s=b.indices[i]*STRIDE
    const metal=v[s+10],type=v[s+11]
    const emitter=type===LIQUID||type===SPECIMEN||type===FIBER
    const id=idx/3*7
    colors[id+6]=emitter?1:inRoom(BIO,v[s],v[s+2])?2:0
    for(let j=0;j<3;j++){
      triangles[idx+j]=base+b.indices[i+j]
      const a=v[s+6+j]**2.2
      colors[id+j]=a*(type===CRT?.023:emitter?.22:1-metal*.61)
      colors[id+j+3]=a*(emitter?v[s+12]*.89:type===BULB?Math.min(16,v[s+12]*1.3):type===LED?1.7:type===CRT?[.044,.065,.044][j]:0)
    }
    idx+=3
  }
  base+=b.n
}
const {h,n,samples}=g.atlas
const lights=g.lights.map(lamp=>{
  if(lamp[7]===0&&inRoom(BIO,lamp[0],lamp[2]))lamp[7]=2
  return lamp
})
const digest=createHash('sha256')
console.log(nv+' vertices, '+nt+' triangles, '+n+' samples, '+g.lights.length+' lights, '+WIDTH+' × '+h)
let fd=verifyOnly?null:openSync('.work/world.bin','w')
for(const data of [
  new Uint32Array([WIDTH*h,nv,nt,g.lights.length]),new Float32Array([...SUN,...SUN_B,...SUN_C]),
  vertices,triangles,colors,new Float32Array(lights.flat()),samples.subarray(0,WIDTH*h*6)
]){if(!verifyOnly)writeSync(fd,data);digest.update(data)}
if(!verifyOnly)closeSync(fd)
// A second acceleration structure lets the baker look beyond a window.
// Store leaf coordinates as well as indices for alpha-tested intersections.
const forest=forestGeometry()
const {data:fronds,info}=await sharp('assets/art/fronds.png').ensureAlpha().raw().toBuffer({resolveWithObject:true})
const size=forest.groups.reduce((n,g)=>n+g.attributes.position.count,0)
const faces=forest.groups.reduce((n,g)=>n+g.index.count/3,0)
const xyz=new Float32Array(size*3),uvt=new Float32Array(size*3),index=new Uint32Array(faces*3)
let cursor=0,elem=0
for(const mesh of forest.groups){
  const {position,uv,growth}=mesh.attributes
  xyz.set(position.array,3*cursor)
  for(let i=0;i<position.count;i++){
    const j=3*(cursor+i)
    uvt[j]=uv.getX(i)
    uvt[j+1]=uv.getY(i)
    uvt[j+2]=growth.getX(i)
  }
  for(const i of mesh.index.array)index[elem++]=cursor+i
  cursor+=position.count
}
fd=verifyOnly?null:openSync('.work/forest.bin','w')
for(const data of [new Uint32Array([size,faces,info.width,info.height]),xyz,uvt,index,fronds]){
  if(!verifyOnly)writeSync(fd,data)
  digest.update(data)
}
if(!verifyOnly)closeSync(fd)
console.log('Rainforest',size,'vertices,',faces,'triangles,',forest.leaves,'leaves')
if(verifyOnly)console.log(digest.digest('hex'))
else writeFileSync('.work/meta.json',JSON.stringify({
  height:h,width:WIDTH,layers:6,count:n,objects:g.count,triangles:nt,lights:lights.length,forestTriangles:faces,leaves:forest.leaves,
  samplesPerPoint:Number(process.argv[2]||256),bounces:Number(process.argv[3]||4),hash:digest.digest('hex')
}))
