import {PI,TAU,V} from './forge.js'
import {both} from './metal.js'
import {bindColony} from './drift.js'
import * as M from './materials.js'
const {sin,cos}=Math
const petal=M.silk(0x87f5ed,.56),throat=M.silk(0xf7a94e,.84)
const pearl=M.silk(0xd0ffff,3.8),star=M.silk(0xffcd6f,2.1)
const stem=M.silk(0x206b6e,.085),tears=M.silk(0x56fcd6,1.63)

// Scalloped bell of an invented lagoon invertebrate. The radial canals,
// inside of the dome, feeding arms and threadlike tentacles are separate
// surfaces so the silhouette survives a full orbit around the cylinder.
function bell(u,t,r,phase){
  const a=TAU*u,b=-.322+t*1.8927963
  const waves=cos(16*a+phase)*.55+.45*cos(8*a-phase)
  const lobe=1+.040*waves*(1-t)**2
  const x=r*cos(b)*lobe,y=r*(.739*sin(b)+.083*waves*(1-t)**5+.203)
  return [V(sin(a)*x,y,cos(a)*x),V(sin(a)*cos(b),1.31*sin(b),cos(a)*cos(b)).normalize()]
}
function ribbon(g,fn,width,n,material,phase){
  const path=[]
  for(let i=0;i<=n;i++)path.push(V(...fn(i/n)))
  for(const k of both)g.grid(material,2,n,(u,t,i,j)=>{
    const a=phase+t*12.7+.34*sin(t*21)
    const w=width*(.32+.73*sin(t*PI)**.53)*(1-t**4)*(.84+.19*sin(82*t))
    const across=V(cos(a),0,sin(a))
    const tangent=path[Math.min(j+1,n)].clone().sub(path[Math.max(j-1,0)]).normalize()
    const normal=across.clone().cross(tangent).normalize()
    const p=path[j].clone().addScaledVector(across,(u-.5)*2*w)
    p.addScaledVector(normal,(i===1?-.22:.22*sin(t*45))*w)
    return [p,normal.multiplyScalar(k)]
  },null,k<0)
}
function medusa(g,r,phase,main=false){
  const body=M.mat(main?0x46dfd3:0x5cbbef,.175,.038,M.SPECIMEN,main?.68:.84)
  const n=main?112:64
  g.grid(body,n,main?26:14,(u,t)=>bell(u,t,r,phase))
  // Underside, folded inner lobes and thin contrasting rim.
  g.grid(M.silk(0x23676d,.18),n,9,(u,t)=>{
    const [p,N]=bell(u,t,r*.976,phase)
    p.y-=r*(.012+.272*sin(t*PI/2))
    return [p,N.negate()]
  },null,true)
  const lip=[]
  for(let j=0;j<n;j++)lip.push(bell(j/n,0,r,phase)[0].toArray())
  g.tube(tears,lip,r*.014,n,5,true)
  for(let j=0;j<16;j++){
    const a=j*TAU/16
    if(main||j%2===0) {
      const curve=[]
      for(let k=0;k<=14;k++){
        const t=k/14*.954
        const u=(j+.083*sin(t*6.28))/16
        curve.push(bell(u,t,r*1.004,phase)[0].toArray())
      }
      g.tube(j%2?petal:pearl,curve,r*(j%2?.0035:.0066),main?21:15,5)
    }
    const p=bell((j+.5)/16,.006,r,phase)[0]
    g.ball(j%3?pearl:star,p.x,p.y,p.z,r*.018,r*.026,r*.018,7,5)
    if(j%2===0){
      const offset=V(sin(a),0,cos(a)).multiplyScalar(.371*r)
      g.at(offset.x,r*.199,offset.z,[0,a,.265],()=>{
        g.ball(throat,0,0,0,.117*r,.259*r,.13*r,10,7)
        g.ball(star,0,.141*r,0,.073*r,.15*r,.076*r,8,6)
      })
    }
  }
  g.ball(stem,0,.101*r,0,.348*r,.292*r,.348*r,20,10)
  // Very thin outer threads and broader ruffled oral arms.
  const count=main?23:12
  for(let i=0;i<count;i++){
    const a=i*TAU/count,p=bell(i/count,0,r*.986,phase)[0]
    const len=r*g.random(1.014,main?3.58:2.48),s=g.random(0,TAU)
    const w=r*g.random(.0028,.0066),drift=g.random(-.256,.07)
    const curve=[]
    for(let j=0;j<=22;j++){
      const t=j/22
      const x=p.x*(1-.5*t)+t*r*(drift+.202*sin(s+t*9.5)+.19*sin(t*4.6))
      const z=p.z*(1-.5*t)+r*t*(.181*cos(t*10+s)+.134*sin(t*5.96+a))
      curve.push([x,p.y-len*t,z])
    }
    g.tube([tears,petal,stem,petal,star][i%5],curve,w,main?31:21,5)
    if(i%3===0)g.ball(pearl,...curve.at(-1),w*2.7,w*5.1,w*2.7,6,4)
  }
  for(let i=0;i<(main?7:4);i++){
    const a=i*2.4+phase,len=r*g.random(1.76,main?3.22:2.46)
    const path=t=>{
      const along=a+3.4*t+sin(t*12+a)*.31,rad=r*(.14+.189*sin(t*PI))
      return [rad*sin(along)+r*t*.43*sin(t*6+phase),r*.27-t*len,rad*cos(along)+r*t*.21*sin(t*5+t*i)]
    }
    ribbon(g,path,r*g.random(.047,.112),main?51:31,i%3===0?throat:petal,a)
    const core=Array.from({length:18},(_,j)=>path(j/17))
    g.tube(i%3===0?star:tears,core,r*.012,24,5)
  }
}
export function colony(g){
  bindColony(g,medusa)
}
