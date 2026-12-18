import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {gunzipSync} from 'node:zlib'
import {station} from '../src/scene/station.js'
import {forestGeometry} from '../src/scene/exterior.js'
import {START,VIEWS,ROOMS,PORTS,BIO,TANK,REAR,LAB,HALL_VIEW,roomAt} from '../src/scene/plan.js'
import {STRIDE,WIDTH} from '../src/scene/forge.js'
import {POSE_SIZE,updateColony,posedVertices} from '../src/scene/drift.js'
import {Walk,slide,deckHeight} from '../src/walk.js'
import {STORE,localPoint} from '../src/scene/plan.js'
import {STAIRS,UPPER,stairLeft,stairRight} from '../src/scene/upper-plan.js'
import {stockAt,bays,spacing} from '../src/stock.js'
import {collectParts,buildHierarchy} from '../src/render/hierarchy.js'

const meta=JSON.parse(readFileSync('assets/lighting.json','utf8'))
const base=station()
const forest=forestGeometry()
const opaque=base.parts.filter(p=>!p.flags.glass)

test('Baked atlas and deterministic scene agree',()=>{
  assert.equal(base.atlas.h,meta.height)
  assert.equal(base.atlas.n,meta.count)
  assert.equal(base.count,meta.objects)
  assert.equal(base.lights.length,meta.lights)
  assert.equal(meta.width,WIDTH)
  assert.equal(opaque.reduce((n,p)=>n+p.count/3,0),meta.triangles)
  assert.equal(forest.leaves,meta.leaves)
  assert.equal(forest.groups.reduce((n,m)=>n+m.index.count/3,0),meta.forestTriangles)
  const raw=gunzipSync(readFileSync('assets/lighting.gz'))
  assert.equal(meta.layers,6)
  const size=4*meta.width*meta.height
  assert.equal(raw.length,size*meta.layers)
  for(let i=0;i<meta.layers;i++)assert(raw.subarray(i*size,(i+1)*size).some(x=>x>16),'Empty lighting layer '+i)
  // Check all of the inputs, including the forest atlas and the actual
  // world positions of each irradiance sample, without overwriting a bake.
  const hash=execFileSync(process.execPath,['tools/export.mjs','--hash'],{encoding:'utf8'}).trim().split('\n').at(-1)
  assert.equal(hash,meta.hash,'Stale lighting. Rebuild the atlas with tools/bake.sh.')
})
test('Instrument labels fit in their atlas without sharing pixels',()=>{
  const end=new Uint16Array(32)
  for(const {text,x,y,width} of base.signs.values()){
    const row=(y-2048)/64
    assert(row>=0&&row<32&&Number.isInteger(row),text)
    assert.equal(end[row],x,text)
    assert(x+width<=4096,text)
    end[row]=x+width
  }
  assert.deepEqual(end,base.signRows)
})
test('Interior triangles, forest attributes and texture addresses are valid',()=>{
  assert.equal(base.parts.filter(p=>p.flags.glass&&!p.flags.vessel).length,14)
  assert(base.parts.some(p=>p.flags.vessel&&p.count>5000))
  assert(base.bubbles.some(c=>c.count>100))
  for(const p of base.parts){
    assert.equal(p.vertices.length,p.n*STRIDE,p.name)
    assert.equal(p.count%3,0)
    assert(p.indices.every(i=>i<p.n),p.name)
    assert(p.vertices.every(Number.isFinite),p.name)
    if(p.flags.glass)continue
    for(let i=0;i<p.n*STRIDE;i+=STRIDE){
      const x=Math.abs(p.vertices[i+16]),y=p.vertices[i+17]
      if(x<.5||x>meta.width-.5||y<.5||y>meta.height-.5)assert.fail('Atlas address, '+p.name)
    }
  }
  for(const geo of forest.groups){
    const {position,normal,growth,uv}=geo.attributes
    for(const attr of [position,normal,growth,uv]){
      assert.equal(attr.count,position.count)
      assert(attr.array.every(Number.isFinite))
    }
    assert(geo.index.array.every(i=>i<position.count))
  }
})

