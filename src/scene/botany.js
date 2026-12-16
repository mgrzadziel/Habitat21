import {PI,TAU,H,V} from './forge.js'
import * as M from './materials.js'
const green=[0x30482a,0x597527,0x769439,0x58742a,0x4b6233,0x6a7526,0x446433,0x789040,0x273b25].map(c=>M.mat(c,.5,.005,M.LEAF))
const stem=M.mat(0x546532,.65)
const pollen=M.mat(0x452817,.74,.05)
const ochre=M.mat(0xe4a822,.63,0,M.LEAF)
const amber=M.mat(0xef7322,.63,0,M.LEAF)
const flower=M.mat(0xc03314,.61,0,M.LEAF)
const porcelain=M.mat(0xf1dfbc,.56,0,M.LEAF)
function blade(g,mat,start,along,right,bend,w,sub=5,heart=false) {
  const N=right.clone().cross(along).normalize()
  const phase=g.random(0,6)
  function leaf(u,v) {
    const s=2*u-1
    const width=Math.pow(.0001+Math.max(0,Math.sin(PI*v)),heart?.45:.76)*w*(heart?1.65-1.19*v:1.04-.08*v)
    const crease=width*(s*s*.219-.107*Math.abs(s)+.087*Math.sin(10*v+phase)*s+.023*s*s*Math.sin(23*v+phase))
    const notch=heart?.21*Math.max(0,(.43-v))*s*s:0
    return start.clone().addScaledVector(right,s*width).addScaledVector(along,v-notch)
      .addScaledVector(bend,v*v).addScaledVector(N,crease)
  }
  for(const k of [1,-1])g.grid(k<0?M.tint(mat,.85):mat,sub>4?6:4,sub>4?10:4,(u,v)=>{
    const a=leaf(u,v)
    const dx=right.clone()
    const n=dx.cross(along.clone().addScaledVector(bend,2*v)).normalize()
    n.addScaledVector(right,-.43*(2*u-1)-.087*Math.sin(10*v+phase)).normalize().multiplyScalar(k)
    return [a.addScaledVector(n,.00013),n]
  },null,k<0)
}
function leaf(g,start,a,size,tilt,heart=true) {
  const along=V(Math.cos(a),tilt,Math.sin(a)).multiplyScalar(size)
  const right=V(-Math.sin(a),g.random(-.356,.356),Math.cos(a)).normalize()
  blade(g,g.pick(green),start,along,right,V(0,-size*g.random(.45,1.14),0),g.random(.165,.393)*size,5,heart)
}
function blossom(g,tip,scale,color){
  const front=V(g.random(-.77,.67),g.random(.096,.73),-1).normalize()
  const ax=V(0,1,0).cross(front).normalize(),ay=front.clone().cross(ax).normalize()
  const n=color===ochre?17:10
  for(let i=0;i<n;i++) {
    const a=i*TAU/n+g.random(-.056,.063)
    const out=ax.clone().multiplyScalar(Math.cos(a)).addScaledVector(ay,Math.sin(a))
    const across=out.clone().cross(front)
    blade(g,i%4?color:M.tint(color,.9),tip.clone().addScaledVector(out,.16*scale),
      out.multiplyScalar(scale*g.random(.61,.976)).addScaledVector(front,.305*scale),across,
      front.clone().multiplyScalar(-scale*g.random(.29,.55)),scale*(n>10?.153:.249),3)
  }
  g.ball(color===porcelain?M.mustard:pollen,...tip.toArray(),scale*.34,scale*.34,scale*.311,11,7)
}
export function cluster(g,x,y,z,height,flowering=false,thick=4){
  const tint=g.pick([ochre,ochre,amber,flower,porcelain])
  for(let i=0;i<thick;i++) {
    const a=g.random(0,TAU),r=height*g.random(.04,.391),h=height*(i===0?1:g.random(.313,.862))
    const grow=t=>V(x+r*Math.cos(a)*t+.023*Math.sin(5.3*t+i),y+t*h,z+r*Math.sin(a)*t+.017*Math.sin(5.37*t))
    g.tube(i%2===0?stem:green[1],[0,.25,.5,.75,1].map(t=>grow(t).toArray()),Math.max(.0022,height*.0061),8,5)
    const count=Math.floor(3+height*4)
    for(let j=0;j<count;j++){
      const tilt=(flowering&&i===0?.34:.51)+g.random(-.137,.573)
      const t=.129+.794*(j+g.random())/count
      const length=g.random(.79,1.2)*Math.min(.213,height*(.423-.113*t))
      leaf(g,grow(t),a+2.38*j,length,tilt,j%3!==0)
    }
    if(flowering&&i<2)blossom(g,grow(1),Math.min(.091,.142*h),tint)
    else leaf(g,grow(1),a+.317,Math.min(.179,.23*height),1.103)
  }
}
export function ivy(g,x,y,z,h,thick=3){
  for(let i=0;i<thick;i++){
    const length=g.random(.69,1.16)*h,offset=g.random(-.13,.14)
    const vine=t=>V(x+offset+.107*Math.sin(7*t+i),y-t*length,z+.09*Math.sin(t*5+i)-.051*Math.sin(t*13))
    g.tube(stem,Array.from({length:15},(_,j)=>vine(j/14).toArray()),.0036,18,5)
    const count=Math.floor(length*22)
    for(let j=0;j<count;j++)leaf(g,vine((j+g.random(.23,.82))/count),i+j*2.159,g.random(.087,.174),g.random(.09,.467))
  }
}
export function pot(g,x,y,z,r,m=M.rust){
  const h=r*1.632
  g.cyl(m,x,y+h*.5,z,r*.749,h,'y',22,r)
  g.cyl(M.darkBronze,x,y+h-.009,z,r*.938,.024,'y',22)
  g.torus(M.tint(m,1.17),x,y+h-.023,z,r,.013,'y',23,6)
  g.cyl(M.tint(m,.83),x,y+.012,z,r*.952,.023,'y',22)
  cluster(g,x,y+h,z,r*3.4,false,6)
}
