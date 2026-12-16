import {PI,TAU,H,V} from './forge.js'
import {both,handle,screw,fasten,around,circle,louvres,wireLoom} from './metal.js'
import {dial,terminal,screen,unit,rack,keyboard,knob,button,lampDot,toggle} from './instruments.js'
import {desk,print,mug,papers,book,thermos,cans,pens,locker,drawers,caseBox,pouch,lamp} from './props.js'
import {FRONT,LAB,SIDE} from './plan.js'
import {hanging} from './lab.js'
import * as M from './materials.js'
const mid=(FRONT+LAB)/2
// A rounded upholstered volume, with tension wrinkles modelled in the surface.
export function cushion(g,m,w,h,d,r,flutes=0) {
  const size=V(w*.5,h*.5,d*.5)
  const inner=V(w*.5-r,h*.5-r,d*.5-r)
  const phase=g.random(0,6.28)
  for(const [a,b,c,sgn] of [[0,1,2,1],[0,1,2,-1],[2,0,1,1],[2,0,1,-1],[1,2,0,1],[1,2,0,-1]]){
    const steps=i=>Math.max(7,Math.ceil(size.getComponent(i)*(i===0?78:45)))
    g.grid(m,steps(a),steps(b),(u,v)=>{
      const p=V().setComponent(c,size.getComponent(c)*sgn).setComponent(a,(u*2-1)*size.getComponent(a)).setComponent(b,(v*2-1)*size.getComponent(b))
      const q=p.clone().clamp(inner.clone().negate(),inner)
      const n=p.clone().sub(q).normalize()
      const i=1-(2*u-1)**2,j=1-(2*v-1)**2
      const wrinkle=.0018*Math.sin(u*48+v*7+phase)*Math.cos(v*20+u*5)*(1-i*j)*Math.min(i*j*6,1)
      let depth=.009*i*j+wrinkle
      if(flutes>0&&c===2&&sgn===-1){
        const t=u*flutes*PI,groove=.5+.5*Math.cos(t*2)
        depth-=.011*groove**5*Math.min(j*4,1)*Math.min(i*4,1)
        n.x+=.39*Math.sin(2*t)*groove**4*j
      }
      return [q.addScaledVector(n,r+depth),n.normalize()]
    },null,sgn===-1)
  }
}
function chair(g){
  g.cyl(M.black,0,.03,0,.303,.054,'y',42)
  g.cyl(M.steel,0,.056,0,.271,.028,'y',42,.213)
  g.cyl(M.gunmetal,0,.087,0,.21,.057,'y',32,.122)
  g.cyl(M.nickel,0,.25,0,.065,.336,'y',24)
  for(let i=0;i<8;i++)g.cyl(M.black,0,.121+i*.018,0,.088,.015,'y',22,.091)
  g.at(0,.062,0,[-H,0,0],()=>around(g,.24,10,()=>screw(g,0,0,0,.012,M.gunmetal,false)))
  g.torus(M.nickel,0,.187,-.019,.299,.0125,'y',36,8)
  for(let i=0;i<4;i++)g.at(0,0,0,[0,H*i,0],()=>g.rod(M.pewter,[0,.169,0],[.302,.184,0],.011))
  g.box(M.charcoal,0,.398,0,.471,.106,.432,.032)
  g.box(M.darkHide,0,.459,-.017,.612,.074,.58,.033)
  g.at(0,.51,-.029,[.069,0,0],()=>cushion(g,M.saddle,.58,.14,.583,.059))
  for(const x of [-.268,.268]){
    g.tube(M.darkHide,[[x,.511,-.289],[x,.542,-.195],[x,.573,.171],[x,.566,.22]],.0062,12,6)
    g.rod(M.pewter,[x,.398,.147],[x,.951,.358],.023,12)
    g.cyl(M.gunmetal,x,.477,.194,.069,.083,'x',15)
    g.cyl(M.nickel,x*1.126,.477,.194,.036,.021,'x',12)
    g.rod(M.gunmetal,[x,.432,.094],[x*1.234,.717,.055],.026,10)
    g.box(M.pewter,x*1.235,.721,-.055,.084,.037,.409,.017)
    g.box(M.darkHide,x*1.235,.755,-.055,.097,.064,.43,.029)
    g.rod(M.steel,[x,.375,.023],[x*1.36,.355,.056],.009,8)
    g.cyl(M.black,x*1.406,.36,.056,.019,.082,'x',12)
  }
  g.at(0,.571,.214,[.207,0,0],()=>{
    g.at(0,.279,.043,()=>cushion(g,M.darkHide,.592,.624,.133,.056))
    g.at(0,.278,-.055,()=>cushion(g,M.saddle,.522,.571,.144,.049,7))
    for(const i of both){
      g.at(i*.253,.294,-.103,[0,.24*i,0],()=>cushion(g,M.leather,.094,.544,.146,.043))
      g.cyl(M.nickel,i*.138,.606,.016,.018,.213,'y',12)
      g.box(M.pewter,i*.138,.547,.096,.057,.032,.066,.007)
      g.box(M.charcoal,i*.22,.306,.113,.046,.452,.046,.015)
      for(let j=0;j<4;j++)screw(g,i*.22,.121+j*.127,.139,.009,M.steel)
      g.tube(M.leather,[[i*.271,.017,.089],[i*.282,.131,.091],[i*.283,.503,.091],[i*.27,.566,.092],[i*.159,.585,.093]],.005,19,6)
      const x=.136*i
      g.tube(M.black,[[x,.463,.106],[x,.599,.091],[x,.637,.018],[x,.619,-.094],[x,.557,-.163],[x+.038*i,.411,-.183],[x+.054*i,.124,-.151],[x+.091*i,.047,-.075]],.012,21,6)
      g.grid(M.webbing,3,14,(u,v)=>[V(x+(u-.5)*.064+.079*(1-v)*i,.096+.513*v,-.148-.03*Math.sin(v*PI)),V(0,0,-1)],null,true)
      g.box(M.gunmetal,x+.058*i,.243,-.179,.083,.061,.021,.005)
    }
    g.at(0,.701,.012,()=>cushion(g,M.saddle,.406,.202,.191,.064,3))
    g.box(M.slate,0,.322,.111,.392,.332,.031,.023)
    g.box(M.gunmetal,0,.323,.127,.372,.315,.019,.009)
    g.box(M.leather,0,.325,.141,.327,.282,.018,.008)
    g.text(M.white,0,.419,.152,.173,.038,'PILOT    /    01','black')
    g.at(0,.266,.156,[0,0,-.015],()=>pouch(g,.288,.139,.079,M.webbing,''))
    handle(g,0,.509,.105,.214,.073,.013,M.nickel)
  })
}
function autopilot(g) {
  // Inclined equipment shelf, independently fastened bays and wrist rest.
  g.box(M.charcoal,0,.899,-.061,2.496,.329,.451,.026)
  g.box(M.slate,0,.842,.091,2.487,.182,.431,.027)
  g.box(M.darkHide,0,.851,.398,2.551,.077,.094,.038)
  g.at(0,1.017,.134,[-.591,0,0],()=>{
    g.box(M.sand,0,0,-.021,2.529,.468,.088,.024)
    g.at(0,0,.041,()=>unit(g,0,0,0,.601,.426,'screen','NAWIGACJA   /   K-1',M.charcoal,0))
    g.at(-.588,0,.041,()=>unit(g,0,0,0,.551,.426,'screen','CENTROWANIE',M.charcoal,3))
    g.at(.588,0,.041,()=>unit(g,0,0,0,.551,.426,'screen','STAN    /    MODUŁY',M.charcoal,2))
    for(const i of both){
      const x=1.054*i
      g.box(M.basalt,x,0,.044,.357,.419,.039,.006)
      dial(g,x-.083,.081,.064,.077,i<0?3:2)
      dial(g,x+.083,.081,.064,.077,i<0?1:9)
      for(let j=0;j<5;j++){
        const s=x+(j-2)*.061
        const color=j%3===0?M.red:M.black
        toggle(g,s,-.102,.067,color,j%3===1)
        lampDot(g,s,-.049,.066,j%3===0?M.ledAmber:M.unlit)
        g.text(M.ivory,s,-.168,.068,.047,.015,'P-'+(j+4),'black')
      }
      g.text(M.white,x,.181,.068,.221,.021,i<0?'PUŁAP  /  METRY':'ODCHYLENIE','black')
    }
    for(const k of both)handle(g,.878*k,.014,.026,.284,.081,.013,M.steel,true)
  })
  g.at(0,.855,.317,[-1.331,0,0],()=>{
    g.box(M.basalt,0,0,.001,2.46,.207,.047,.009)
    for(const i of both){
      unit(g,i*.488,0,.029,.438,.181,i===1?'row':'toggle',i===1?'SERWO':'KONTROLA',M.charcoal)
      unit(g,i*.957,0,.028,.441,.177,i===1?'radio':'graph',i===1?'ANTENA   02':'MOC',M.slate)
    }
    for(let i=0;i<9;i++)for(let j=0;j<3;j++){
      const mat=[M.bone,M.ash,M.ash,M.ivory,M.black,M.charcoal,M.ash,M.pewter,M.red][i]
      button(g,(i-4)*.048,(j-1)*.051,.028,.038,.037,mat)
    }
  })
}
function consoleDeck(g) {
  g.at(0,0,FRONT+.681,()=>{
    desk(g,2.634,.802,.899,M.sand)
    for(const i of both)g.at(i*.916,.071,-.011,()=>{
      g.box(M.oat,0,.313,0,.54,.633,.724,.025)
      g.box(M.bone,0,.314,.344,.521,.627,.044,.01)
      louvres(g,M.ash,0,.382,.372,.417,.289,18)
      g.text(M.white,0,.164,.371,.211,.052,i<0?'KANAŁ  A':'KANAŁ  B','red')
      g.rod(M.black,[0,0,.365],[0,.089,.382],.023,10)
    })
    autopilot(g)
    g.tube(M.rubber,[[-.622,.417,-.27],[-.374,.352,-.235],[-.144,.103,-.183],[.164,.123,-.141],[.494,.529,-.288],[.663,.64,-.336]],.025,22,10)
    for(const k of both){
      g.box(M.gunmetal,k*.204,.122,.105,.179,.235,.224,.017)
      g.at(k*.204,.19,.237,[-.594,0,0],()=>{
        g.box(M.pewter,0,0,0,.174,.241,.029,.009)
        for(let i=-2;i<=2;i++)g.box(M.black,0,i*.042,.017,.13,.017,.01,.004)
      })
    }
  })
  for(const k of both){
    g.at(1.48*k,0,FRONT+.68,[0,-.285*k,0],()=>{
      g.box(M.gunmetal,0,.562,0,.476,1.074,.744,.026)
      g.box(M.bone,0,.624,.364,.453,.891,.049,.015)
      louvres(g,M.sage,0,.636,.392,.357,.376,16)
      g.at(0,1.306,.137,[-.221,0,0],()=>{
        g.box(M.bone,0,0,-.188,.497,.534,.433,.026)
        unit(g,0,.103,.038,.463,.287,'dial','TRYM     /     OŚ '+(k<0?'X':'Y'),M.slate,k<0?1:3)
        unit(g,0,-.13,.038,.463,.169,'toggle','ZASILANIE',M.putty)
      })
      g.block(0,.062,.609,.927)
      for(let i=0;i<3;i++){
        const x=i*.042
        const pts=[[x,1.527,.044],[x+.011,1.721,.081],[x+.024,1.922,.116],[x-.027,2.199,.045],[x-.154*k,2.30,-.138],[x-.231*k,2.417,-.368]]
        g.tube([M.black,M.ash,M.cream][i],pts,.014,21,8)
      }
    })
  }
}
function starboard(g) {
  g.at(SIDE,0,mid,[0,-H,0],()=>{
    g.at(-1.154,.218,.532,()=>{
      rack(g,.829,[
        [.172,'vent','REC   /  A',M.ash],
        [.42,'screen','ORIENTACJA',M.olive,6],
        [.182,'graph','BAT.  1/2',M.slate],
        [.213,'dial','TEMPERATURA / °C',M.bone,3],
        [.235,'patch','SYNCHRONIZACJA',M.sage],
        [.154,'row','ZAWORY',M.slate],
        [.388,'blank','FILTR    03',M.ash]
      ])
      g.block(0,-.211,.842,.568)
    })
    g.at(-.217,0,.638,()=>{
      desk(g,1.011,.854,.73,M.bone)
      g.at(-.251,.002,.033,()=>drawers(g,.412,.759,.647,M.putty,2))
      g.at(.122,1.117,-.061,[-.068,-.129,0],()=>terminal(g,.608,9,M.bone))
      g.at(.053,.859,.232,[0,.05,0],()=>keyboard(g,.421,M.slate,M.rubber))
      papers(g,-.286,.855,.051,-.144,.142,4,8)
      print(g,-.036,1.102,.044,.113,.117,12,.107)
      g.at(-.109,1.682,-.334,[0,0,.114],()=>print(g,0,0,0,.438,.331,7))
      g.at(.267,1.744,-.365,[0,0,-.073],()=>print(g,0,0,0,.187,.246,10))
      g.box(M.bone,0,1.507,-.439,1.057,1.597,.146,.01)
      g.box(M.sage,0,1.965,-.221,1.028,.051,.502,.006)
      g.at(-.211,2.164,-.315,()=>pouch(g,.461,.269,.23,M.moss,'KASETY'))
      g.at(.229,2.154,-.355,()=>pouch(g,.29,.23,.218,M.redBag,'MED'))
    })
    g.at(1.024,.228,.485,()=>{
      rack(g,1.257,[
        [.244,'tune','DOSTRAJANIE  /  08',M.ash],
        [.249,'dial','CIŚNIENIE   /   POWIETRZE',M.ivory,5],
        [.212,'toggle','OBSŁUGA  /  01—10',M.sage]
      ])
      for(const i of both)g.at(i*.313,1.308,-.03,()=>{
        g.box(M.gunmetal,0,0,-.138,.629,1.127,.329,.024)
        locker(g,.597,1.095,i===1?M.putty:M.bone,i===1?'24':'25')
      })
      g.at(-.24,1.387,.084,()=>pouch(g,.424,.482,.207,M.canvas,'LIOH   /  04'))
      g.at(.277,1.321,.037,()=>{
        print(g,0,.139,.024,.272,.31,5,.048)
        print(g,.029,-.19,.027,.29,.226,15,-.063)
      })
      g.block(0,-.121,1.284,.714)
      caseBox(g,.302,-.223,.313,.526,.379,.457,M.pine,.023)
      g.block(.302,.318,.568,.467)
    })
    wireLoom(g,[[1.642,.436,.33],[1.619,1.436,.454],[1.571,2.002,.503],[1.506,2.228,.433],[1.407,2.389,.388],[.37,2.421,.441],[-.037,2.511,.491]],5,.012)
  })
}
function port(g) {
  g.at(-SIDE,0,mid,[0,H,0],()=>{
    g.box(M.oat,0,.39,.146,2.914,.497,.207,.019)
    for(let i=0;i<4;i++)g.at((i-1.5)*.711,.427,.25,()=>{
      if(i===1||i===2)louvres(g,M.ash,0,0,.006,.537,.221,12)
      else unit(g,0,0,0,.61,.263,i===0?'dial':'patch',i===0?'SIŁOWNIKI':'PNEUMATYKA',M.putty,i+4)
    })
    g.box(M.pewter,0,.661,.146,2.92,.057,.362,.014)
    g.cyl(M.bone,0,.778,.426,.024,2.715,'x',16)
    for(const i of [-1,0,1])g.box(M.gunmetal,i*1.313,.719,.354,.047,.151,.202,.008)
    for(let i=0;i<4;i++)g.cyl(M.mustard,.88+i*.038,.778,.426,.0248,.014,'x',12)
    g.block(0,.216,2.846,.431)
    g.at(-1.659,1.249,.243,()=>{
      g.box(M.ivory,0,0,0,.387,1.889,.32,.022)
      g.box(M.basalt,0,.238,.163,.311,.856,.016,.009)
      for(let i=0;i<3;i++)dial(g,0,.234+(i-1)*.228,.18,.092,i+4)
      g.at(.022,-.503,.17,()=>pouch(g,.343,.468,.214,M.orangeBag,'S-01'))
      g.block(0,.096,.464,.579)
    })
    g.at(1.415,.669,.416,[-.235,-.537,0],()=>unit(g,0,0,0,.364,.329,'toggle','PRZYSŁONA',M.bone))
  })
}
function overhead(g) {
  g.at(0,2.399,-9.957,[.363,0,0],()=>{
    g.box(M.charcoal,0,0,-.136,1.754,.339,.391,.024)
    g.box(M.bone,0,-.006,.032,1.697,.297,.107,.026)
    unit(g,-.531,0,.094,.52,.264,'dial','WYSOKOŚĆ',M.slate,2)
    unit(g,0,0,.094,.528,.261,'graph','PRZEPŁYW',M.charcoal)
    unit(g,.531,0,.094,.52,.264,'toggle','MODUŁ     K',M.ash)
    for(const k of both) {
      g.box(M.pewter,k*.737,.237,-.143,.127,.473,.161,.021)
      g.tube(M.black,[[k*.799,.053,-.122],[k*.89,.021,-.088],[k*.999,-.094,-.074],[k*1.107,-.113,-.267],[k*1.179,.016,-.417],[k*1.224,.12,-.436]],.028,21,8)
    }
  })
  hanging(g,1.169,1.948,-9.202,.464,7,M.slate,-.536,.866)
  wireLoom(g,[[-.331,2.531,-10.193],[-.34,2.615,-9.614],[-.549,2.773,-9.441],[-.668,2.482,-8.941],[-.867,2.488,-8.439],[-1.152,2.693,-8.193],[-1.223,2.678,-7.172],[-1.361,2.141,-6.733]],5,.012)
  g.at(0,2.783,-7.873,[H,0,0],()=>{
    g.box(M.sage,0,0,0,1.47,.734,.173,.031)
    for(const i of both) {
      g.at(i*.353,0,.087,()=>pouch(g,.623,.618,.161,i===1?M.canvas:M.webbing,i===1?'ZAPAS':'R–02'))
    }
  })
}
export function bridge(g) {
  g.section('Fotel nawigatora',()=>{
    g.at(.321,0,-9.121,[0,.419,0],()=>chair(g))
    g.block(.36,-9.092,.86,.848)
  })
  g.section('Pulpit nawigacyjny',()=>consoleDeck(g))
  g.section('Nawigacja',()=>starboard(g))
  g.section('Obserwacja',()=>port(g))
  g.section('Panel górny',()=>overhead(g))
}
