import {PI,H,TAU} from './forge.js'
import {both,fasten,screw} from './metal.js'
import {lampDot,knob} from './instruments.js'
import * as M from './materials.js'
const graduations=M.mat(0xe4f6e8,.51,.08,M.FIBER,.132)
const porcelain=M.mat(0xdddcca,.19,.09)
const stand=M.mat(0x2d3e40,.24,.521)
const plate=M.mat(0xb7bdad,.143,.86,M.METAL)

// Profiles are pairs of radius and height. Cut the profile at the chosen
// level so conical flasks and curved bulbs contain a flat liquid surface.
function solution(g,profile,level,m,sides,wall){
  const inner=[]
  for(let i=0;i<profile.length;i++){
    const [r,y]=profile[i]
    if(y>=level){
      const [a,b]=profile[i-1]
      const fill=a+(r-a)*((level-b)/(y-b))-wall
      inner.push([fill,level],[fill-wall*.154,level+.0017],
        [fill-wall*.533,level+.0016],[fill-.002,level],[.00001,level-.0002])
      break
    }
    inner.push([Math.max(.00001,r-wall),Math.min(y+wall*.7,level-.00018)])
  }
  g.revolve(m,0,0,0,inner,sides)
}
function tube(g,fluid,h,r,cap,n){
  const shell=M.clearGlass(r)
  const profile=[[.0001,0],[r*.5,r*.151],[r*.86,r*.473],[r,r],[r,h-.003],[r+.002,h-.002],[r+.0015,h],[r-.0016,h],[r-.0019,h-.004]]
  g.optical(()=>g.revolve(shell,0,0,0,profile,18))
  if(fluid)solution(g,profile,g.random(.43,.796)*h,fluid,16,.0016)
  if(cap){
    g.cyl(M.black,0,h-.001,0,r*.908,.009,'y',12)
    g.cyl(cap,0,h+.006,0,r+.001,.011,'y',16)
    g.cyl(M.bone,0,h+.013,0,r*.746,.003,'y',12)
  }
  for(let j=0;j<5;j++)g.box(graduations,.002,.048+j*.014,r+.00032,j%2?.005:.011,.001,.00043)
  g.at(0,h*.868,0,[0,.06,0],()=>g.text(M.white,0,0,r+.0004,.018,.012,String(n).padStart(2,'0'),'black'))
}

export function tubeRack(g,x,y,z,angle,index,palette,cols=6,rows=2){
  const step=.054,depth=.052,w=(cols+.97)*step,d=rows*depth+.041
  g.at(x,y,z,[0,angle,0],()=>{
    g.box(stand,0,.011,0,w,.021,d,.004)
    g.box(plate,0,.024,0,w-.014,.006,d-.009,.002)
    g.box(M.charcoal,0,.027,0,w-.028,.006,d-.025,.002)
    for(const i of both) {
      g.box(M.steel,i*(w/2-.012),.092,0,.017,.155,d-.008,.005)
      for(const j of both) {
        g.cyl(M.black,i*(w/2-.022),.005,j*(d/2-.02),.01,.01,'y',10)
        g.cyl(M.brass,i*(w/2-.012),.148,j*(d/2-.004),.007,.012,'z',8)
      }
    }
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
      const tx=(i-(cols-1)/2)*step,tz=(j-(rows-1)/2)*depth
      const id=j*cols+i
      const fluid=palette[id%palette.length]
      if(fluid!==undefined)g.at(tx,.03,tz,[g.random(-.023,.024),g.random(-.398,.398),g.random(-.027,.023)],()=>{
        const cap=(id+index)%4===1?null:[M.red,M.teal,M.ash,M.sand][(id+index)%4]
        tube(g,fluid,.19+(rows-1-j)*.033,.016,cap,index+id)
      })
    }
    for(const h of [.066,.143]){
      for(let j=0;j<=rows;j++)g.box(plate,0,h,depth*(j-rows/2),w-.023,.008,.012,.002)
      for(let j=0;j<=cols;j++)g.box(plate,step*(j-cols/2),h,0,.012,.008,depth*rows,.002)
    }
    const label='S – '+String(index).padStart(2,'0')+'    /    '+String(index+cols*rows-1).padStart(2,'0')
    g.text(M.white,-.013,.011,d*.5+.0008,.104,.016,label,'sage')
    for(let j=0;j<4;j++)g.box(j===3?M.red:M.sand,w*.289+.008*j,.011,d/2+.001,.0035,.011,.002)
  })
}

