import {PI,TAU,H,V} from './forge.js'
import {both,handle,fasten,screw,louvres,circle,gasket,around} from './metal.js'
import {picture} from './graphics.js'
import {lampDot,knob} from './instruments.js'
import * as M from './materials.js'
export function print(g,x,y,z,w,h,id,angle=0,tape=true){
  g.at(x,y,z,[0,0,angle],()=>{
    const bend=g.random(-.004,.012)
    const warp=g.random(.002,.016)
    const slope=g.random(-1,1)
    g.grid(M.parchment,4,7,(u,v)=>{
      const s=(u-.5)*2,t=1-v
      const lift=.001+warp*(t**5)+Math.max(0,bend*s*t)*t
      return [V(s*w*.5,(v-.5)*h,lift),V(-bend*t/w,t**4*warp*5/h,1).normalize()]
    },picture(id))
    if(tape){
      g.at(0,h*.475,.004,[0,0,g.random(-.22,.19)],()=>g.box(g.pick([M.sand,M.putty,M.cream,M.sand]),0,0,0,w*.46,.018,.002))
      if(w>.23)g.box(M.putty,w*.36,-h*.411,warp*.78+.01,.066,.023,.002)
    }
  })
}
export function papers(g,x,y,z,angle=0,w=.205,n=5,id=8) {
  g.at(x,y,z,[0,angle,0],()=>{
    for(let i=0;i<n;i++)g.at(g.random(-.019,.016),.0025*i+.002,g.random(-.021,.021),[-H,0,g.random(-.19,.15)],()=>{
      g.box(M.parchment,0,0,0,w,w*1.35,.002,.0005,picture((id+n-i)%16))
    })
  })
}
export function book(g,x,y,z,w,d,h,m,title,angle=0,art=-1){
  g.at(x,y,z,[0,angle,0],()=>{
    for(const j of [0,1])g.box(m,0,j*(h-.003)+.002,0,w,.004,d,.001)
    g.box(m,-w*.5+.004,h*.5,0,.011,h,d,.004)
    g.box(M.parchment,0,h*.5,0,w-.017,h-.007,d-.009,.003)
    g.text(M.white,0,h*.5,d/2-.003,w*.65,Math.min(.019,h-.011),title,'print')
    g.at(0,h+.002,0,[-H,0,0],()=>{
      if(art>=0)g.plate(M.white,0,0,0,w*.885,d*.897,picture(art))
      else g.text(M.ivory,w*.028,d*.174,0,w*.72,d*.084,title,'black')
    })
  })
}
export function mug(g,x,y,z,m=M.enamel,angle=0){
  g.at(x,y,z,[0,angle,0],()=>{
    g.revolve(m,0,0,0,[[.001,.001],[.036,.001],[.043,.005],[.047,.098],[.048,.101],[.041,.103],[.041,.015],[.001,.012]],30)
    g.torus(M.navy,0,.103,0,.045,.0038,'y',32,6)
    g.tube(m,[[.041,.083,0],[.071,.083,0],[.082,.071,0],[.081,.044,0],[.07,.031,0],[.041,.023,0]],.0062,18,8)
    g.cyl(M.darkHide,0,.082,0,.041,.002,'y',28)
    g.torus(M.rust,0,.052,.045,.014,.002,'z',20,5)
    g.box(M.rust,0,.052,.046,.021,.003,.002)
  })
}
export function thermos(g,x,y,z,m=M.steel) {
  g.at(x,y,z,()=>{
    g.cyl(M.black,0,.018,0,.054,.03,'y',24)
    g.cyl(m,0,.14,0,.055,.228,'y',24)
    g.cyl(M.slate,0,.254,0,.054,.019,'y',24,.038)
    g.cyl(M.nickel,0,.273,0,.04,.027,'y',24)
    g.cyl(m,0,.312,0,.053,.071,'y',24,.049)
    g.cyl(M.rubber,0,.351,0,.047,.005,'y',24)
    g.cyl(M.rust,0,.231,0,.056,.018,'y',24)
    g.tube(M.charcoal,[[.035,.199,0],[.07,.194,0],[.075,.066,0],[.035,.068,0]],.009,11,7)
  })
}
export function cans(g,x,y,z,n=5){
  for(let i=0;i<n;i++)g.at(x+.098*i,y,z+g.random(-.026,.03),[0,g.random(-.31,.53),0],()=>{
    const h=g.random(.077,.16),m=g.pick([M.ivory,M.rust,M.pewter,M.sage,M.cyan])
    g.cyl(m,0,h/2,0,.043,h,'y',18)
    for(const j of both)g.cyl(M.steel,0,h/2+j*(h/2-.003),0,.044,.006,'y',18)
    g.text(M.white,0,h*.45,.042,.049,.021,'Nº '+(22+i),'ink')
  })
}
export function pens(g,x,y,z,m=M.pewter){
  g.cyl(m,x,y+.055,z,.044,.11,'y',16)
  g.torus(M.nickel,x,y+.11,z,.043,.003,'y',22,5)
  for(let j=0;j<7;j++){
    const dx=g.random(-.038,.038),dz=g.random(-.02,.022),h=g.random(.135,.216)
    g.rod(g.pick([M.red,M.navy,M.sand,M.black,M.orange,M.steel]),[x,y+.025,z],[x+dx,y+h,z+dz],.0042,7)
    g.rod(M.bone,[x+dx,y+h,z+dz],[x+dx+dx*.048,y+h+.011,z+dz],.0042,7,.001)
  }
}
export function drawers(g,w,h,d,m=M.ivory,n=3){
  g.box(M.bone,0,h*.489,0,w,h*.977,d,.021)
  g.box(M.ash,0,h*.506,d/2,w-.04,h-.088,.023,.009)
  const dy=(h-.102)/n
  for(let i=0;i<n;i++){
    const y=h-.058-dy*(i+.5)
    g.at(0,y,d/2+.011,()=>{
      g.box(M.tint(m,g.random(.956,1.016)),0,0,0,w-.056,dy-.006,.039,.008)
      g.box(M.pewter,0,dy*.176,.021,w*.377,.049,.012,.005)
      g.box(M.charcoal,0,dy*.176,.029,w*.335,.038,.007,.002)
      g.box(M.steel,0,dy*.231,.045,w*.358,.019,.027,.005)
      g.text(M.parchment,-w*.286,.031,.021,.088,.024,'A–0'+(i+1),'red')
      g.cyl(M.nickel,w*.36,0,.022,.011,.016,'z',10)
    })
  }
}
export function locker(g,w,h,m=M.bone,id='01'){
  g.box(M.basalt,0,0,-.045,w,h,.076,.008)
  g.box(m,0,0,0,w-.019,h-.018,.043,.009)
  g.box(M.ash,-w*.355,0,.026,.067,.153,.017,.007)
  g.box(M.black,-w*.355,0,.034,.054,.129,.012,.004)
  g.box(M.steel,-w*.352,.003,.048,.025,.118,.023,.007)
  g.cyl(M.gunmetal,-w*.352,.052,.06,.008,.005,'z',10)
  g.text(M.parchment,w*.2,h*.33,.023,.136,.035,'M / '+id,id.endsWith('1')?'red':'print')
  fasten(g,w-.022,h-.02,.022,.006,.017,.017)
  for(const k of both) {
    g.cyl(M.steel,w*.481,k*h*.298,.028,.011,.12,'y',10)
    g.box(M.pewter,w*.459,k*h*.298,.028,.035,.079,.011,.002)
  }
  if(h>.7)louvres(g,M.putty,0,-h*.337,.023,w*.614,.102,7)
}
// Curved, squashable canvas with seams, handles and two retaining straps.
export function pouch(g,w,h,d,m=M.canvas,name='ZESTAW',straps=true) {
  const phase=g.random(0,TAU)
  const warp=(u,v)=>.0047*Math.sin(16*u+5*v+phase)*Math.cos(8*v+phase)+.0023*Math.sin(31*v-7*u)
  function front(u,v){
    const s=2*u-1,t=2*v-1
    const a=1-.085*t**8,b=1-.106*s**8
    return V(s*w*.5*a,t*h*.5*b,d*(.476+.556*Math.sqrt(Math.max(0,(1-s**6)*(1-t**6))))+warp(s,t))
  }
  g.box(m,0,0,d*.28,w*.96,h*.97,d*.617,Math.min(w,h,d)*.266)
  g.grid(m,20,16,(u,v)=>{
    const p=front(u,v),dx=front(u+.001,v).sub(front(u-.001,v)),dy=front(u,v+.001).sub(front(u,v-.001))
    return [p,dx.cross(dy).normalize()]
  })
  const edge=[]
  for(let i=0;i<14;i++)edge.push(front(i/14,.023).toArray())
  for(let i=0;i<12;i++)edge.push(front(.977,i/12).toArray())
  for(let i=0;i<14;i++)edge.push(front(1-i/14,.977).toArray())
  for(let i=0;i<12;i++)edge.push(front(.023,1-i/12).toArray())
  g.tube(M.tint(m,.58),edge,.0047,63,5,true)
  if(straps)for(const k of both){
    const x=w*k*.315
    g.grid(M.webbing,2,18,(u,v)=>[front(x/w+.5+(u-.5)*.083,v).add(V(0,0,.011)),V(0,v-.5,1)])
    g.box(M.pewter,x,-.11*h,d+.013,.055,.065,.016,.005)
    g.box(M.webbing,x,-.111*h,d+.022,.036,.047,.006,.002)
  }
  if(name)g.text(M.parchment,0,.075*h,d*1.044+.009,w*.414,.038,name,'print')
}
export function caseBox(g,x,y,z,w,h,d,m=M.rust,angle=0){
  g.at(x,y,z,[0,angle,0],()=>{
    g.box(M.black,0,h*.52,0,w*.986,h*.957,d*.98,.022)
    g.box(m,0,h*.401,0,w,h*.728,d,.021)
    g.box(m,0,h*.889,0,w,h*.215,d,.017)
    g.box(M.gunmetal,0,h*.769,0,w+.006,.019,d+.006,.004)
    for(const i of both){
      g.box(M.charcoal,i*w*.316,h*.693,d*.5,.065,.105,.038,.009)
      g.box(M.steel,i*w*.316,h*.708,d*.5+.022,.048,.074,.021,.005)
      for(const j of both) {
        g.box(M.gunmetal,i*(w*.5-.028),h*.085,j*(d*.5-.031),.067,h*.161,.073,.011)
        g.box(M.charcoal,i*(w*.5-.064),h*.975,j*(d*.5-.046),.091,h*.084,.075,.009)
      }
      g.box(M.tint(m,.862),w*i*.419,h*.393,0,.036,h*.686,d+.015,.008)
      g.box(M.tint(m,.827),w*i*.298,h*.989,0,.024,.016,d*.762,.003)
    }
    handle(g,0,h*.542,d*.504,w*.349,.041,.012,M.black)
    g.text(M.parchment,.066,h*.266,d*.502,.163,.044,'ŁAD.  07 – D','ink')
  })
}
export function lamp(g,x,y,z,dir=1,shade=M.teal){
  g.at(x,y,z,()=>{
    const points=[[0,.05,0],[-.117*dir,.38,-.035],[.198*dir,.61,.036]]
    g.cyl(M.black,0,.009,0,.108,.018,'y',24)
    g.cyl(shade,0,.029,0,.106,.037,'y',24,.065)
    g.cyl(M.gunmetal,0,.054,0,.031,.042,'y',16)
    for(let j=0;j<2;j++) {
      for(const k of both)g.rod(k>0?M.nickel:M.charcoal,points[j].map((v,i)=>v+(i===2?.016*k:0)),points[j+1].map((v,i)=>v+(i===2?.016*k:0)),.0069)
      g.cyl(M.rubber,...points[j+1],.023,.064,'z',12)
      screw(g,points[j+1][0],points[j+1][1],points[j+1][2]+.033,.013,M.nickel)
    }
    g.at(.198*dir,.61,.036,[-.17,0,dir*.436],()=>{
      g.cyl(M.brass,0,-.048,0,.032,.082,'y',18)
      g.revolve(shade,0,-.194,0,[[.125,0],[.125,.023],[.119,.046],[.088,.109],[.061,.132],[.029,.146]],36)
      g.revolve(M.ivory,0,-.194,0,[[.031,.134],[.08,.102],[.116,.038],[.121,.001]],32)
      g.torus(M.pewter,0,-.193,0,.124,.004,'y',34,6)
      g.ball(M.filament,0,-.167,0,.048,.064,.048)
      g.light(0,-.221,0,[1,.496,.193],.122,.053)
    })
    g.tube(M.black,[[0,.03,0],[-.126*dir,.019,.028],[-.161*dir,.015,-.093],[-.101*dir,.017,-.273],[-.165*dir,.018,-.356]],.0048)
  })
}
export function desk(g,w,h,d,top=M.putty){
  g.box(M.ash,0,h-.062,0,w-.014,.064,d-.019,.015)
  g.box(top,0,h-.024,0,w,.048,d,.012,null,top===M.counter?{step:.012}:{})
  g.box(M.gunmetal,0,h-.051,d*.5,.963*w,.008,.011)
  for(const k of both){
    g.box(M.sand,k*(w*.5-.085),h-.136,0,.071,.089,d*.912,.012)
    for(const j of both) {
      const x=k*(w*.5-.094),z=j*(d*.5-.071)
      g.cyl(M.nickel,x,h*.435,z,.026,h*.871,'y',14)
      g.cyl(M.charcoal,x,.039,z,.035,.078,'y',12)
      g.cyl(M.pewter,x,.014,z,.069,.021,'y',14)
    }
    g.cyl(M.pewter,k*(w*.5-.094),.184,0,.018,d*.874,'z',12)
  }
  g.block(0,0,w,d)
}
