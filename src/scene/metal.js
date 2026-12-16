import {PI,H,TAU,V} from './forge.js'
import {CatmullRomCurve3} from 'three'
import * as M from './materials.js'
export const both=[-1,1]
export function circle(g,m,x,y,z,inner,outer,depth,b=.003,n=80){
  const h=depth*.5
  b=Math.min(b,h*.84,(outer-inner)*.42)
  g.revolve(m,x,y,z,[[inner,-h+b],[inner+b,-h],[outer-b,-h],[outer,-h+b],[outer,h-b],[outer-b,h],[inner+b,h],[inner,h-b],[inner,-h+b]],n,'z')
}
export function around(g,r,n,fn,offset=0){
  for(let i=0;i<n;i++){
    const a=TAU*(i+offset)/n
    g.at(Math.cos(a)*r,Math.sin(a)*r,0,[0,0,a],()=>fn(i,a))
  }
}
export function screw(g,x,y,z,r=.008,m=M.steel,slot=true) {
  g.cyl(m,x,y,z,r,r*.49,'z',r>.013?6:8)
  if(slot)g.at(x,y,z,[0,0,g.random(0,PI)],()=>g.box(M.charcoal,0,0,r*.26,1.5*r,.21*r,.00035))
}
export function fasten(g,w,h,z,r=.007,dx=.018,dy=dx,m=M.steel){
  for(const i of both)for(const j of both)screw(g,(w/2-dx)*i,(h/2-dy)*j,z,r,m)
}
export function handle(g,x,y,z,length,depth=.05,r=.012,m=M.nickel,vertical=false) {
  g.at(x,y,z,[0,0,vertical?H:0],()=>{
    for(const i of both)g.cyl(M.gunmetal,i*length*.5,0,.006,r*1.68,.012,'z',10)
    const a=length*.5,b=Math.min(depth*.6,a*.5)
    g.tube(m,[[-a,0,0],[-a,0,depth-b],[-a+b*.29,0,depth-b*.29],[-a+b,0,depth],[a-b,0,depth],[a-b*.29,0,depth-b*.29],[a,0,depth-b],[a,0,0]],r,18,8)
  })
}
// Square and circular pressure seals share a swept cross-section. Straight
// lengths are tessellated too, for the gradients of indirect window light.
function contour(w,h,r,spacing=.105,arc=10) {
  const x=w*.5-r,y=h*.5-r,pts=[]
  for(let corner=0;corner<4;corner++){
    const a=corner*H,sx=(corner===0||corner===3)?1:-1,sy=corner<2?1:-1
    for(let i=0;i<=arc;i++){
      const th=a+i*H/arc,nx=Math.cos(th),ny=Math.sin(th)
      pts.push([x*sx+r*nx,y*sy+r*ny,nx,ny,sx,sy])
    }
    const last=pts.at(-1),seg=corner%2===0?x:y,n=Math.ceil(seg*2/spacing)
    for(let i=1;i<n;i++){
      const s=1-i*2/n
      pts.push(corner%2===0?[s*x*sx,last[1],0,sy,s*sx,sy]:[last[0],s*y*sy,sx,0,sx,s*sy])
    }
  }
  return pts
}
export function gasket(g,m,w,h,r,z,lip,d,b=.003,spacing=.105,arc=10) {
  const pts=contour(w,h,r,spacing,arc)
  b=Math.min(b,d*.45,lip*.45)
  const a=z-d/2,t=z+d/2
  const path=[[0,a+b],[b,a],[lip-b,a],[lip,a+b],[lip,t-b],[lip-b,t],[b,t],[0,t-b],[0,a+b]]
  g.grid(m,pts.length,path.length-1,(_,__,i,j)=>{
    const [x,y,nx,ny]=pts[i%pts.length]
    const [radius,dz]=path[j],next=path[(j+1)%8],prev=path[(j+7)%8]
    const tangent=V(next[1]-dz,radius-next[0],0).normalize().add(V(dz-prev[1],prev[0]-radius,0).normalize())
    return [V(x+nx*radius,y+ny*radius,dz),V(nx*tangent.x,ny*tangent.x,tangent.y).normalize()]
  })
}
// Fill the bulkhead between an opening and rectangular hull bounds.
export function surround(g,m,w,h,r,z,left,right,bottom,top) {
  const pts=contour(w,h,r,.10,r>.4?34:11)
  const count=Math.ceil(Math.max(left+right-w,top+bottom-h)*.56/.064)
  g.grid(m,pts.length,Math.max(3,count),(_,t,i)=>{
    const [x,y,nx,ny,sx,sy]=pts[i%pts.length]
    const u=sx*Math.min(1,Math.abs(sx)),v=sy*Math.min(1,Math.abs(sy))
    // Map rounded corners along the outer edges instead of collapsing to one vertex.
    const fx=Math.abs(ny)>.7071?u*(w*.5-r)+nx*r*1.414214:(sx>0?right:-left)
    const fy=Math.abs(nx)>.7071?v*(h*.5-r)+ny*r*1.414214:(sy>0?top:-bottom)
    const X=Math.abs(ny)>.7071?Math.max(-left,Math.min(right,(sx*(w*.5-r)+nx*r*1.414214)/(w*.5)*(sx>0?right:left))):fx
    const Y=Math.abs(nx)>.7071?Math.max(-bottom,Math.min(top,(sy*(h*.5-r)+ny*r*1.414214)/(h*.5)*(sy>0?top:bottom))):fy
    return [V(x+(X-x)*t,y+(Y-y)*t,z),V(0,0,1)]
  },null,true)
}
export function wireLoom(g,points,count=4,r=.009,colors=[M.black,M.ash,M.bone,M.rust],spread='x') {
  const phase=g.random(0,TAU)
  for(let j=0;j<count;j++){
    const offset=(j-count*.5+.5)*2*r
    const path=points.map(([x,y,z],i)=>{
      const s=Math.sin(i*1.45+phase+j*.08)
      return [x+(spread==='x'?offset:s*r*.45),y+offset*.08+s*r,z+(spread==='z'?offset:s*r*.9)]
    })
    g.tube(colors[j%colors.length],path,r,points.length*3,6)
  }
}
export function louvres(g,m,x,y,z,w,h,n=12){
  g.box(M.black,x,y,z,w,h,.012,.003)
  const step=h/n
  for(let i=0;i<n;i++)g.at(x,y+(i-(n-1)*.5)*step,z+.009,[.62,0,0],()=>g.box(m,0,0,0,w-.004,step*.38,step*.84))
}
export function ribbedHose(g,points,r,n,m=M.bone) {
  const curve=new CatmullRomCurve3(points.map(p=>V(...p)))
  const steps=n*4,frames=curve.computeFrenetFrames(steps,false)
  const path=curve.getSpacedPoints(steps)
  // The rib normal follows the derivative of the radial profile. Sampling
  // by distance keeps the pitch of the bellows constant around a bend.
  const amplitude=Math.min(.0047,r*.074),slope=amplitude*TAU*n/curve.getLength()
  g.grid(m,15,steps,(s,t,i,j)=>{
    const a=s*TAU,b=t*n*TAU
    const radial=frames.normals[j].clone().multiplyScalar(Math.cos(a))
      .addScaledVector(frames.binormals[j],Math.sin(a))
    const p=path[j].clone().addScaledVector(radial,r+Math.cos(b)*amplitude)
    return [p,radial.addScaledVector(frames.tangents[j],slope*Math.sin(b)).normalize()]
  })
  for(const end of [0,1]){
    const dir=frames.tangents[end*steps].clone().multiplyScalar(end?-1:1)
    const pt=t=>path[end*steps].clone().addScaledVector(dir,t).toArray()
    g.rod(M.gunmetal,pt(-.026),pt(.065),r+.013,18)
    g.rod(M.nickel,pt(.061),pt(.093),r+.017,18)
    g.rod(M.rust,pt(.014),pt(.035),r+.015,18)
  }
}