export function flask(g,x,y,z,r,h,fluid,type='cone',fraction=.51,cap=null,angle=0) {
  g.at(x,y,z,[0,angle,0],()=>{
    const wall=Math.min(.004,r*.048),neck=type==='beaker'?r:r*(type==='bulb'?.246:.321)
    const profile=[[.0001,0]]
    if(type==='cone')profile.push([r*.883,0],[r*.97,.005],[r,.014],[r,.024],
      [r*.987,.033],[neck*1.164,h*.654],[neck,h*.702],[neck,h-.009])
    else if(type==='bulb'){
      for(let i=0;i<=14;i++){
        const a=-1.145+i*2.452/14
        profile.push([r*Math.cos(a),r*(Math.sin(a)+.917)])
      }
      profile.push([neck,r*1.953],[neck,h-.012])
    }else profile.push([r-.009,0],[r-.002,.002],[r,.009],[r,h-.01])
    const ring=type==='beaker'?.005:.0042
    profile.push([neck+ring,h-.007],[neck+ring,h-.0027],[neck+.002,h],
      [neck-wall,h],[neck-wall,h-.01])
    const glass=M.clearGlass(r)
    g.optical(()=>g.revolve(glass,0,0,0,profile,36))
    if(fluid){
      const level=h*fraction
      solution(g,profile,level,fluid,32,wall)
      // Darker glass foot and sharply illuminated meniscus.
      g.optical(()=>g.torus(glass,0,.007,0,type==='bulb'?r*.497:r-.005,.0033,'y',30,5))
    }
    if(cap){
      g.cyl(M.rubber,0,h-.003,0,neck-.001,.027,'y',16)
      g.cyl(cap,0,h+.012,0,neck+.002,.011,'y',24)
      g.cyl(M.steel,0,h+.018,0,neck*.828,.003,'y',16)
    }
    if(type==='bulb'){
      g.torus(M.nickel,0,h-.027,0,neck,.0033,'y',22,5)
      g.text(M.parchment,0,h-.056,neck+.001,.032,.029,'P7','print')
      return
    }
    g.at(0,0,0,[0,-.372,0],()=>{
      const count=type==='beaker'?14:10
      const step=type==='beaker'?h*.059:(h*.654-.033)/count
      const slope=type==='beaker'?0:(r*.987-neck*1.164)/(h*.654-.033)
      const radius=yy=>type==='beaker'?r:r*.987-(yy-.033)*slope
      for(let i=0;i<count;i++){
        const yy=.038+step*i
        const d=radius(yy)
        g.at(0,yy,d+.0008,[-Math.atan(slope),0,0],()=>{
          const w=i%2?.012:.023
          g.box(graduations,0,0,0,w,.0018,.001)
          if(i%4===0)g.text(M.white,.002,.009,.00027,.021,.011,String((i/4+1)*100),'sage')
        })
      }
    })
    g.at(0,0,0,[0,.284,0],()=>{
      const yy=h*.414
      let d=r,slope=0
      if(type==='cone'){
        slope=(r*.987-neck*1.164)/(h*.654-.033)
        d=r*.987-(yy-.033)*slope
      }
      g.at(0,yy,d+.0021,[-Math.atan(slope),0,0],()=>{
        g.text(M.parchment,0,0,0,r*.594,.021,type==='cone'?'21 / B':'21 / C','ink')
      })
    })
  })
}

