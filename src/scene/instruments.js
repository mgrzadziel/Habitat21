import {PI,TAU,H,V} from './forge.js'
import {circle,around,gasket,both,handle,fasten,screw,louvres} from './metal.js'
import {monitor,gauge,picture} from './graphics.js'
import * as M from './materials.js'
export function lampDot(g,x,y,z,color,r=.006){
  g.cyl(M.black,x,y,z,r*1.35,r*.61,'z',8)
  g.cyl(color,x,y,z+r*.56,r,r*.75,'z',8,r*.8)
}
export function knob(g,x,y,z,r=.02,m=M.charcoal,angle=g.random(-2,2)){
  g.cyl(M.gunmetal,x,y,z,r*1.19,.009,'z',14)
  g.cyl(m,x,y,z+r*.53,r,r,'z',16,r*.92)
  g.cyl(m,x,y,z+r*1.065,r*.915,.003,'z',14,r*.84)
  g.at(x,y,z+r*1.07,[0,0,angle],()=>{
    g.box(m===M.white?M.black:M.ivory,0,r*.58,.002,r*.184,r*.62,.003)
    if(r>.028){
      for(const k of both)g.box(M.gunmetal,r*.514*k,0,.002,r*.131,r*.68,.003)
    }
  })
}
export function toggle(g,x,y,z,m=M.black,state=g.random()>.5) {
  g.cyl(M.pewter,x,y,z+.004,.0105,.008,'z',6)
  g.cyl(M.black,x,y,z+.009,.006,.003,'z',10)
  const s=state?.014:-.014
  g.rod(M.nickel,[x,y,z+.01],[x,y+s,z+.036],.0032,6)
  g.rod(m,[x,y+s*.68,z+.027],[x,y+s*1.08,z+.039],.0058,7)
}
export function button(g,x,y,z,w,h,m){
  g.box(M.charcoal,x,y,z+.005,w+.006,h+.006,.011)
  g.box(m,x,y,z+.015,w,h,.014,.002)
}
export function dial(g,x,y,z,r,id) {
  g.at(x,y,z,()=>{
    g.cyl(M.black,0,0,.006,r,.021,'z',24)
    g.cyl(M.steel,0,0,.017,r*.93,.009,'z',24)
    g.cyl(M.charcoal,0,0,.023,r*.88,.009,'z',24)
    const a=r*.804
    g.grid(M.enamel,8,8,(u,v)=>{
      const s=u*2-1,t=v*2-1
      return [V(a*s*Math.sqrt(1-t*t*.5),a*t*Math.sqrt(1-s*s*.5),.0285),V(0,0,1)]
    },gauge(id))
    g.torus(M.nickel,0,0,.029,r*.81,r*.032,'z',30,5)
    for(const i of both)screw(g,i*r*.936,i*r*.324,.015,.0038,M.pewter,false)
  })
}
export function screen(g,x,y,z,w,id,trim=M.charcoal) {
  const h=w*.757,r=h*.097
  g.at(x,y,z,()=>{
    g.box(M.black,0,0,-.013,w*1.083,h*1.106,.037,.010)
    gasket(g,trim,w,h,r,.013,w*.047,.029,.006,.09,4)
    gasket(g,M.rubber,w*.99,h*.987,r,.014,w*.016,.013,.003,.11,3)
    const depth=w*.049
    g.grid(M.phosphor,14,12,(u,v)=>{
      const a=u*2-1,b=v*2-1
      const x=w*.508*a*(1-.025*b**8),y=h*.508*b*(1-.038*a**8)
      return [V(x,y,.006+depth*(1-.45*a*a-.55*b*b)),V(a*.16,b*.18,1).normalize()]
    },monitor(id))
  })
}
export function terminal(g,w,id,m=M.putty,buttons=true){
  const h=w*.748,d=w*.69
  const side=w*.176
  g.box(M.charcoal,0,0,-d*.678,w*.936,h*.923,d*.704,w*.054)
  g.box(m,0,0,-d*.208,w,h,d*.424,w*.042)
  g.box(M.gunmetal,0,0,-.007,w*.918,h*.868,.026,.008)
  g.box(m,0,0,.003,w*.903,h*.849,.019,.005)
  screen(g,-side*.434,0,.014,w*.626,id)
  const x=w*.335
  if(buttons){
    g.box(M.basalt,x,0,.017,w*.154,h*.698,.019,.005)
    knob(g,x,h*.199,.027,w*.048,M.black)
    knob(g,x,h*.016,.027,w*.041,M.charcoal)
    for(const i of both)lampDot(g,x+i*w*.027,-h*.132,.028,i>0?M.ledAmber:M.unlit,w*.011)
    g.text(M.white,x,-h*.239,.0275,w*.116,h*.054,'M-'+(id+17),'black')
  }
  for(const k of both){
    for(let i=0;i<8;i++)g.box(M.rubber,k*w*.471,h*(i-3.5)*.064,-d*.612,.008,.009,d*.344)
    g.box(M.black,w*.287*k,-h*.488,-d*.531,w*.153,.029,d*.741,.011)
  }
  fasten(g,w*.914,h*.858,.014,.005,.021,.022,M.steel)
  g.text(M.parchment,-.098*w,-h*.372,.014,w*.356,h*.052,id%2?'WIDMO  /  4.0':'ASTER    14','ink')
}
export function keyboard(g,w=.466,body=M.bone,key=M.putty){
  const h=w*.408
  g.box(body,0,.014,0,w,.028,h,.009)
  g.box(M.rubber,0,.029,0,w*.949,.005,h*.821)
  for(let j=0;j<5;j++)for(let i=0;i<15;i++){
    const dx=.062*w
    if(j===4&&i>3&&i<10)continue
    const space=j===4&&i===3
    const x=(i-7+(j%2)*.21+(space?3:0))*dx
    const m=i===14&&j===3?M.orange:(j===0||i>11||j===4?M.ash:key)
    g.box(m,x,.037,(j-2)*h*.16,(space?6.86:.88)*dx,.015,dx*.929,.0019)
    if(g.random()>.27)g.box(M.slate,x-.004,.0447,(j-2)*h*.16-.003,.004,.00075,.0022)
  }
}
function toggles(g,w,h,z,n=8){
  const gap=(w-.083)/n
  g.box(M.charcoal,0,-.006,z,w-.058,h*.61,.013,.003)
  for(let i=0;i<n;i++){
    const x=(i-(n-1)*.5)*gap,on=g.random()>.45
    toggle(g,x,-.011,z+.007,i%5===0?M.red:M.black,on)
    g.box(on?M.ledRed:M.unlit,x,h*.193,z+.01,.013,.007,.006)
    if(i%4===0)g.box(M.steel,x-gap*.5,0,z+.014,.004,h*.526,.019)
  }
  g.text(M.parchment,0,-h*.418,z+.006,w*.70,h*.103,' 1R   2R   3R   4R      AUX.     02   03   04','black')
}
function bargraph(g,w,h,z) {
  g.box(M.rubber,0,-.004,z+.008,w*.849,h*.678,.02,.004)
  for(let j=0;j<3;j++){
    const count=Math.floor(3+g.random(2,10))
    for(let i=0;i<13;i++)g.box(i<count?(j===0?M.ledAmber:M.ledRed):M.unlit,
      w*((i-6)*.032-.112),h*(j-1)*.157,z+.021,.010,h*.108,.008)
  }
  knob(g,w*.249,0,z+.018,w*.061)
  g.text(M.ivory,w*.253,-h*.242,z+.019,w*.112,.012,'LVL','black')
}
function meters(g,w,h,z,row){
  const count=w>.48?3:2
  for(let i=0;i<count;i++){
    const r=Math.min(w*.41/count,h*.341)
    const x=w*.833/count*(i-.5*(count-1))
    dial(g,x,-h*.052,z,r,(row+i)%16)
    g.box(M.slate,x,-h*.431,z+.002,r*.93,.006,.004)
  }
}
function sockets(g,w,h,z){
  g.box(M.ash,0,-.012,z+.006,w*.864,h*.698,.012,.005)
  const n=Math.max(3,Math.floor(w/.078))
  for(let j=0;j<2;j++)for(let i=0;i<n;i++){
    const x=w*.81/n*(i-(n-1)*.5),y=(j-.5)*h*.305-.012
    g.cyl(M.pewter,x,y,z+.018,.021,.013,'z',10)
    g.cyl(M.black,x,y,z+.026,.016,.009,'z',10)
    for(const k of both)g.cyl(M.brass,x+k*.005,y,z+.032,.0024,.004,'z',6)
    if(i%3===0&&j===0){
      const mat=g.pick([M.black,M.red,M.bone,M.mustard])
      g.cyl(mat,x,y,z+.055,.014,.06,'z',10)
      g.tube(mat,[[x,y,z+.072],[x,y-.017,z+.113],[x+.017,y-h*.357,z+.152],[x+.029,y-h*.79,z+.147],[x-.025,y-h*.844,z+.14],[x-.042,y-h*.451,z+.134],[x-.034,y+.027,z+.11],[x,y+h*.305,z+.044]],.0057,21,6)
    }
  }
}
function radio(g,w,h,z){
  const y=h*.018
  g.box(M.black,-.031*w,y,z+.013,w*.535,h*.48,.023,.005)
  g.text(M.ledAmber,-.033*w,y,z+.026,w*.44,h*.317,'143.625','black')
  knob(g,w*.349,0,z+.01,h*.204,M.black)
  for(const k of both)button(g,-w*.386,k*h*.114,z+.004,.024,.021,k>0?M.red:M.putty)
  g.text(M.parchment,-.028*w,-h*.362,z+.003,w*.254,.014,'UKF   /   MHz','ink')
}
export function unit(g,x,y,z,w,h,kind,name,m=M.bone,index=0) {
  g.at(x,y,z,()=>{
    g.box(M.charcoal,0,0,-.034,w,h,.067,.006)
    g.box(m,0,0,0,w-.01,h-.008,.018,.004)
    const front=.009
    fasten(g,w-.01,h-.008,front,.005,.011,.011,M.pewter)
    g.text(M.parchment,0,h*.394,front+.001,w*.49,Math.min(.019,h*.108),name,m===M.slate||m===M.charcoal?'black':'ink')
    if(kind==='dial')meters(g,w,h,front,index)
    if(kind==='toggle')toggles(g,w,h,front,Math.min(10,Math.floor(w/.049)))
    if(kind==='vent')louvres(g,M.ash,0,-h*.037,front+.003,w*.778,h*.587,Math.ceil(h/.015))
    if(kind==='patch')sockets(g,w,h,front)
    if(kind==='graph')bargraph(g,w,h,front)
    if(kind==='radio')radio(g,w,h,front)
    if(kind==='screen'){
      const size=Math.min(w*.649,h*.939)
      screen(g,-w*.081,-.025*h,front+.006,size,index%16,M.black)
      knob(g,w*.338,-h*.181,front+.009,w*.052,M.black)
      for(let j=0;j<3;j++)button(g,w*.333,j*h*.087,front+.002,.034,h*.046,j===0?M.red:j===2?M.steel:M.ledGreen)
    }
    if(kind==='row'){
      for(let i=0;i<6;i++) {
        const x=(i-2.5)*w*.121
        button(g,x,0,front,w*.085,h*.31,[M.red,M.ledRed,M.black,M.orange,M.white,M.black][i])
        g.box(M.charcoal,x,-h*.243,front+.001,.028,.004,.002)
      }
    }
    if(kind==='tune'){
      for(let j=0;j<4;j++) {
        const x=w*.196*(j-1.5)
        knob(g,x,0,front,.026,j===3?M.ivory:M.charcoal)
        lampDot(g,x,-h*.273,front,j===1?M.ledGreen:M.unlit,.0053)
        for(let i=-3;i<=3;i++)g.at(x,0,front,[0,0,i*.53],()=>g.box(M.slate,0,.036,.00052,.0023,.0075,.001))
      }
    }
    if(kind==='blank') {
      g.box(M.pewter,0,-.012,.013,w*.579,h*.48,.007,.003)
      g.box(M.basalt,0,-.012,.019,w*.51,h*.413,.008,.002)
      handle(g,0,-.014,.024,w*.298,.028,.009,M.steel)
    }
  })
}
export function rack(g,w,rows,frame=M.putty) {
  const h=rows.reduce((s,row)=>s+row[0],0)+.044
  g.box(M.charcoal,0,h*.5,-.172,w,h,.316,.026)
  for(const i of both){
    g.box(frame,i*(w*.5-.021),h*.5,-.047,.042,h,.122,.009)
    for(let j=0;j<h-.04;j+=.058)g.cyl(M.gunmetal,i*(w*.5-.021),j+.03,.016,.006,.003,'z',6)
  }
  let y=h-.022
  for(const [height,type,label,m,id] of rows){
    y-=height
    unit(g,0,y+height/2,0,w-.09,height-.003,type,label,m,id)
  }
  for(const i of both) {
    g.box(frame,0,i>0?h-.009:.009,-.058,w,.018,.139,.004)
    for(let j=.24;j<h-.19;j+=.68)handle(g,i*(w*.5-.021),j,.02,.27,.078,.0125,M.steel,true)
  }
}
