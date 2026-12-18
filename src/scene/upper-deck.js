import {PI} from './forge.js'
import {screw} from './metal.js'
import {CEIL} from './plan.js'
import {pots,RAIL,STAIRS,UPPER,stairLeft,stairRight} from './upper-plan.js'
import * as M from './materials.js'

function rail(g,x0,z0,y0,x1,z1,y1,h){
  const n=Math.ceil(Math.hypot(x1-x0,z1-z0)/.53)
  for(let i=0;i<=n;i++){
    const t=i/n,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t,y=y0+(y1-y0)*t
    g.cyl(M.gunmetal,x,y+h/2,z,RAIL/2,h,'y',10)
    g.box(M.charcoal,x,y+.012,z,.084,.025,.084,.009)
  }
  g.rod(M.nickel,[x0,y0+h,z0],[x1,y1+h,z1],RAIL/2,12)
  g.rod(M.gunmetal,[x0,y0+h*.46,z0],[x1,y1+h*.46,z1],.015,10)
}

function stairs(g){
  const {x,w,z0,z1,steps}=STAIRS
  const run=z1-z0,going=run/steps,rise=UPPER.y/steps
  for(let i=0;i<steps;i++){
    const y=(i+1)*rise,z=z0+(i+.5)*going
    g.box(M.steel,x,y-.031,z,w,.055,going,.005)
    for(let j=-3;j<=3;j++)g.box(M.gunmetal,x,y,z+j*.021,w-.08,.007,.008)
    g.box(M.mustard,x,y-.016,z-going*.49,w-.035,.032,.026,.004)
    for(const k of [-1,1]){
      g.cyl(M.pewter,x+k*(w/2-.053),y-.006,z,.013,.012,'y',8)

    }
  }
  for(const a of [stairLeft,stairRight]){
    g.at(a,UPPER.y/2-.09,(z0+z1)/2,[-Math.atan2(UPPER.y,run),0,0],()=>g.box(M.steel,0,0,0,.038,.129,Math.hypot(run,UPPER.y)))
    rail(g,a,z0,.13,a,z1,UPPER.y,.84)
    g.block(a,(z0+z1)/2,RAIL,run)
  }
  fault(g,x,z1,w)
  g.at(x,.117,z0-.027,[0,PI,0],()=>{
    g.box(M.bone,0,0,0,.62,.125,.031,.012)
    g.text(M.white,0,0,.018,.48,.065,'02  /  POKŁAD GÓRNY','black')
    screw(g,-.275,0,.02,.012,M.nickel)
    screw(g,.275,0,.02,.012,M.nickel)
  })
  for(let i=0;i<3;i++){
    const y=.32+i*.79,z=z0+(y/UPPER.y)*run
    g.box(M.lamp,stairLeft+.046,y+.09,z,.024,.044,.08,.008)
    g.light(stairLeft+.14,y+.14,z-.05,[1,.65,.3],.09,.067)
  }
}

function floorPanel(g,x0,x1,z0,z1){
  const w=x1-x0,d=z1-z0,x=(x0+x1)/2,z=(z0+z1)/2
  g.box(M.gunmetal,x,(UPPER.y+CEIL)/2,z,w,UPPER.y-CEIL,d)
  const n=Math.ceil(d/.58)
  for(let i=0;i<n;i++){
    const zz=z0+(i+.5)*d/n
    g.box(M.pewter,x,UPPER.y-.022,zz,w-.011,.044,d/n-.008,.005)
    for(const k of [-1,1])g.box(M.rubber,x+k*(w/2-.055),UPPER.y+.001,zz,.025,.002,d/n-.056)
  }
}