export function bottle(g,x,y,z,r,h,id,cap=M.red){
  g.at(x,y,z,[0,g.random(-.218,.218),0],()=>{
    const dark=M.mat(0x552a11,.165,.424,M.GLASS)
    const m=id%3===0?porcelain:id%3===1?dark:stand
    g.revolve(m,0,0,0,[[.001,0],[r*.871,0],[r,.007],[r,h*.696],[r*.954,h*.738],
      [r*.841,h*.788],[r*.473,h*.854],[r*.461,h],[.001,h]],20)
    g.cyl(cap,0,h*.917,0,r*.588,h*.151,'y',16)
    g.cyl(M.black,0,h*.859,0,r*.511,.006,'y',16)
    g.cyl(M.ash,0,h*.81,0,.617*r,.005,'y',16)
    g.cyl(M.parchment,0,h*.402,0,r+.00072,h*.433,'y',20,r+.00072,true)
    g.text(M.white,0,h*.466,r+.002,r*1.197,h*.119,'R – '+id,id%3===2?'red':'black')
    for(let i=0;i<4;i++)g.box(M.slate,0,h*(.352-.028*i),r+.0023,r*(i===3?.475:.839),.0014,.00046)
  })
}

// Brass clamp stand and a suspended bulb with a bent glass transfer pipe.
export function apparatus(g,x,y,z){
  g.at(x,y,z,()=>{
    g.box(stand,0,.014,0,.374,.027,.257,.008)
    g.box(M.bone,0,.038,0,.343,.039,.241,.009)
    g.cyl(M.black,.021,.059,.013,.124,.016,'y',32)
    g.cyl(M.nickel,.021,.074,.013,.119,.021,'y',36)
    g.cyl(porcelain,.021,.085,.013,.105,.009,'y',36)
    g.box(M.gunmetal,0,.032,.117,.274,.038,.019,.005)
    knob(g,.086,.036,.128,.014)
    lampDot(g,-.086,.034,.127,M.ledAmber,.005)
    g.text(M.white,-.015,.034,.129,.066,.016,'A — 04','black')
    const px=-.139
    g.cyl(M.bright,px,.387,-.062,.009,.69,'y',12)
    g.cyl(M.brass,px,.077,-.062,.022,.054,'y',12)
    g.cyl(M.black,px,.724,-.062,.012,.028,'y',10)
    for(const yy of [.358,.524]){
      g.box(M.gunmetal,px,yy,-.062,.046,.048,.045,.007)
      g.cyl(M.brass,px,yy,-.033,.011,.026,'z',9)
      g.cyl(M.steel,px-.029,yy,-.062,.006,.029,'x',9)
      g.cyl(M.black,px-.052,yy,-.062,.017,.017,'x',12)
    }
    g.rod(M.bright,[px,.358,-.062],[.021,.358,-.02],.0068,12)
    g.torus(M.darkBronze,.021,.358,.013,.029,.0064,'y',24,6)
    flask(g,.021,.106,.013,.111,.318,M.honey,'bulb',.472,M.bone,.259)
    // Tubing with ferrules and a glass coil. End in a second receiver.
    const tube=M.clearGlass(.009)
    const p=[[.021,.438,.013],[.021,.496,.013],[.031,.574,.013],[.081,.611,.013],[.152,.613,.013]]
    for(let i=0;i<=94;i++){
      const t=i/94,a=TAU*t*6
      p.push([.181+t*.235,.572-.165*t+.041*Math.cos(a),.013+.041*Math.sin(a)])
    }
    p.push([.464,.439,.013],[.499,.396,.013],[.499,.287,.013])
    g.optical(()=>g.tube(tube,p,.0092,168,8))
    g.tube(M.silk(0xf6a347,.311),p,.0034,153,6)
    for(const [x,y,z] of [[.021,.46,.013],[.499,.311,.013]]){
      g.cyl(M.nickel,x,y,z,.014,.028,'y',12)
      g.cyl(M.rust,x,y+.002,z,.015,.006,'y',12)
    }
    flask(g,.499,0,.013,.103,.273,M.honey,'cone',.31,M.black)
    g.tube(M.black,[[.159,.022,-.109],[.242,.021,-.166],[.254,.1,-.221],[.247,.2,-.234],[.247,.232,-.267],[.247,.232,-.3]],.006,22)
  })
}
