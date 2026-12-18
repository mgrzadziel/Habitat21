import {PI,H,TAU,V} from './forge.js'
import {both,around,circle,screw,fasten,handle,gasket,surround,wireLoom,louvres} from './metal.js'
import * as M from './materials.js'
import {FRONT,REAR,SIDE,CEIL,CENTER,ROOMS,PORTS,BIO,wallSpans,localPoint} from './plan.js'

import {STAIRS,stairLeft,stairRight} from './upper-plan.js'

export function hatch(g,z,labels) {
  g.at(0,CENTER,z,()=>{
    for(const dir of both)g.section('Gródź '+labels[dir<0?0:1],()=>g.at(0,0,0,[0,dir>0?0:PI,0],()=>{
      surround(g,M.bone,2.4,2.4,1.2,.117,SIDE+.02,SIDE+.02,CENTER+.01,CEIL-CENTER+.01)
      circle(g,M.rubber,0,0,.131,1.185,1.435,.036,.007,112)
      circle(g,M.putty,0,0,.165,1.166,1.398,.064,.012,112)
      circle(g,M.bone,0,0,.199,1.213,1.377,.036,.009,112)
      circle(g,M.gunmetal,0,0,.198,1.146,1.222,.053,.008,112)
      circle(g,M.nickel,0,0,.226,1.147,1.174,.025,.004,112)
      circle(g,M.rust,0,0,.226,1.19,1.205,.019,.004,112)
      circle(g,M.pewter,0,0,.219,1.366,1.374,.009,.002,112)
      around(g,1.309,32,(i,a)=>{
        if(Math.sin(a)<-.93)return
        g.box(i%4===0?M.steel:M.bone,0,0,.218,.088,.012,.008)
        screw(g,-.051,0,.221,.015,M.gunmetal,false)
        screw(g,.028,.026,.223,.008,M.pewter)
        if(i%4===2){
          g.box(M.charcoal,-.016,0,.245,.178,.105,.05,.01)
          g.box(M.steel,-.016,0,.277,.15,.074,.037,.008)
          g.cyl(M.darkBronze,-.091,0,.281,.03,.107,'y',14)
          g.box(M.rust,.021,0,.298,.05,.076,.008,.003)
        }
      },.5)
      for(const i of both) {
        g.at(i*1.52,-.04,.121,()=>{
          g.box(M.sand,0,0,0,.22,.94,.045,.02)
          handle(g,0,0,.023,.61,.112,.026,M.orange,true)
          for(const j of both)g.box(M.gunmetal,0,.30*j,.036,.12,.068,.018,.006)
          g.box(M.steel,0,-.55,.01,.235,.097,.022,.005)
          g.text(M.white,0,-.55,.022,.204,.062,'RYGIEL   '+(i<0?'L':'P'),'red')
        })
        g.at(1.63*i,.828,.125,()=>{
          g.box(M.ash,0,0,0,.46,.39,.054,.012)
          g.box(M.ivory,0,0,.031,.439,.363,.026,.01)
          fasten(g,.44,.36,.046)
          if(i>0)louvres(g,M.putty,0,.008,.047,.354,.214,13)
          else{
            g.box(M.rubber,0,.039,.056,.295,.144,.027,.02)
            for(let k=0;k<8;k++) g.box(k<2?M.ledAmber:M.unlit,(k-3.5)*.032,.04,.075,.019,.062,.015,.003)
            g.text(M.parchment,0,-.089,.046,.265,.045,'P   /   101,3 kPa','ink')
          }
        })
        g.box(M.sand,i*1.739,-.75,.133,.53,.74,.048,.01)
        g.box(M.ash,i*1.739,-.75,.16,.473,.692,.005)
        g.box(M.bone,i*1.739,-.75,.167,.462,.68,.018,.006)
        g.at(i*1.76,-.55,.18,()=>louvres(g,M.ash,0,0,0,.26,.16,9))
        g.box(M.gunmetal,i*1.41,-1.16,.144,1.23,.155,.066,.015)
        g.box(M.bone,i*1.41,-1.15,.178,1.22,.135,.026,.008)
        g.box(M.putty,i*1.54,1.27,.125,.815,.243,.059,.014)
        for(let j=0;j<3;j++)
          g.rod(j===1?M.rust:M.gunmetal,[i*1.78+j*.056,-.322,.167],[i*1.78+j*.056,.594,.167],.02)
      }
      g.box(M.charcoal,0,1.326,.214,.792,.152,.073,.018)
      g.text(M.parchment,0,1.33,.252,.732,.107,labels[dir<0?0:1],'black')
      g.light(0,1.408,.323,[1,.734,.428],.012,.107)
      for(const k of both)g.box(M.ledGreen,k*.433,1.306,.228,.045,.027,.021,.005)
      g.at(0,1.468,.156,()=>{
        g.box(M.steel,0,0,0,.55,.09,.102,.017)
        g.box(M.strip,0,-.017,.054,.415,.038,.026,.011)
      })
      // Master link hoses fall along the curved hatch shoulder.
      for(const side of both)for(let k=0;k<4;k++){
        const pts=[]
        for(let j=0;j<9;j++){
          const a=(.039+j*.134),r=1.467+k*.032+.03*Math.sin(j*1.5)
          pts.push([side*r*Math.cos(a),r*Math.sin(a)-.02,.198+k*.006])
        }
        g.tube([M.black,M.ash,M.bone,M.rust][k],pts,.0105+k*.0015,28,8)
      }
    }))
    g.section('Kołnierz',()=>{
      circle(g,M.pewter,0,0,0,1.183,1.28,.302,.006,112)
      circle(g,M.rubber,0,0,0,1.17,1.196,.212,.005,112)
      circle(g,M.rust,0,0,0,1.154,1.18,.15,.008,112)
      for(const dir of both){
        circle(g,M.brass,0,0,.084*dir,1.148,1.182,.016,.002,112)
        circle(g,M.nickel,0,0,.117*dir,1.157,1.187,.036,.005,112)
      }
      around(g,1.155,48,(i)=>{
        if(i%6===0){
          g.box(M.charcoal,-.014,0,0,.045,.167,.206,.01)
          g.box(M.steel,-.037,0,0,.018,.10,.176,.004)
          g.box(M.mustard,-.048,0,.031,.007,.084,.016)
        }else g.cyl(M.darkBronze,-.004,0,0,.012,.014,'x',8)
      },.5)
      g.box(M.gunmetal,0,-CENTER+.091,0,1.174,.182,.508,.015)
      g.box(M.deck,0,-CENTER+.197,0,.921,.044,.495,.012)
      for(let j=-4;j<=4;j++)g.box(j%4===0?M.brass:M.pewter,0,-CENTER+.221,j*.051,.864,.008,.018,.002)
      for(const j of both)g.at(0,-CENTER+.101,j*.343,[j*.52,0,0],()=>{
        g.box(M.gunmetal,0,0,0,1.13,.124,.299,.009)
        for(let i=-1;i<=1;i++)g.box(i===0?M.mustard:M.steel,0,.066,i*.069,1.06,.013,.024)
      })
    })
  })
}
function deck(g,length,id) {
  const cnt=Math.round(length/.91),step=length/cnt
  g.box(M.charcoal,0,-.066,0,4.14,.097,length)
  const center=1.63
  for(let i=0;i<cnt;i++){
    const z=(i+.5)*step-length*.5
    g.at(0,0,z,()=>{
      const material=M.tint(M.deck,g.random(.945,1.06))
      g.box(material,0,-.011,0,center,.022,step-.005,.003,null,{step:.017})
      for(const k of both){
        g.box(M.tint(M.blackDeck,g.random(.96,1.07)),k*1.458,-.013,0,1.105,.024,step-.005,.004)
        g.box(M.gunmetal,k*.861,-.008,0,.08,.019,step-.004,.003)
        for (const j of both){
          g.box(j<0?M.nickel:M.pewter,k*(.862+j*.032),.002,0,.009,.006,step-.005)
          const bx=k*.744,bz=j*(step/2-.063)
          g.cyl(M.gunmetal,bx,.001,bz,.021,.003,'y',12)
          g.cyl(M.pewter,bx,.003,bz,.012,.004,'y',6)
          g.box(M.black,bx,.005,bz,.014,.0008,.003)
        }
        if((i+id+(k<0?1:0))%3===0){
          g.at(k*.591,.002,.095,[-H,0,0],()=>{
            g.box(M.black,0,0,0,.161,.225,.005,.002)
            g.box(M.pewter,0,0,.004,.142,.21,.005,.002)
            g.box(M.rubber,0,0,.008,.079,.114,.006,.003)
            g.cyl(M.steel,0,0,.014,.009,.094,'x',10)
            fasten(g,.147,.21,.008,.006)
          })
        }
        for(let j=0;j<7;j++)g.cyl(M.black,k*.861,.002,(j-3)*step/7,.011,.003,'y',7)
        if(i!==0&&i!==cnt-1&&id===1)g.box(M.tint(M.sand,.9),k*.979,.001,0,.035,.002,step-.003)
      }
    })
  }
}
// A port replaces the entire wall lining, including pipes and cove lights.
function sideSpans(r,k) {
  const p=localPoint(r,k*SIDE,0)
  const edge=r.sideways?(p.z>r.z?'z1':'z0'):(p.x>r.x?'x1':'x0')
  const axis=r.sideways?'x':'z',dir=Math.sign(localPoint(r,0,1)[axis]-r[axis])
  return wallSpans(r,edge).map(([a,b])=>({z:dir*((a+b)/2-r[axis]),length:b-a}))
}
function ceiling(g,r){
  const {length,index:id}=r
  const cut=r.key==='cabin'
  const a=STAIRS.z0-r.z,b=STAIRS.z1-r.z
  const slab=(x0,x1,z0,z1)=>g.box(M.ash,(x0+x1)/2,CEIL+.053,(z0+z1)/2,x1-x0,.092,z1-z0)
  const half=SIDE+.025
  if(cut){
    slab(-half,half,-length/2,a)
    slab(-half,half,b,length/2)
    slab(-half,stairLeft,a,b)
    slab(stairRight,half,a,b)
  }else slab(-half,half,-length/2,length/2)
  const count=Math.ceil(length/.84),step=length/count
  for(let i=0;i<count;i++){
    const z=(i+.5)*step-length*.5
    for(const j of [-1,0,1]) {
      const x=j*.906,l=x-.4505,h=x+.4505,f=z-(step-.007)/2,t=z+(step-.007)/2
      if(cut&&f<b&&t>a&&l<stairRight&&h>stairLeft){
        const trim=(x0,x1,z0,z1)=>{
          if(x1>x0&&z1>z0)g.box(M.bone,(x0+x1)/2,CEIL,(z0+z1)/2,x1-x0,.049,z1-z0,.004)
        }
        trim(l,h,f,Math.min(t,a))
        trim(l,h,Math.max(f,b),t)
        trim(l,Math.max(l,stairLeft),Math.max(f,a),Math.min(t,b))
        trim(Math.min(h,stairRight),h,Math.max(f,a),Math.min(t,b))
        continue
      }
      g.at(x,CEIL,z,[H,0,0],()=>{
        g.box(M.tint(M.bone,g.random(.87,1.02)),0,0,0,.901,step-.007,.049,.008)
        fasten(g,.9,step,.025,.009,.033,.033,M.gunmetal)
        if((i*3+j+id)%4===1) {
          louvres(g,M.oat,.03,0,.031,.408,.257,17)
          g.text(M.parchment,.006,-.177,.027,.192,.035,'WYCIĄG  /  '+(i+12),'red')
        }else if(g.random()<.54){
          g.box(M.sand,.15,0,.047,.407,.346,.05,.017)
          g.box(M.putty,.15,0,.077,.376,.322,.016,.006)
          for(const k of both)g.box(M.ash,.15+k*.14,0,.09,.021,.361,.018,.005)
          g.text(M.parchment,.154,.07,.086,.153,.033,'SEP-'+(i+24))
        }
      })
    }
  }
  for(const k of both)for(const {z:ctr,length:span} of sideSpans(r,k))g.at(0,0,ctr,()=>{
    const count=Math.ceil(span/.84),step=span/count
    g.cyl(M.bone,k*1.942,2.25,0,.063,span,'z',16)
    g.box(M.gunmetal,k*1.964,.145,0,.161,.29,span)
    g.cyl(M.pewter,k*1.823,.171,0,.067,span,'z',18)
    g.cyl(M.darkBronze,k*1.811,.063,0,.027,span,'z',12)
    for(let j=0;j<=count;j++)g.cyl(M.gunmetal,k*1.823,.171,j*step-span/2,.078,.049,'z',16)
    for(let i=0;i<count;i++)g.at(0,0,(i+.5)*step-span*.5,()=>{
      g.cyl(M.darkBronze,k*1.942,2.25,0,.069,.034,'z',12)
      g.at(k*1.669,2.641,0,[0,0,k*.73],()=>{
      g.box(M.oat,0,0,0,.991,.107,step-.003,.009)
      g.box(M.bone,0,-.064,0,.932,.038,step-.034,.01)
      if((i+id+(k>0?1:0))%3===0){
        g.box(M.gunmetal,0,-.099,0,.257,.069,step-.14,.015)
        const lamp=r===BIO?(k<0?M.stripCold:M.lamp):k<0?M.strip:M.lamp
        g.cyl(lamp,0,-.143,0,.048,step-.196,'z',16)
        for(const j of both)g.cyl(M.steel,0,-.141,j*(step/2-.123),.061,.06,'z',16)
        g.light(0,-.204,0,k===-1?[.93,1,.95]:[1,.64,.34],r===BIO?.042:.072,.081)
      }
      })
    })
  })
  for(const k of both){
    g.box(M.gunmetal,k*1.298,2.827,0,.089,.111,length,.009)
    g.cyl(M.pewter,k*1.241,2.766,0,.027,length,'z',12)
    for(let i=0;i<7;i++){
      const n=Math.ceil(length/.512),pts=[]
      for(let j=0;j<=n;j++)pts.push([k*(1.109-i*.031+Math.sin(j*.7)*.027),2.811-.047*Math.abs(Math.sin(j*1.48))-.006*i+g.random(-.004,.005),j*length/n-length/2])
      g.tube([M.black,M.steel,M.ivory,M.rust,M.pewter,M.black,M.sand][i],pts,i%2===0?.016:.011,n*3,7)
    }
    for(let j=0;j<count;j++){
      const z=step*(j+.5)-length/2
      g.box(M.charcoal,k*1.077,2.714,z,.426,.022,.046,.006)
      g.box(M.gunmetal,k*1.263,2.783,z,.098,.094,.057,.006)
      g.box(M.steel,k*.89,2.812,z,.035,.22,.046,.005)
    }
  }
}
function sunshades(g,w,h,kind){
  const n=kind===1?10:17
  for(const k of both)g.box(M.gunmetal,k*w*.417,0,-.243,.025,h+.05,.028)
  for(const k of both)g.box(M.pewter,0,k*h*.439,-.244,w+.018,.031,.043)
  // Narrow external slats leave long, coloured shadows on the deck.
  for(let i=0;i<n;i++){
    const x=(i+.5-n*.5)*w/n
    g.at(x,0,-.278,[0,-.22,0],()=>g.box(i%4===0?M.steel:M.bone,0,0,0,w/n*.115,h+.026,.046,.003))
  }
  for(let i=-1;i<=1;i++)g.box(M.ash,0,i*h*.263,-.247,w+.038,.021,.024)
}
export function windowPane(g,w,h,r,limits,shades=0) {
  surround(g,M.bone,w,h,r,0,...limits)
  gasket(g,M.oat,w,h,r,-.105,.129,.228,.012)
  gasket(g,M.gunmetal,w-.012,h-.012,r-.006,-.104,.026,.172,.003)
  gasket(g,M.nickel,w+.01,h+.01,r+.005,.022,.045,.054,.008)
  gasket(g,M.sand,w+.122,h+.122,r+.061,.012,.116,.067,.012)
  gasket(g,M.ivory,w+.178,h+.178,r+.089,.053,.041,.035,.005)
  gasket(g,M.rust,w+.117,h+.117,r+.0585,.04,.019,.019,.004)
  gasket(g,M.rubber,w-.048,h-.048,r-.024,-.152,.049,.043,.004)
  gasket(g,M.steel,w-.082,h-.082,r-.041,-.183,.041,.038,.004)
  for(const k of both) {
    for(let i=0;i<8;i++){
      const y=(i-3.5)*(h-2*r)/7
      screw(g,k*(w*.5+.147),y,.048,.011,M.gunmetal,false)
    }
    for(let i=0;i<7;i++){
      const x=(i-3)*(w-2*r)/6
      screw(g,x,k*(h*.5+.147),.048,.011,M.gunmetal,false)
    }
    g.box(M.charcoal,k*(w/2+.102),.157,.081,.077,.124,.047,.01)
    g.box(M.vermilion,k*(w/2+.103),.145,.123,.036,.158,.044,.009)
    g.box(M.steel,k*(w/2+.103),.207,.121,.049,.043,.056,.005)
    handle(g,k*(w/2+.103),-.318,.07,.372,.077,.014,M.pewter,true)
  }
  if(shades)sunshades(g,w,h,shades)
  g.section('Szkło',()=>g.plate(M.glazing,0,0,-.137,w+.007,h+.007,null,.3),{glass:true})
}
function bullseye(g,r,y,z,limits,small=false){
  g.at(0,y,z,()=>{
    const k=small?.58:1
    surround(g,M.ivory,2*r,2*r,r,0,...limits)
    circle(g,M.gunmetal,0,0,-.119,r,r+.185*k,.274,.007,112)
    circle(g,M.ivory,0,0,.048,r+.054*k,r+.275*k,.122,.018,112)
    circle(g,M.steel,0,0,.091,r-.028*k,r+.06*k,.072,.012,112)
    circle(g,M.rust,0,0,.086,r+.065*k,r+.106*k,.089,.009,112)
    circle(g,M.pewter,0,0,.108,r+.203*k,r+.23*k,.02,.004,112)
    for(let i=0;i<5;i++){
      circle(g,[M.steel,M.nickel,M.gunmetal,M.brass,M.rubber][i],0,0,.025-i*.045,r-(i+1)*.007*k,r+.016,.036,.005,104)
    }
    circle(g,M.bone,0,0,-.224,r-.072*k,r+.01,.097,.012,112)
    circle(g,M.darkBronze,0,0,-.295,r-.036*k,r+.04,.074,.006,112)
    around(g,r+.154*k,small?22:64,(i)=>{
      screw(g,0,0,.113,.015*k,M.gunmetal,false)
      if(!small&&i%8===0){
        g.box(M.gunmetal,-.063,0,.135,.126,.069,.061,.012)
        g.cyl(M.nickel,-.11,0,.145,.024,.098,'y',14)
        g.box(M.orange,-.057,0,.169,.054,.056,.013,.003)
      }
    },.5)
    for(const k0 of both)handle(g,k0*(r+.18*k),0,.113,.496*k,.097*k,.022*k,small?M.red:M.teal,true)
    g.section('Iluminator',()=>g.plate(M.glazing,0,0,-.163,2*r+.009,2*r+.009,null,.27),{glass:true})
  })
}
function closedWall(g,r,k) {
  for(const {z,length} of sideSpans(r,k))g.section('Poszycie '+r.id,()=>g.at(k*SIDE,0,z,[0,-k*H,0],()=>{
    const n=Math.ceil(length/.82),step=length/n
    g.box(M.basalt,0,1.46,-.108,length+.02,2.95,.16)
    for(let i=0;i<n;i++){
      const x=(i+.5-n*.5)*step
      g.at(x,1.368,0,()=>{
        g.box(M.tint(M.bone,g.random(.88,1.03)),0,0,0,step-.006,2.258,.097,.012)
        g.box(M.steel,step*.5-.021,0,.054,.035,2.238,.012)
        for(let j=0;j<12;j++)screw(g,step*.5-.023,.187*(j-5.5),.062,.008,M.gunmetal,false)
      })
    }
  }))
}
function sidewalls(g,r) {
  const {length,index:id}=r
  closedWall(g,r,1)
  if(id>=3)return closedWall(g,r,-1)
  g.section('Burta lewa '+id,()=>g.at(-SIDE,0,0,[0,H,0],()=>{
    const half=length*.5
    if(id===1){
      for(let j=-1;j<=1;j++){
        const w=1.84
        g.at(j*w,1.606,0,()=>windowPane(g,1.411,1.504,.185,[j===-1?half-w+.015:.921,j===1?half-w+.015:.921,1.625,1.328],j===1?2:0))
      }
      for(const i of both){
        g.box(M.ash,.92*i,1.346,.046,.081,2.26,.105,.014)
        g.cyl(M.nickel,.92*i,1.521,.157,.026,1.698,'y',16)
        for(const y of [.723,1.58,2.285])g.box(M.darkBronze,.92*i,y,.116,.106,.066,.123,.005)
      }
    }else if(id===0) {
      g.at(0,1.492,0,()=>windowPane(g,2.617,1.477,.293,[half+.019,half+.019,1.511,1.442]))
    }else{
      g.at(-.58,0,0,()=>bullseye(g,.414,1.71,0,[half-.58+.01,half+.58+.01,1.723,1.225],true))
      for(const k of both)g.box(M.steel,k*1.632,1.47,.038,.059,2.85,.074,.009)
    }
    for(const i of both){
      g.box(M.bone,i*(half-.297),1.394,0,.587,2.734,.157,.024)
      g.box(M.gunmetal,i*(half-.566),1.303,.079,.047,2.445,.061,.01)
    }
  }))
}
export function hull(g) {
  for(const r of ROOMS){
    g.at(r.x,0,r.z,[0,r.yaw,0],()=>{
      g.section('Pokład '+r.id,()=>deck(g,r.length,r.index))
      g.section('Strop '+r.id,()=>ceiling(g,r))
      sidewalls(g,r)
      if(r.index>=3&&!PORTS.some(p=>p.a===r&&p.yaw===r.yaw))endCap(g,r)
    })
    for(const edge of ['x0','x1','z0','z1']){
      const depth=r.key==='cabin'&&edge==='z1'?.207:.133
      const at=r[edge]+(edge[1]==='0'?1:-1)*depth/2
      for(const [a,b] of wallSpans(r,edge,.715)){
        if(edge[0]==='x')g.block(at,(a+b)*.5,depth,b-a)
        else g.block((a+b)*.5,at,b-a,depth)
      }
    }
  }
  for(const {a,b,x,z,yaw} of PORTS)g.at(x,0,z,[0,yaw,0],()=>{
    hatch(g,0,[a,b].map(r=>r.id+'   '+r.name.toLocaleUpperCase('pl')))
    for(const i of both)g.block(1.47*i,0,1.51,.576)
    g.section('Łączenie '+a.id+' / '+b.id,()=>{
      g.box(M.ash,0,CEIL,0,4.082,.04,.217)
      for(const k of both)g.box(M.putty,k*2.013,1.46,0,.055,2.927,.326,.007)
    })
  })
  g.section('Panorama',()=>bullseye(g,1.132,1.474,FRONT,[2.053,2.053,1.494,1.466]))
  g.section('Rufa',()=>g.at(0,1.568,REAR,[0,PI,0],()=>windowPane(g,2.52,1.433,.27,[2.045,2.045,1.586,1.371])))
}