export function upperDeck(g){
  stairs(g)
  const {x0,x1,z0,z1,y}=UPPER
  floorPanel(g,x0,x1,z0,STAIRS.z0)
  floorPanel(g,x0,x1,STAIRS.z1,z1)
  floorPanel(g,x0,stairLeft,STAIRS.z0,STAIRS.z1)
  floorPanel(g,stairRight,x1,STAIRS.z0,STAIRS.z1)
  for(const x of [stairLeft,stairRight])rail(g,x,STAIRS.z0,y,x,STAIRS.z1,y,.94)
  rail(g,stairLeft,STAIRS.z0,y,stairRight,STAIRS.z0,y,.94)
  g.at(0,y,0,()=>modules(g))
}

function quarters(g){
  g.at(13.23,0,-3.04,[0,PI/2,0],()=>{
    g.box(M.pine,0,.24,0,.66,.48,2.13,.045)
    g.box(M.linen,0,.56,0,.67,.19,2.11,.075)
    g.box(M.orangeBag,0,.67,.28,.67,.15,1.53,.063)
    for(const z of [-.38,.83])g.box(M.webbing,0,.68,z,.68,.16,.052,.016)
    g.box(M.linen,0,.712,-.78,.57,.17,.4,.081)
    for(const z of [-.67,0,.67]){
      g.box(M.sage,-.33,.25,z,.033,.32,.61,.012)
      g.rod(M.brass,[-.36,.3,z-.09],[-.36,.3,z+.09],.014)
    }
    g.box(M.lamp,.277,1.1,-.8,.048,.29,.06,.02)
    g.light(.17,1.12,-.8,[1,.51,.19],.13,.11)
  })
  pots.forEach((x,i)=>g.at(x,0,-6.14,[0,-PI/2,0],()=>{
    g.box(M.teal,0,.409,0,.55,.818,.82,.028)
    g.box(M.gunmetal,0,.82,0,.56,.056,.84,.018)
    g.cyl(M.enamel,0,.941,0,.164,.22,'y',24,.228)
    g.cyl(M.darkHide,0,1.055,0,.21,.012)
    g.box(M.bone,0,1.94,0,.49,.08,.64,.02)
    for(const x of [-.16,0,.16])g.box(M.white,x,1.89,0,.062,.025,.57)
    for(const k of [-1,1])g.cyl(M.nickel,-.223,1.39,k*.31,.016,1.12)
    g.at(.28,.65,0,[0,PI/2,0],()=>{
      g.box(M.navy,0,0,0,.68,.21,.028,.01)
      g.text(M.white,0,0,.016,.54,.088,['01 / MROKWA','02 / ŻAGIEL','03 / ISKRA'][i],'black')
      g.box(M.ledBlue,0,-.141,0,.48,.012,.02)
    })
    const h=[.47,.69,.59][i]
    g.cyl(M.pine,0,1.05+h/2,0,.014,h)
    for(let j=0;j<13;j++){
      const a=j*2.4,r=.118-j*.004
      g.at(0,1.09+h*j/14,0,[0,a,0],()=>{
        g.at(r,.04,0,[0,0,.36+i*.26],()=>{
          g.ball(j%2?M.pine:M.sage,0,0,0,r*1.12,.019,[.076,.042,.058][i])
          g.box(M.teal,0,.018,0,r*1.77,.005,.006)
        })
        if(j%3===0)g.ball([M.orange,M.ledGreen,M.wine][i],r,-.017,0,.037,.055,.037)
      })
    }
  }))
  g.at(0,0,-9.96,[0,PI,0],()=>{
    for(let i=0;i<3;i++)g.at(0,0,0,[0,i*PI*2/3,0],()=>{
      g.rod(M.pewter,[0,1.05,0],[0,.03,.35],.031)
      g.cyl(M.rubber,0,.03,.35,.059,.06)
    })
    g.cyl(M.brass,0,1.14,0,.072,.44)
    g.cyl(M.navy,0,1.42,0,.112,.68,'z',32,.153)
    for(const z of [-.32,-.21,.29,.35])g.cyl(M.brass,0,1.42,z,z<0?.125:.164,.036,'z',32)
    g.cyl(M.rubber,0,1.42,-.408,.065,.16,'z')
    g.cyl(M.cyan,0,1.42,-.49,.045,.009,'z')
    g.cyl(M.teal,0,1.42,.372,.14,.012,'z',32)
  })
}

