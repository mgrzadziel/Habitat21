// All dimensions in metres. In each capsule +Y is up, -Z points toward
// the far bulkhead. Rotations of the floor plan are multiples of 90°.
export const LAB=-6.5, FRONT=-10.9, REAR=5.45, SIDE=2.03, CEIL=2.92, CENTER=1.316
export const SUN=[-1,.55,-.71], SUN_B=[-.46,.80,-1], SUN_C=[-1,.218,-.43]
export const START={x:.163,y:1.425,z:-7.352,yaw:.567,pitch:-.036}
export const HALL_VIEW={x:.015,y:START.y,z:1.84,yaw:.006,pitch:-.044}
export const ROOMS=[],PORTS=[]
const pose=(x,z,yaw,pitch)=>({x,y:START.y,z,yaw,pitch})
function room(key,name,x,z,length,yaw,view) {
  const sideways=Math.abs(Math.sin(yaw))>.5
  const dx=sideways?length/2:SIDE,dz=sideways?SIDE:length/2
  const index=ROOMS.length
  const def={key,index,id:String(index+1).padStart(2,'0'),name,
    x,z,yaw,length,view,sideways,x0:x-dx,x1:x+dx,z0:z-dz,z1:z+dz}
  ROOMS.push(def)
  return def
}
function portal(a,b,x,z,yaw){
  PORTS.push({a,b,x,z,yaw,sideways:Math.abs(Math.sin(yaw))>.5})
}
// Branch a capsule off an existing wall. Place the new module using
// the door as the origin so the two thresholds cannot drift apart.
export function localPoint(r,x,z) {
  const c=Math.round(Math.cos(r.yaw)),s=Math.round(Math.sin(r.yaw))
  return {x:r.x+x*c+z*s,z:r.z+z*c-x*s}
}
function connect(parent,edge,offset,key,name,length,view){
  const side=edge==='right'?1:edge==='left'?-1:0
  const {x,z}=localPoint(parent,side*SIDE,side?offset:-parent.length/2)
  const yaw=parent.yaw-side*Math.PI/2
  const center=localPoint({x,z,yaw},0,-length*.5)
  const r=room(key,name,center.x,center.z,length,yaw,null)
  const target=localPoint(r,view.x,view.z)
  r.view={...view,...target,yaw:yaw+view.yaw}
  portal(parent,r,x,z,yaw)
  return r
}

const bridge=room('bridge','Obserwatorium',0,(FRONT+LAB)/2,LAB-FRONT,0,pose(-.554,-9.243,-.173,-.029))
const field=room('field','Pracownia',0,LAB/2,-LAB,0,pose(.429,-.708,.705,-.070))
const cabin=room('cabin','Kabina',0,REAR/2,REAR,0,pose(.134,.808,3.119,-.083))
portal(cabin,field,0,0,0)
portal(field,bridge,0,LAB,0)
export const BIO=connect(field,'right',LAB/2+SIDE,'biolab','Laboratorium',6.96,pose(-.23,1.975,-.064,-.09))
export const STORE=connect(BIO,'front',0,'storage','Magazyn',5.8,pose(.22,2.13,.23,-.09))

export const VIEWS=ROOMS.map(r=>r.view)
export const TANK=localPoint(BIO,0,-1.59)
export const BOUNDS=Object.fromEntries(['x0','x1','z0','z1'].map(k=>[k,
  (k[1]==='0'?Math.min:Math.max)(...ROOMS.map(r=>r[k]))]))
// The brass station display and the navigation panel share a floor plan.
export function diagram(width,height,left=0,top=0){
  const sx=BOUNDS.x1-BOUNDS.x0,sz=BOUNDS.z1-BOUNDS.z0
  const scale=Math.min(width/sz,height/sx)
  const px=left+(width-sz*scale)/2,py=top+(height-sx*scale)/2
  const project=(x,z)=>[px+(z-BOUNDS.z0)*scale,py+(x-BOUNDS.x0)*scale]
  return {scale,project,rooms:ROOMS.map(room=>{
    const [x,y]=project(room.x0,room.z0)
    return {room,x,y,w:(room.z1-room.z0)*scale,h:(room.x1-room.x0)*scale}
  }),ports:PORTS.map(({x,z,sideways})=>({at:project(x,z),sideways}))}
}
export const inRoom=(r,x,z)=>x>=r.x0-1e-6&&x<=r.x1+1e-6&&z>=r.z0-1e-6&&z<=r.z1+1e-6
export function roomAt(x,z) {
  const r=ROOMS.find(r=>inRoom(r,x,z))
  return r?r.index:-1
}
// A wall may have a full-width axial port or one or more lateral ports.
// Return intervals (in world coordinates) that still require a solid wall.
export function wallSpans(r,edge,opening=SIDE){
  const alongZ=edge[0]==='x',at=r[edge]
  const lo=alongZ?r.z0:r.x0,hi=alongZ?r.z1:r.x1
  const cuts=PORTS.filter(p=>(p.a===r||p.b===r)&&p.sideways===alongZ&&
      Math.abs((alongZ?p.x:p.z)-at)<.0001)
      .map(p=>alongZ?p.z:p.x).sort((a,b)=>a-b)
  const spans=[]
  let cursor=lo
  for(const cut of cuts){
    if(cut-opening>cursor+.0001)spans.push([cursor,cut-opening])
    cursor=cut+opening
  }
  if(cursor<hi-.0001)spans.push([cursor,hi])
  return spans
}