test('All starting points and hatch approaches are navigable',()=>{
  for(const pose of [START,HALL_VIEW,...VIEWS]){
    const p={...pose}
    slide(p,0,0,base.obstacles)
    assert.equal(p.x,pose.x)
    assert.equal(p.z,pose.z)
    assert(ROOMS[roomAt(p.x,p.z)])
  }
  for(const hatch of [LAB,0]){
    assert.equal(deckHeight(0,hatch),.222)
    assert.equal(deckHeight(0,hatch+.58),0)
    assert(Math.abs(deckHeight(0,hatch+.331)-deckHeight(0,hatch-.331))<1e-10)
    const p={x:1.04,z:hatch+.735}
    slide(p,0,-1.47,base.obstacles)
    assert(p.z>hatch+.5)
  }
  const walk=new Walk(base.obstacles),rooms=[]
  walk.onRoom=i=>rooms.push(i)
  walk.reset(HALL_VIEW)
  walk.keys.add('KeyW');walk.keys.add('ShiftLeft')
  for(let i=0;i<96;i++)walk.update(1/24)
  assert.deepEqual(rooms,[1,0])
  assert(walk.pose.z> -8.67&&walk.pose.z< -8)
  walk.keys.delete('KeyW');walk.keys.add('KeyS')
  for(let i=0;i<50;i++)walk.update(.075)
  assert.deepEqual(rooms,[1,0,1,2])
  assert(walk.pose.z<REAR)
  walk.clear()
  assert(!walk.keys.size)
})
test('Cabin stairs connect both decks and guard the stairwell',()=>{
  const walk=new Walk(base.obstacles),decks=[]
  walk.onDeck=upper=>decks.push(upper)
  const move=(key,n)=>{
    walk.clear()
    walk.keys.add(key)
    for(let i=0;i<n;i++)walk.update(1/60)
  }
  walk.reset({...VIEWS[2],x:STAIRS.x,yaw:Math.PI})
  move('KeyW',162)
  assert.equal(walk.upper,true)
  assert(walk.pose.z>STAIRS.z1+.5)
  assert(Math.abs(walk.pose.y-UPPER.y-START.y)<.025)
  move('KeyD',40) // Aim down the aisle beside the hydroponics bench
  assert(walk.pose.x<stairLeft-.25,'Can leave the landing towards the side aisle')
  move('KeyS',54)
  assert(walk.pose.z<STAIRS.z1-.35)
  move('KeyA',70)
  assert(walk.pose.x<stairLeft-.21,'Upper rail blocks side entry into the stairwell')
  move('KeyW',64)
  move('KeyA',32)
  assert(walk.pose.x>stairLeft&&walk.pose.x<stairRight)
  move('KeyS',155)
  assert.equal(walk.upper,false)
  assert(walk.pose.z<STAIRS.z0-.2)
  assert(Math.abs(walk.pose.y-START.y)<.025)
  assert.deepEqual(decks,[true,false])

  walk.reset({...VIEWS[2],x:STAIRS.x,z:4.59,yaw:0})
  move('KeyW',60)
  assert(walk.pose.z>STAIRS.z1+.19,'Solid back blocks ground-floor access')
  assert.equal(walk.upper,false)
  assert.equal(walk.stair,false)
})
test('Every registered doorway joins exactly the intended pair of rooms',()=>{
  assert(ROOMS.length>=4)
  assert.equal(ROOMS[3],BIO)
  assert(PORTS.some(({a,b})=>a===ROOMS[1]&&b===BIO))
  assert.equal(new Set(ROOMS.map(r=>r.key)).size,ROOMS.length)
  const connected=new Set([ROOMS[0]])
  for(const {a,b,x,z,yaw} of PORTS){
    const s=Math.sin(yaw),c=Math.cos(yaw)
    assert.equal(deckHeight(x,z),.222)
    for(const dir of [1,-1]){
      const p={x:x+dir*s*.784,z:z+dir*c*.784}
      assert.equal(roomAt(p.x,p.z),(dir===1?a:b).index)
      slide(p,-1.568*s*dir,-1.568*c*dir,base.obstacles)
      assert.equal(roomAt(p.x,p.z),(dir===1?b:a).index)
      assert(Math.abs(p.x-x+dir*s*.784)+Math.abs(p.z-z+dir*c*.784)<1e-5)
    }
  }
  for(let i=0;i<ROOMS.length;i++)for(const {a,b} of PORTS){
    if(connected.has(a)||connected.has(b)){connected.add(a);connected.add(b)}
  }
  assert.equal(connected.size,ROOMS.length)
  for(const r of ROOMS)assert.equal(roomAt(r.view.x,r.view.z),r.index)
})
test('Storage aisle connects to the lab and each rack can be inspected but not entered',()=>{
  const p=localPoint(BIO,0,-BIO.length/2+.83)
  for(const [row,pair] of bays.entries()){
    const z=(1-row)*spacing
    const center=localPoint(STORE,0,z)
    slide(p,center.x-p.x,center.z-p.z,base.obstacles)
    assert.equal(roomAt(p.x,p.z),STORE.index)
    assert(Math.hypot(p.x-center.x,p.z-center.z)<1e-5)
    for(const [i,side] of [-1,1].entries()){
      assert.equal(stockAt({...p,yaw:STORE.yaw-side*Math.PI/2}),pair[i])
      const target=localPoint(STORE,side*1.8,z),q={...p}
      slide(q,target.x-p.x,target.z-p.z,base.obstacles)
      assert(Math.hypot(q.x-p.x,q.z-p.z)<1.1)
    }
  }
})
test('The specimen tank can be circled and cannot be crossed',()=>{
  const p={x:TANK.x-1.026,z:TANK.z}
  for(let i=1;i<=180;i++){
    const a=2*Math.PI*i/180
    const x=TANK.x-1.026*Math.cos(a),z=TANK.z+1.026*Math.sin(a)
    slide(p,x-p.x,z-p.z,base.obstacles)
    assert(Math.hypot(p.x-x,p.z-z)<.065,'Blocked at '+JSON.stringify(p))
    assert.equal(roomAt(p.x,p.z),BIO.index)
  }
  slide(p,2,0,base.obstacles)
  assert(p.x<TANK.x-.8)
})
test('Fast diagonal movement cannot tunnel through hull or furnishings',()=>{
  for(const start of [START,...VIEWS]){
  const p={...start}
  for(let i=0;i<410;i++){
    slide(p,2.38*Math.cos(1.71*i),2.88*Math.sin(1.249*i),base.obstacles)
    assert(roomAt(p.x,p.z)>=0,'Outside the habitat '+JSON.stringify(p))
    for(const [a,b,c,d,pad=0] of base.obstacles){
      const dx=Math.max(0,a-p.x,p.x-c),dz=Math.max(0,b-p.z,p.z-d)
      if(Math.hypot(dx,dz)<.217+pad)assert.fail('Collision at '+JSON.stringify(p))
    }
  }
  }
})

