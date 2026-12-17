import {PI,H,TAU} from './forge.js'
import {both,around,circle,screw,fasten,handle,wireLoom,louvres} from './metal.js'
import {lampDot,knob,toggle} from './instruments.js'
import {colony} from './specimen.js'
import * as M from './materials.js'
const {cos,sin}=Math
const black=M.mat(0x17302e,.24,.416)
const glow=M.silk(0x72fdef,2.38)
const etch=M.mat(0xd0ece7,.53,.26)

function flange(g,top){
  const k=top?-1:1
  const y=top?2.301:.458
  g.at(0,y,0,[top?PI:0,0,0],()=>{
    for(const [m,r,h,b] of [
      [M.gunmetal,.602,.062,-.164],[M.red,.587,.013,-.135],
      [M.pewter,.577,.041,-.112],[M.ivory,.582,.091,-.064],
      [M.steel,.557,.022,-.009],[M.brass,.54,.009,.007],
      [M.rubber,.524,.029,.026],[M.nickel,.509,.019,.049]]){
      g.cyl(m,0,b,0,r,h,'y',80)
    }
    g.at(0,.061,0,[-H,0,0],()=>{
      circle(g,M.darkBronze,0,0,0,.436,.49,.038,.004,72)
      circle(g,glow,0,0,.012,.416,.434,.019,.003,72)
      circle(g,black,0,0,0,.022,.415,.013,.004,72)
      for(let j=0;j<3;j++)circle(g,M.pewter,0,0,.01,.222+.052*j,.231+.052*j,.011,.002,48)
      around(g,.478,32,()=>screw(g,0,0,.021,.009,M.steel,false))
    })
    for(let i=0;i<24;i++)g.at(0,0,0,[0,TAU*(i+.5)/24,0],()=>{
      g.cyl(M.darkBronze,0,-.076,.58,.009,.024,'z',6)
      if(i%3===0){
        g.box(M.charcoal,0,-.074,.588,.061,.132,.029,.007)
        g.box(M.steel,0,-.05,.607,.049,.097,.022,.005)
        g.cyl(M.brass,0,-.046,.611,.013,.034,'z',8)
        g.box(M.orange,0,-.103,.616,.039,.025,.007)
      }
    })
  })
  // Area sources inside the transparent medium, independently switchable.
  g.light(0,y+.106*k,0,[.052,.896,1],.094,.254,1)
}
function plinth(g){
  g.at(0,.006,0,[-H,0,0],()=>{
    circle(g,M.gunmetal,0,0,0,.592,.727,.012,.002,72)
    circle(g,M.copper,0,0,.006,.711,.719,.007,.001,80)
    around(g,.662,32,(i)=>{
      if(i%4===0){
        g.cyl(M.black,0,0,.009,.028,.007,'z',14)
        screw(g,0,0,.014,.017,M.nickel)
        g.box(M.mustard,.105,0,.001,.038,.014,.003)
      }else{
        for(let j=-1;j<2;j++)g.box(M.black,.009,.027*j,.006,.062,.015,.006,.002)
      }
    })
  })
  g.cyl(M.black,0,.032,0,.629,.064,'y',64)
  g.cyl(M.steel,0,.087,0,.612,.057,'y',64,.593)
  g.cyl(black,0,.194,0,.582,.171,'y',64)
  g.cyl(M.copper,0,.11,0,.594,.012,'y',64)
  for(let i=0;i<32;i++)g.at(0,0,0,[0,i*TAU/32,0],()=>{
    if(i%16>2&&i%16<14){
      g.box(M.slate,0,.188,.579,.105,.139,.016,.005)
      for(let j=-1;j<2;j++)g.box(M.rubber,j*.024,.187,.589,.012,.092,.008,.003)
    }
  })
  for(const k of both)g.at(0,.201,.589*k,[0,k===1?0:PI,0],()=>{
    g.box(M.ivory,0,0,0,.491,.154,.064,.016)
    g.box(M.charcoal,0,0,.035,.462,.132,.013,.005)
    g.text(M.white,-.041,.008,.044,.282,.088,'P – 07   /   LAGUNA','black')
    g.box(M.charcoal,-.021,.096,.041,.341,.036,.083,.01)
    g.box(M.stripCold,-.022,.076,.064,.262,.011,.026,.004)
    g.light(-.022,.06,.082,[.53,.975,.876],.0032,.041)
    for(let j=0;j<5;j++)lampDot(g,.139+.016*j,.008,.044,j===2?M.ledAmber:M.ledGreen,.0047)
    fasten(g,.478,.133,.045,.006)
  })
  g.cyl(M.navy,0,2.564,0,.527,.211,'y',64,.442)
  g.cyl(M.bone,0,2.678,0,.457,.043,'y',64)
  g.cyl(M.charcoal,0,2.751,0,.416,.134,'y',64)
  g.cyl(M.putty,0,2.831,0,.603,.078,'y',64,.656)
  g.cyl(M.ash,0,2.879,0,.696,.045,'y',64)
  for(let i=0;i<18;i++)g.at(0,0,0,[0,i*TAU/18,0],()=>{
    g.box(M.pewter,0,2.74,.412,.089,.111,.025,.007)
    g.cyl(M.gunmetal,0,2.755,.431,.023,.021,'z',8)
    if(i%3===0)g.tube(M.black,[[0,2.713,.423],[0,2.675,.548],[.051,2.533,.558],[.028,2.486,.412]],.021,12)
  })
}
function manifold(g,k) {
  g.at(k*.566,0,-.086,[0,k*1.704,0],()=>{
    g.box(M.gunmetal,0,1.399,0,.174,2.209,.09,.019)
    g.box(M.ivory,.014,1.399,.047,.155,2.156,.044,.013)
    for(const j of both){
      g.cyl(M.steel,j*.093,1.421,.032,.018,2.01,'y',14)
      g.cyl(j<0?M.copper:M.black,j*.055,1.42,.09,.011,1.999,'y',10)
    }
    for(let j=0;j<6;j++){
      const y=.409+j*.38
      g.box(M.slate,.003,y,.071,.251,.07,.067,.012)
      g.cyl(M.nickel,0,y,.098,.017,.024,'z',6)
    }
    g.at(0,1.339,.117,()=>{
      g.box(M.gunmetal,0,0,0,.211,.348,.096,.014)
      g.box(M.putty,0,0,.052,.207,.332,.026,.008)
      fasten(g,.205,.324,.067)
      g.text(M.white,0,.116,.067,.141,.032,'REGULATOR','red')
      for(let j=0;j<6;j++)lampDot(g,-.055+.022*j,.061,.069,j<4?M.ledGreen:M.unlit)
      knob(g,-.048,-.008,.066,.029)
      toggle(g,.045,-.012,.067,M.vermilion)
      louvres(g,M.ash,.005,-.098,.072,.118,.053,5)
    })
    g.tube(M.rust,[[0,1.181,.119],[0,1.093,.165],[.086,1.044,.194],[.098,.88,.183],[.056,.839,.111],[0,.805,.071]],.009,27)
  })
  for(let i=0;i<3;i++){
    const x=(.339+i*.064)*k
    g.cyl(M.pewter,x,2.472,-.181,.047,.13,'y',12)
    g.tube([M.black,M.copper,M.gunmetal][i],[[x,2.468,-.181],[x,2.572,-.192],
      [k*(.56+.047*i),2.671,-.228],[k*(.833+.036*i),2.693,-.319],
      [k*(1.015+.05*i),2.755,-.588],[k*(1.057+.058*i),2.827,-1.323]],.026+i*.004,27,9)
  }
  wireLoom(g,[[k*.381,2.458,.294],[k*.549,2.594,.311],[k*.778,2.528,.409],
    [k*.994,2.569,.441],[k*1.19,2.758,.224]],4,.008,[M.black,M.brass,M.black,M.steel],'z')
}
function scale(g){
  // Tangent markings around the front and back of the sight glass.
  for(const side of [0,PI]){
    g.at(0,0,0,[0,side-.744,0],()=>{
      for(let j=0;j<=60;j++){
        const w=j%10===0?.033:j%5===0?.022:.011
        const y=.629+j*.025
        g.box(etch,-.016+w*.5,y,.4864,w,.0019,.001)
        if(j%10===0)g.at(0,y,0,[0,-.089,0],()=>{
          g.text(M.white,0,0,.4875,.037,.016,String(100+j*15),'sage')
        })
      }
    })
    g.at(0,1.94,0,[0,side+.817,0],()=>{
      g.text(M.white,0,0,.489,.108,.043,'07  /  L','sage')
      g.text(M.white,0,-.036,.488,.087,.019,'M  •  21','black')
    })
  }
}
export function vat(g,z){
  g.at(0,0,z,()=>{
    g.section('Kolumna • kołnierze',()=>{
      plinth(g)
      flange(g,false);flange(g,true)
      for(const k of both)manifold(g,k)
      g.post(0,0,.631)
      for(const k of both)g.block(k*.62,-.09,.316,.242)
    })
    g.section('Podziałka kolumny',()=>scale(g))
    g.optical(()=>{
      const body=M.clearGlass(.486,0x33e9d8,.84)
      g.cyl(body,0,1.376,0,.486,1.829,'y',112,.486,true)
      g.torus(M.clearGlass(.022),0,2.172,0,.473,.009,'y',96,8)
      g.torus(M.clearGlass(.022),0,.543,0,.48,.006,'y',96,8)
    })
    g.section('Wstężnica • cztery okazy',()=>colony(g),{colony:true})
    g.bubbleColumn(.549,2.174,.444,615,glow)
    for(const k of both){
      g.at(.298*k,0,-.182,()=>g.bubbleColumn(.571,2.166,.045,126,glow))
      g.light(k*.346,1.354,-.177,[.047,1,.892],.078,.25,1)
    }
  })
}
