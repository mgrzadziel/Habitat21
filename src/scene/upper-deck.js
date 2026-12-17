import {PI} from './forge.js'
import {screw} from './metal.js'
import {CEIL} from './plan.js'
import {RAIL,STAIRS,UPPER,stairLeft,stairRight} from './upper-plan.js'
import * as M from './materials.js'

function rail(g,x0,z0,y0,x1,z1,y1,h){
  const n=Math.ceil(Math.hypot(x1-x0,z1-z0)/.53)
  for(let i=0;i<=n;i++){
    const t=i/n,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t,y=y0+(y1-y0)*t
    g.cyl(M.gunmetal,x,y+h/2,z,RAIL/2,h,'y',10)
    g.box(M.charcoal,x,y+.012,z,.084,.025,.084,.009)
  }
  g.rod(M.mustard,[x0,y0+h,z0],[x1,y1+h,z1],RAIL/2,12)
  g.rod(M.gunmetal,[x0,y0+h*.46,z0],[x1,y1+h*.46,z1],.015,10)
}

function stairs(g){
  const {x,w,z0,z1,steps}=STAIRS
  const run=z1-z0,going=run/steps,rise=UPPER.y/steps
  for(let i=0;i<steps;i++){
    const y=(i+1)*rise,z=z0+(i+.5)*going
    g.box(M.gunmetal,x,y-.057,z,w,.114,going+.012,.01)
    g.box(M.rubber,x,y-.008,z,w-.116,.016,going-.016,.004)
    g.box(M.mustard,x,y-.016,z-going*.49,w-.035,.032,.026,.004)
    for(const k of [-1,1]){
      g.cyl(M.pewter,x+k*(w/2-.053),y-.006,z,.013,.012,'y',8)
      g.box(M.charcoal,x+k*(w/2-.03),y-.137,z,.06,.22,going+.009)
    }
  }
  for(const a of [stairLeft,stairRight]){
    g.rod(M.pewter,[a,.09,z0],[a,UPPER.y-.18,z1],.05,10)
    rail(g,a,z0,.13,a,z1,UPPER.y,.84)
    g.block(a,(z0+z1)/2,RAIL,run)
  }
  g.box(M.charcoal,x,CEIL/2,z1-.05,w,CEIL,.10,.01)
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
  const {x0,x1,z0,z1,y,clearance}=UPPER,w=x1-x0,d=z1-z0,z=(z0+z1)/2
  floorPanel(g,x0,x1,z0,STAIRS.z0)
  floorPanel(g,x0,x1,STAIRS.z1,z1)
  floorPanel(g,x0,stairLeft,STAIRS.z0,STAIRS.z1)
  floorPanel(g,stairRight,x1,STAIRS.z0,STAIRS.z1)
  for(const x of [stairLeft,stairRight])rail(g,x,STAIRS.z0,y,x,STAIRS.z1,y,.94)
  rail(g,stairLeft,STAIRS.z0,y,stairRight,STAIRS.z0,y,.94)
  g.box(M.bone,0,y+clearance+.06,z,w+.2,.12,d+.19,.026)
  for(const x of [x0-.06,x1+.06]){
    g.box(M.sage,x,y+clearance/2,z,.12,clearance,d,.015)
    g.box(M.gunmetal,x*.986,y+.117,z,.062,.234,d)
    g.box(M.bone,x*.985,y+1.14,z,.06,.08,d-.08,.008)
    for(let i=0;i<6;i++)g.box(M.putty,x*.986,y+1.73,z0+(i+.5)*d/6,.066,.75,d/6-.035,.021)
  }
  for(const zz of [z0-.06,z1+.06]){
    g.box(M.putty,0,y+clearance/2,zz,w+.24,clearance,.12,.02)
    g.box(M.gunmetal,0,y+.115,zz,w,.23,.162)
  }
  g.at(0,y+1.58,z1-.001,[0,PI,0],()=>{
    g.box(M.gunmetal,0,0,0,1.48,.37,.056,.025)
    g.text(M.white,0,0,.03,1.22,.19,'GÓRNY  POKŁAD','black')
  })
  for(const zz of [z0+.61,z,z1-.55]){
    g.box(M.gunmetal,0,y+clearance-.042,zz,3.43,.084,.25,.02)
    g.cyl(M.stripCold,0,y+clearance-.095,zz,.021,2.96,'x',14)
    for(const x of [-.97,.97])g.light(x,y+clearance-.19,zz,[.78,.91,1],.146,.117)
  }
}