test('Specimens drift within the liquid and the still image uses the same pose',()=>{
  const batch=opaque.find(b=>b.flags.colony)
  const poses=[0,1.3,3.8,5.6,7.9,11.31,23.1,52].map(t=>updateColony(new Float32Array(POSE_SIZE*4),base.anchors,t))
  const geo=batch.geometry()
  geo.userData.colony=true
  for(const palette of poses){
    const raw=posedVertices(batch.vertices,palette)
    assert(raw.every(Number.isFinite))
    assert(Math.abs(raw[0]-batch.vertices[0])>1e-6)
    const [still]=collectParts([{geometry:geo}],null,palette)
    assert.deepEqual(still.vertices,raw)
    for(let i=0;i<raw.length;i+=STRIDE){
      const radius=Math.hypot(raw[i]-TANK.x,raw[i+2]-TANK.z)
      if(raw[i+1]<.53||raw[i+1]>2.174||radius>.475)
        assert.fail('Out of liquid '+Array.from(raw.slice(i,i+3)).join(',')+' r='+radius)
    }
  }
})
test('Photo BVH addresses every opaque face exactly once, including all fronds',()=>{
  const meshes=opaque.map(p=>({geometry:p.geometry()}))
  const trees={frozen:{time:2.41,span:.041},root:{children:forest.groups.map(geometry=>({geometry}))}}
  const {data,nodes,triangles,vertices,depth,height}=buildHierarchy(collectParts(meshes,trees))
  assert.equal(triangles,meta.triangles+meta.forestTriangles)
  assert(depth<32&&height<4096)
  assert(data.every(Number.isFinite))
  const visited=new Set(),pending=[0],seen=new Uint8Array(triangles)
  const vertexOffset=nodes*2+triangles,materialOffset=vertexOffset+vertices*2
  let plants=0
  while(pending.length){
    const j=pending.pop()
    if(j<0||j>=nodes*2||j%2!==0||visited.has(j))assert.fail('Malformed BVH child')
    visited.add(j)
    const i=4*j
    if(data[i+3]>=0){
      pending.push(Math.trunc(data[i+3]),data[i+7])
      continue
    }
    const start=-data[i+3],end=start+data[i+7]
    if(start<nodes*2||end>vertexOffset||start>=end)assert.fail('Malformed triangle range')
    for(let k=start;k<end;k++){
      seen[k-nodes*2]++
      const material=data[4*k+3]
      if(material<0){
        if(material> -29||material< -38)assert.fail('Invalid botanical type')
        plants++
      }else if(material<materialOffset||material*4+7>=data.length)assert.fail('Missing surface')
      for(let v=0;v<3;v++){
        const a=data[4*k+v]
        if(a<vertexOffset||a>=vertexOffset+vertices)assert.fail('Malformed vertex index')
        for(let l=0;l<3;l++){
          if(data[4*a+l]<data[i+l]||data[4*a+l]>data[i+l+4])assert.fail('Vertex outside leaf node')
        }
      }
    }
  }
  assert.equal(visited.size,nodes)
  assert.equal(plants,meta.forestTriangles)
  assert(seen.every(x=>x===1))
})