import {ROOMS,PORTS} from './plan.js'
import {windows} from './upper-plan.js'
import {hatch,windowPane} from './hull.js'
import {stool} from './cabin.js'
import {desk,drawers,locker,papers,thermos,mug,lamp,pens} from './props.js'
import {terminal,unit,keyboard} from './instruments.js'

function fault(g,x,z,w){
  g.at(x,0,z,()=>{
    g.box(M.charcoal,0,1.46,-.05,w,2.92,.1)
    g.box(M.pewter,0,1.05,.006,w-.06,2.08,.038,.015)
    g.box(M.navy,0,1.42,.032,.73,.32,.022)
    g.text(M.white,0,1.46,.046,.64,.105,'-01   /   AWARIA','black')
    g.text(M.white,0,1.34,.046,.56,.052,'WŁAZ ZABLOKOWANY','black')
    for(const y of [.28,.91,1.94]){
      g.box(M.mustard,0,y,.045,.78,.101,.034)
      for(let i=-3;i<=3;i++)g.at(i*.105,y,.065,[0,0,-.42],()=>g.box(M.charcoal,0,0,0,.047,.105,.006))
    }
    g.cyl(M.black,0,1.74,.052,.079,.065,'z')
    g.ball(M.ledRed,0,1.74,.092,.06)
    g.light(0,1.74,.19,[1,.013,.003],.17,.08)
    g.box(M.gunmetal,0,.012,-.86,w-.1,.024,1.58)
  })
}

function bench(g,x,z,yaw,id){
  g.at(x,0,z,[0,yaw,0],()=>{
    desk(g,2.32,.81,.68,id%2?M.sage:M.bone)
    g.at(-.76,.04,0,()=>drawers(g,.69,.71,.61,M.putty,3))
    g.at(-.61,1.081,-.009,()=>terminal(g,.68,id%6))
    g.at(-.62,.832,.214,()=>keyboard(g,.48))
    if(id===5){
      mug(g,.12,.824,.12)
      pens(g,.68,.82,-.15)
      lamp(g,.97,.82,-.09,-1)
      papers(g,.42,.83,.09)
      return
    }
    const names=['BAROMETR','HYDROFON','SPEKTRUM','TELEMETRIA','FOTOSYNTEZA','DZIENNIK','EEG']
    for(let i=0;i<3;i++)unit(g,.12,.96+i*.24,-.015,.59,.224,['dial','toggle','vent'][i],names[id],i===1?M.sage:M.ivory,i)
    g.box(M.slate,.12,1.2,-.18,.61,.74,.19)
    if(id%2){
      for(let j=0;j<5;j++){
        const a=.56+j*.113
        g.cyl(M.steel,a,.88,.09,.05,.106)
        g.cyl(j===2?M.ledBlue:M.teal,a,1.06,.09,.042,.28)
        g.cyl(M.brass,a,1.22,.09,.048,.045)
      }
    }else{
      g.cyl(M.gunmetal,.8,.865,0,.204,.085)
      g.cyl(M.nickel,.8,1.17,0,.028,.59)
      for(let k=0;k<4;k++)g.torus(k===2?M.ledBlue:M.copper,.8,1.08+k*.092,0,.164,.012,'y',28,6)
    }
    papers(g,.17,.821,.19,-.13)
    g.light(-.61,1.22,.23,[.32,.8,1],.049,.14)
  })
}