// Removable pressure cap. An axial connection takes its place automatically.
function endCap(g,r){
  g.section('Dennica '+r.id,()=>g.at(0,1.416,-r.length/2,()=>{
    g.box(M.basalt,0,0,-.071,4.114,3.051,.138)
    for(const k of both){
      g.box(M.sage,k*.997,0,.026,1.988,2.898,.061)
      g.box(M.ivory,k*1.684,.048,.067,.577,2.574,.086,.02)
      for(let j=0;j<4;j++)g.at(k*1.686,(j-1.5)*.546,.126,()=>{
        g.box(M.bone,0,0,0,.495,.541,.067,.011)
        fasten(g,.47,.533,.036)
        if(j===0||j===3)louvres(g,M.putty,0,.016,.047,.345,.258)
        else handle(g,-.143*k,0,.029,.234,.046,.014,M.steel,true)
      })
      for(let j=0;j<3;j++){
        const x=k*(1.297+j*.045)
        g.cyl([M.rust,M.pewter,M.black][j],x,.06,.098,.019,2.624,'y',10)
        for(let l=-1;l<=1;l++)g.box(M.steel,x,l*.883,.111,.046,.036,.048)
      }
    }
    g.cyl(M.gunmetal,0,0,.053,1.314,.086,'z',80)
    g.cyl(M.navy,0,0,.103,1.125,.065,'z',80)
    for(const [m,i,o,z,d] of [[M.rubber,1.17,1.342,.091,.073],[M.steel,1.182,1.305,.136,.083],
        [M.rust,1.149,1.183,.15,.043],[M.ivory,1.066,1.164,.109,.066],
        [M.nickel,1.037,1.078,.134,.062],[M.slate,.62,1.017,.143,.055],[M.pewter,.591,.609,.149,.046]]){
      circle(g,m,0,0,z,i,o,d,.005,96)
    }
    around(g,1.245,40,(i)=>{
      if(i%5===0){
        g.box(M.charcoal,-.026,0,.18,.293,.091,.064,.014)
        g.box(M.mustard,-.081,0,.213,.107,.079,.014)
      }
      screw(g,0,0,.178,.024,M.darkBronze,false)
    })
    around(g,.955,24,i=>{
      screw(g,0,0,.172,.016,M.steel)
      if(i%3===0)g.box(M.gunmetal,-.143,0,.184,.416,.039,.037,.008)
    })
    for(const k of both){
      handle(g,k*.848,0,.188,.541,.065,.022,M.orange,true)
      g.box(M.black,k*.334,.026,.153,.369,.672,.036,.029)
      louvres(g,M.slate,k*.334,.026,.175,.331,.61,20)
    }
    g.cyl(M.pewter,0,0,.159,.217,.092,'z',32)
    g.cyl(M.gunmetal,0,0,.221,.142,.043,'z',32)
    g.text(M.white,0,.775,.176,.574,.089,'ZAMKNIĘCIE  /  '+r.id,'black')
    g.text(M.white,0,-.764,.176,.384,.059,'UWAGA  •  28 V','warning')
    g.block(0,.134,3.46,.268)
  }))
}
