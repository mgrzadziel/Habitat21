
import {both,around,circle} from './metal.js'
import * as M from './materials.js'

// The wing sits below the sight line from the laboratory. Its nearest struts
// are deliberately visible in front of the much more distant cloud layer.
function boom(g) {
  const size=1.148
  for(let i=0;i<5;i++){
    const a=-i*size,b=a-size
    for(const k of both) {
      for(const j of both){
        const y=k*.181,z=j*.182
        g.rod(M.ivory,[a,y,z],[b,y,z],.029,9)
        g.cyl(M.pewter,a,y,z,.044,.143,'x',9)
        g.rod(M.steel,[a,y,z],[b,0,z],.011)
        g.rod(M.bone,[a,y,z],[b,y,0],.014)
      }
      g.rod(M.bone,[a,-.185,k*.182],[a,.185,k*.182],.018)
      g.rod(M.putty,[a,k*.181,-.18],[a,k*.181,.18],.018)
    }
    g.box(i===2?M.brass:M.sand,a-.22,0,0,.423,.271,.266,.016,null,{step:.12})
    g.cyl(M.black,a-.579,0,0,.078,.764,'x',9)
    g.tube(M.rust,[[a,-.025,.17],[a-.32,-.04,.175],[a-.72,.025,.17],[b,-.025,.17]],.012)
    if(i===2||i===4){
      g.box(M.charcoal,a-.31,.18,.01,.593,.187,.412,.009,null,{step:.09})
      g.box(M.brass,a-.31,.311,0,.562,.131,.389,.021,null,{step:.09})
      g.box(M.ivory,a-.31,.416,0,.477,.121,.34,.021,null,{step:.09})
      g.cyl(M.nickel,a-.31,.589,0,.026,.316,'y',10)
      g.cyl(i===2?M.ledAmber:M.red,a-.31,.76,0,.031,.053,'y',10)
    }
  }
  g.cyl(M.white,-5.684,0,0,.373,.675,'x',24)
  for(const s of both) {
    g.cyl(M.darkBronze,-5.694+s*.258,0,0,.391,.078,'x',24)
    g.cyl(M.gunmetal,-5.694+s*.379,0,0,.294,.158,'x',24)
  }
  for(const a of [-.63,0,.63])g.at(-5.71,0,0,[a,0,0],()=>g.box(M.brass,0,.385,0,.36,.065,.187,.008))
}
function panels(g){
  for(const k of both){
    const W=2.226
    for(let i=0;i<5;i++) {
      const x=-1.393-i*2.35
      g.at(x,0,k*1.286,()=>{
        g.box(M.solar,0,0,0,W,.054,2.104,.004,null,{step:.27})
        for(const j of both) {
          g.box(M.brass,0,0,j*1.067,2.272,.062,.032,0,null,{step:.18})
          g.box(M.pewter,j*1.13,0,0,.029,.065,2.171,0,null,{step:.18})
          for(let q=-1;q<=1;q++){
            g.box(M.ivory,j*1.182,0,q*.982,.141,.082,.138,.006)
            g.cyl(M.copper,j*1.182,0,q*.982,.053,.182,'z',8)
          }
          g.box(M.nickel,j*.566,.031,0,.009,.01,2.094,0,null,{step:.2})
        }
        g.box(M.brass,0,.031,0,2.253,.011,.015,0,null,{step:.2})
        g.box(M.nickel,0,.032,0,.017,.013,2.105,0,null,{step:.2})
        g.cyl(M.bone,0,0,-k*1.287,.074,2.391,'x',10)
        g.cyl(M.darkBronze,0,0,-k*1.291,.112,.181,'x',12)
        for(const j of both)g.rod(M.steel,[.03,0,-k*1.287],[j*1.098,0,-k*1.055],.017,6)
      })
    }
  }
}
function navigation(g) {
  // Stabilised S-band feed and foil-wrapped receiver on the starboard spar.
  for(const s of both) {
    g.rod(M.bone,[s*.18,.17,.1],[s*.18,.17,-4.73],.042,10)
    g.rod(M.steel,[s*.18,.17,.1],[s*.18,-.171,-4.73],.033,10)
    for(let i=0;i<5;i++){
      const z=-(i+.1)*.92
      g.rod(M.white,[-.18,.17,z],[.18,.17,z],.037)
      g.rod(M.putty,[s*.18,.174,z],[0,.17,z-.92],.017)
      g.cyl(M.brass,s*.18,.17,z,.058,.137,'z',10)
    }
  }
  g.box(M.ivory,0,0,-4.702,.642,.414,.739,.038,null,{step:.075})
  for(const s of both)g.box(M.brass,0,0,-4.71+s*.238,.666,.431,.078,.015)
  g.cyl(M.gunmetal,0,.362,-4.714,.111,.331,'y')
  g.cyl(M.bone,0,.468,-4.714,.144,.171,'y')
  g.at(-.047,.606,-4.714,[-.78,-1.088,.12],()=>{
    g.cyl(M.brass,0,0,.017,.22,.209,'z',24)
    g.cyl(M.gunmetal,0,0,.119,.149,.143,'z',24)
    g.revolve(M.white,0,0,.218,[[.064,-.048],[.19,-.023],[.318,.014],[.473,.094],[.476,.112],[.464,.122],[.319,.043],[.185,.009],[.064,.0]],48,'z')
    circle(g,M.pewter,0,0,.337,.465,.485,.018,.002,48)
    around(g,.427,3,()=>g.rod(M.darkBronze,[0,0,.308],[-.422,0,.639],.01))
    g.cyl(M.nickel,0,0,.601,.039,.127,'z',12)
  })
  g.rod(M.steel,[.229,.191,-4.87],[.274,1.158,-4.949],.016)
  g.ball(M.ledRed,.274,1.158,-4.949,.024)
}
export function exterior(g) {
  g.section('Wysięgnik',()=>g.at(-1.96,-.528,-.216,[0,-.073,-.123],()=>{
    boom(g)
    g.at(-6.1,0,0,[-.457,0,0],()=>panels(g))
  }))
  g.section('Antena',()=>g.at(1.947,-.102,-10.65,[.064,0,0],()=>navigation(g)))
}