function modules(g){
  const names=['TARAS','ANALITYKA','ŁĄCZNIK','HYDROPONIKA','SYPIALNIA']
  for(const r of ROOMS)g.section(names[r.index],()=>g.at(r.x,0,r.z,[0,r.yaw,0],()=>{
    const d=r.length
    if(r.index!==2){
      g.box(M.gunmetal,0,-.078,0,4.06,.156,d)
      const n=Math.ceil(d/.65)
      for(let i=0;i<n;i++){
        const z=(i+.5)*d/n-d/2
        g.box(M.deck,0,-.009,z,3.98,.018,d/n-.009)
        for(const k of [-1,1]){
          g.box(M.steel,k*.89,.002,z,.082,.006,d/n-.012)
          g.box(M.mustard,k*.89,.006,z,.018,.004,.18)
        }
      }
    }
    g.box(M.bone,0,CEIL+.066,0,4.26,.132,d+.012)
    for(const k of [-1,1]){
      g.box(M.gunmetal,k*1.78,2.76,0,.38,.28,d)
      for(let j=0;j<4;j++)g.cyl(j===1?M.copper:M.pewter,k*(1.21+j*.088),2.79,0,.039,d,'z',10)
    }
    const n=Math.ceil(d/1.82)
    for(let i=0;i<n;i++){
      const z=(i+.5)*d/n-d/2
      g.box(M.sage,0,2.865,z,2.27,.1,d/n-.023,.019)
      for(const k of [-1,1]){
        g.box(M.charcoal,k*.84,2.775,z,.22,.102,d/n-.24,.019)
        g.cyl(r.index===4?M.strip:M.stripCold,k*.84,2.716,z,.036,d/n-.31,'z')
        g.light(k*.84,2.58,z,r.index===4?[1,.72,.47]:[.78,.91,1],.31,.17)
      }
      for(let j=-4;j<=4;j++)g.box(M.gunmetal,j*.067,2.809,z,.036,.017,.52)
    }
  }))
  for(const {a,b,x,z,yaw} of PORTS)g.at(x,0,z,[0,yaw,0],()=>hatch(g,0,[names[a.index],names[b.index]]))
  for(const [x,z,yaw,w,half] of windows)g.at(x,1.51,z,[0,yaw,0],()=>windowPane(g,w,1.72,.24,[half+.025,half+.025,1.52,1.43]))
  for(const [x,z,yaw,d] of [[-2.03,2.725,PI/2,5.45],[2.03,1.505,-PI/2,7.89],[8.41,-2.44,PI,12.76],[14.79,-4.47,-PI/2,4.06]]){
    g.at(x,0,z,[0,yaw,0],()=>{
      g.box(M.sage,0,1.46,-.06,d+.04,2.92,.12)
      const n=Math.ceil(d/.77)
      for(let i=0;i<n;i++){
        const a=(i+.5)*d/n-d/2
        g.box(M.ivory,a,1.55,.032,d/n-.02,1.99,.062,.025)
        g.box(M.pewter,a,.27,.036,d/n-.018,.49,.08,.012)
        for(const k of [-1,1])screw(g,a+k*.27,2.46,.067,.014,M.steel)
      }
      g.box(M.teal,0,2.32,.075,d,.116,.031)
    })
  }
  quarters(g)
  bench(g,-1.59,2.3,PI/2,0)
  bench(g,1.59,2.3,-PI/2,1)
  bench(g,-1.59,-3.3,PI/2,2)
  bench(g,1.59,-1.78,-PI/2,3)
  bench(g,5.51,-2.88,PI,4)
  bench(g,10.48,-2.88,PI,5)
  bench(g,12.2,-6.06,0,6)
  g.at(10.49,0,-3.71,()=>stool(g))
  g.at(14.32,0,-4.72,[0,-PI/2,0],()=>{
    g.box(M.teal,0,1.14,-.24,2.04,2.28,.45)
    for(let i=0;i<4;i++)g.at((i-1.5)*.505,1.14,0,()=>locker(g,.5,2.06,i%2?M.sage:M.bone,'0'+(i+1)))
  })
  for(const k of [-1,1])g.at(k*1.48,0,-8.6,[0,-k*PI/2,0],()=>{
    desk(g,1.92,.78,.65)
    for(const i of [-1,0,1])g.at(i*.59,1.01,0,()=>terminal(g,.561,i+2))
    g.at(0,.801,.21,()=>keyboard(g))
    thermos(g,-.71,.794,.21)
  })
}