test('Ground deck has a continuous route around both sides of the locked service hatch',()=>{
  for(const sign of [-1,1]){
    const walk=new Walk(base.obstacles)
    walk.reset({...VIEWS[2],x:.77*sign,z:1.28,yaw:Math.PI})
    const move=(key,n)=>{
      walk.clear()
      walk.keys.add(key)
      for(let j=0;j<n;j++)walk.update(1/60)
      assert(!walk.upper&&!walk.stair)
    }
    move('KeyW',127)
    assert(walk.pose.z>4.38)
    move(sign===1?'KeyD':'KeyA',58)
    assert(sign*walk.pose.x<-.55)
    move('KeyS',125)
    assert(walk.pose.z<1.6)
  }
})

test('The stair centreline is clear above every tread',()=>{
  const {x,z0,z1,steps}=STAIRS
  for(const part of base.parts){
    const v=part.vertices
    for(let i=0;i<v.length;i+=STRIDE){
      const z=v[i+2]
      if(z<=z0||z>=z1||Math.abs(v[i]-x)>.229)continue
      const floor=UPPER.y*Math.ceil(steps*(z-z0)/(z1-z0))/steps
      if(v[i+1]>floor+.15&&v[i+1]<floor+1.72)assert.fail(part.name)
    }
  }
})
