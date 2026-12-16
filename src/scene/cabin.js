import {PI,TAU,H,V} from './forge.js'
import {both,handle,screw,fasten,around,circle,louvres,wireLoom} from './metal.js'
import {terminal,screen,unit,rack,keyboard,knob,button,lampDot,toggle} from './instruments.js'
import {desk,print,mug,papers,book,thermos,cans,pens,locker,drawers,caseBox,pouch,lamp} from './props.js'
import {REAR,SIDE} from './plan.js'
import {cluster,pot,ivy} from './botany.js'
import {cushion} from './bridge.js'
import {hanging} from './lab.js'
import * as M from './materials.js'
const sin=Math.sin,cos=Math.cos,exp=Math.exp
function normalOf(fn,u,v){
  return fn(u+.0005,v).sub(fn(u-.0005,v)).cross(fn(u,v+.0005).sub(fn(u,v-.0005))).normalize()
}
function throwBlanket(g) {
  function sheet(s,t){
    const u=s+.029*sin(7*t+2*s)*s+.018*sin(19*t-3*s)*s
    const v=t+.025*sin(8*s)*t+.011*sin(21*s)*t
    const drape=Math.max(0,v-.822)
    const curl=.068*(1-exp(-drape*24))
    const crumple=.055*sin(14*u+1.6*sin(8*v))+ .026*sin(21*u-9*v+2*sin(9*v))
    const hem=exp(-((s-.946)**2)*1360)*.058+exp(-((s-.877)**2)*1101)*.025
    const ridge=.024*sin(29*u+9*v+1.54*sin(v*15+u*5))+.014*cos(40*v-17*u+2*sin(27*u))+.009*sin(73*u-29*v+sin(u*31+v*12))
    let y=.651+(.53+sin(u*2.9)*.397)*(.55*crumple+ridge)
    y+=.029*sin(v*3.1)+hem
    y+=.023*exp(-((u-.39)**2+(v-.41)**2)*18)
    y=.627+Math.log(1+exp((y-.627)*70))/70
    y-=drape*1.788-curl*.495
    y+=.011*sin(20*u)*v
    const z=.518-1.294*(v-drape+curl)-.082*sin(u*31)*drape-.144*drape*Math.sin(47*u+sin(u*24))
    return V(u*1.646-1.001,y,z)
  }
  g.grid(M.linen,112,68,(u,v)=>[sheet(u,v),normalOf(sheet,u,v)])
  g.grid(M.linen,88,10,(u,v)=>{
    const p=sheet(u,1)
    p.y-=.024*sin(v*PI)
    p.z+=.105*v
    return [p,V(0,-1,-1)]
  })
  for(const s of [0,1])g.grid(M.linen,10,68,(u,v)=>{
    const p=sheet(s,v)
    p.y-=.068*(1-u)
    p.x+=(s*2-1)*.025*sin(u*PI)
    p.z+=.122*(1-u)*Math.max(0,v-.837)*6
    return [p,V(s*2-1,0,0)]
  },null,s===1)
  const border=[]
  for(let i=0;i<88;i++)border.push(sheet(i/88,1).toArray())
  for(let i=0;i<60;i++)border.push(sheet(1,1-i/59).toArray())
  g.tube(M.canvas,border,.007,172,6)
  function shawl(u,v){
    const a=sheet(.036+u*.247,v)
    a.x+=.018*sin(v*9)+.008*cos(v*22)
    a.y+=.047+.01*cos(u*21+v*4)+.007*sin(v*23)
    a.z-=.024
    return a
  }
  g.grid(M.petrol,36,68,(u,v)=>[shawl(u,v),normalOf(shawl,u,v)])
  for(const s of [.079,.115,.896,.93]){
    g.grid(M.sand,1,65,(u,v)=>[shawl(s+u*.014,v).add(V(0,.002,-.001)),normalOf(shawl,s+u*.014,v)])
  }
  for(let i=0;i<28;i++){
    const a=shawl(i/28,1)
    g.rod(M.sand,a.toArray(),[a.x+g.random(-.01,.01),a.y-g.random(.036,.073),a.z-.008],.0025,5)
  }
}
function berth(g) {
  g.at(.136,0,4.296,()=>{
    g.box(M.charcoal,0,.172,.022,2.074,.271,.973,.024)
    g.box(M.bone,0,.25,0,2.134,.344,1.076,.027)
    g.box(M.gunmetal,0,.414,0,2.178,.066,1.117,.027)
    g.at(0,.497,0,()=>cushion(g,M.linen,2.056,.191,1.052,.078))
    g.at(0,.235,-.531,[0,PI,0],()=>{
      for(let j=0;j<3;j++) {
        const x=(j-1)*.692
        g.box(M.ash,x,0,.011,.688,.292,.034,.006)
        g.box(M.bone,x,0,.024,.669,.274,.028,.008)
        g.box(M.charcoal,x,.023,.042,.192,.066,.015,.006)
        g.box(M.pewter,x,.044,.058,.176,.024,.025,.004)
        g.text(M.white,x,-.06,.04,.109,.029,'K–'+(j+8),'red')
        for(const i of both)screw(g,x+i*.283,0,.039,.008,M.pewter)
      }
    })
    g.at(.765,.659,.084,[.057,-.083,.113],()=>cushion(g,M.linen,.493,.218,.736,.098))
    g.at(.891,.779,-.074,[.035,.059,.472],()=>cushion(g,M.canvas,.289,.148,.591,.069))
    g.at(.734,.796,.123,[.074,-.134,.237],()=>cushion(g,M.linen,.404,.173,.659,.076))
    throwBlanket(g)
    g.block(0,.136,2.315,1.627)
    // Keep the eye out of the planting trough and the narrow gap aft of the desk.
    for(const k of both)g.block(1.505*k,.369,.794,1.182)
    g.box(M.walnut,1.057,.565,0,.086,.688,1.079,.024)
    g.at(1.293,.284,-.112,[0,PI,0],()=>{
      g.box(M.putty,0,.107,0,.433,.565,.724,.015)
      handle(g,0,.137,.376,.21,.057,.013,M.nickel)
      book(g,.017,.409,.072,.258,.334,.058,M.navy,'KATALOG',-.19,7)
      book(g,.017,.469,.118,.181,.252,.038,M.sand,'KSIĘŻYC',.125,5)
      mug(g,-.058,.41,-.196,M.teal,.437)
      g.block(0,0,.476,.751)
    })
  })
  // Deep planter under the rear observation window.
  g.at(0,.735,5.098,()=>{
    g.box(M.pine,0,-.013,0,2.737,.292,.476,.026)
    g.box(M.bone,0,.021,-.228,2.709,.217,.078,.018)
    g.box(M.darkBronze,0,.121,0,2.617,.033,.356,.008)
    for(const i of both)g.box(M.teal,0,.145,i*.193,2.712,.038,.045,.009)
    for(let i=0;i<10;i++){
      const x=(i-4.5)*.268
      g.box(M.slate,x,.022,-.275,.039,.129,.03,.004)
      g.cyl(M.nickel,x,.052,-.293,.011,.013,'z',8)
      cluster(g,x,.135,g.random(-.066,.068),g.random(.272,.821),i===2||i===5||i===6||i===8,5)
    }
    ivy(g,-1.194,.229,-.227,.74,2)
    ivy(g,1.244,.216,-.231,.385,2)
  })
  g.at(0,1.068,5.336,[0,PI,0],()=>{
    for(const i of both) {
      g.box(M.pewter,1.632*i,.36,.117,.386,1.831,.194,.012)
      g.at(1.639*i,.512,.216,()=>unit(g,0,0,0,.316,.48,'dial','OBIEG',M.ivory,i===1?1:6))
      g.at(1.659*i,.023,.217,()=>unit(g,0,0,0,.32,.346,'vent','FILTER',M.putty))
    }
    g.box(M.gunmetal,0,1.561,.177,2.428,.128,.145,.024)
    g.cyl(M.stripCold,0,1.493,.158,.022,2.127,'x',14)
    for(const k of [-1,0,1])g.light(k*.71,1.416,.24,[.86,1.,.79],.115,.177)
    for(let i=0;i<3;i++)g.tube(i===1?M.ash:M.rust,[[-1.88+i*.044,.467,.247],[-1.817+i*.034,.972,.294],[-1.511+i*.03,1.238,.289],[-1.473+i*.026,1.342,.221],[-.861,1.412+i*.037,.214],[-.147,1.458+i*.019,.231]],.012,20,7)
  })
}
function stool(g){
  for(let j=0;j<5;j++)g.at(0,0,0,[0,j*TAU/5,0],()=>{
    g.rod(M.charcoal,[0,.137,0],[.281,.058,0],.021,12)
    g.cyl(M.rubber,.278,.044,0,.044,.046,'z',12)
    g.cyl(M.nickel,.278,.044,0,.014,.056,'z',10)
  })
  g.cyl(M.pewter,0,.257,0,.039,.306,'y',14)
  g.cyl(M.black,0,.213,0,.048,.221,'y',14)
  g.torus(M.nickel,0,.223,0,.218,.012,'y',32,6)
  for(const k of both)g.cyl(M.pewter,0,.216,0,.011,.418,k<0?'x':'z',8)
  g.cyl(M.charcoal,0,.409,0,.242,.032,'y',30)
  g.revolve(M.leather,0,.407,0,[[.003,0],[.227,0],[.25,.017],[.25,.056],[.24,.088],[.184,.101],[.001,.115]],32)
  g.torus(M.darkHide,0,.472,0,.25,.0046,'y',36,5)
  g.block(0,0,.472,.472)
}
function headphones(g){
  const pts=[]
  for(let i=0;i<12;i++){
    const a=i/11*PI*1.066-.104
    pts.push([.092*cos(a),.019+.131*sin(a),.037])
  }
  g.tube(M.black,pts,.012,21,6)
  g.tube(M.nickel,pts.map(([x,y,z])=>[x,y,z+.013]),.003,21,5)
  for(const i of both){
    g.cyl(M.black,i*.073,0,.039,.056,.055,'x',20)
    g.cyl(M.sand,i*.104,0,.039,.056,.027,'x',20)
    g.cyl(M.slate,i*.119,0,.039,.039,.009,'x',16)
    g.torus(M.gunmetal,i*.047,0,.039,.038,.016,'x',18,7)
  }
  g.tube(M.black,[[-.093,-.012,.059],[-.132,-.168,.116],[-.076,-.459,.137],[.063,-.626,.154],[.213,-.716,.116],[.329,-.731,.032],[.327,-.758,-.061],[.286,-.805,-.135]],.0036,29,5)
}
function workspace(g){
  g.at(-SIDE,0,2.927,[0,H,0],()=>{
    g.at(0,0,.521,()=>{
      desk(g,2.338,.814,.815,M.bone)
      g.at(.773,.031,0,()=>drawers(g,.681,.697,.711,M.ivory,3))
      g.at(-.799,.058,-.017,()=>drawers(g,.552,.624,.694,M.putty,2))
      g.at(.271,1.059,-.025,[-.072,-.132,0],()=>terminal(g,.608,12,M.sage))
      g.at(.243,.821,.266,[0,-.037,0],()=>keyboard(g,.497,M.ivory,M.bone))
      g.at(-.684,.815,.117,[0,.151,0],()=>{
        book(g,0,0,0,.214,.304,.049,M.navy,'UKŁADY',.075)
        book(g,0,.051,-.002,.175,.273,.041,M.cream,'GEOLOGIA',-.163)
        papers(g,.067,.095,-.001,-.034,.159,3,14)
      })
      mug(g,-.177,.818,.214,M.cream,-.237)
      thermos(g,-.917,.815,-.183,M.rust)
      pens(g,.68,.818,-.023,M.olive)
      papers(g,.826,.815,.137,-.221,.199,6,8)
      lamp(g,.927,.824,-.217,-1,M.pine)
      print(g,-.286,.619,.383,.145,.184,9,.045)
      g.box(M.gunmetal,0,.7,-.371,2.162,.097,.097,.019)
      g.cyl(M.lamp,.121,.634,-.323,.026,.81,'x',12)
      g.light(0,.577,-.276,[1,.534,.207],.037,.084)
      g.tube(M.charcoal,[[.048,.857,.236],[-.097,.826,.138],[-.124,.829,-.031],[-.233,.827,-.093],[-.247,.834,-.281],[-.214,.818,-.302],[-.119,.723,-.437],[-.338,.188,-.414],[-.347,.21,-.37]],.006)
    })
    g.at(1.588,0,.454,()=>{
      g.box(M.bone,0,1.304,-.218,.831,2.182,.327,.013)
      g.box(M.charcoal,0,1.266,.019,.761,1.998,.149,.011)
      for(let i=0;i<5;i++){
        const y=.386+i*.381
        g.box(M.sand,0,y,.098,.78,.046,.445,.012)
        for(const k of both)g.rod(M.steel,[.366*k,y-.144,-.036],[.366*k,y,.28],.013)
        g.cyl(M.gunmetal,0,y+.116,.328,.012,.807,'x',10)
      }
      g.at(0,1.699,.188,()=>unit(g,0,0,.122,.74,.285,'radio','RADIO    /   PASMO  A',M.putty))
      cans(g,-.271,1.173,.254,6)
      pot(g,.155,1.936,.174,.098,M.rust)
      pot(g,-.212,1.936,.183,.09,M.enamel)
      g.at(-.161,.911,.073,()=>pouch(g,.332,.218,.223,M.canvas,'HERBATA',false))
      g.at(.169,.915,.067,()=>pouch(g,.262,.241,.205,M.petrol,'KAWA'))
      g.at(-.076,.526,.06,()=>pouch(g,.592,.243,.243,M.coal,'P-07'))
      g.block(0,-.031,.849,.639)
    })
    g.at(2.171,0,.249,()=>rack(g,.355,[
      [.321,'vent','01',M.putty],[.363,'dial','H₂O',M.putty,5],[.334,'vent','A',M.ash],
      [.263,'toggle','AUTO',M.slate],[.379,'blank','',M.bone],[.311,'dial','P',M.bone,3]
    ]))
    g.block(2.196,.224,.461,.483)
    g.at(.618,1.728,.041,[0,.078,.063],()=>{
      print(g,.064,.17,.035,.329,.449,4,.034)
      print(g,-.139,-.086,.053,.172,.172,3,-.094)
      print(g,.13,-.237,.048,.198,.143,1,.072)
      print(g,-.157,.159,.05,.118,.14,12,-.153)
    })
    g.at(.942,1.659,.179,()=>{
      handle(g,0,.128,.014,.108,.078,.011,M.ash)
      headphones(g)
    })
    g.at(-1.339,1.625,.078,[0,.213,0],()=>{
      g.box(M.bone,0,0,.092,.408,1.079,.243,.022)
      print(g,-.013,.206,.224,.328,.486,6,-.015)
      print(g,.056,-.119,.233,.22,.215,2,.084)
      print(g,-.085,-.314,.236,.153,.187,14,-.143)
    })
    g.at(-.126,0,1.234,()=>stool(g))
    wireLoom(g,[[-1.178,.688,.09],[-1.176,1.246,.077],[-1.226,2.021,.067],[-1.036,2.211,.162],[-.496,2.282,.174],[.142,2.146,.092],[.427,2.063,.093],[.635,2.295,.184],[.678,2.462,.191]],3,.009,[M.rubber,M.black,M.sand])
  })
}
function reel(g,x,y,r){
  g.at(x,y,0,()=>{
    g.cyl(M.black,0,0,.048,r,.052,'z',32)
    g.cyl(M.rubber,0,0,.064,r*.83,.067,'z',32)
    g.cyl(M.darkBronze,0,0,.101,r*.81,.017,'z',32)
    circle(g,M.nickel,0,0,.11,r*.844,r,.012,.002,32)
    g.cyl(M.pewter,0,0,.113,r*.354,.032,'z',16)
    g.cyl(M.black,0,0,.137,r*.188,.045,'z',14)
    around(g,r*.576,3,()=>g.box(M.nickel,0,0,.11,r*.761,r*.237,.011,.004))
    g.torus(M.steel,0,0,.123,r*.303,.003,'z',16,5)
  })
}
function reelDeck(g){
  g.box(M.charcoal,0,0,-.085,.711,.603,.163,.022)
  g.box(M.bone,0,0,0,.691,.569,.038,.015)
  fasten(g,.681,.553,.022,.009,.016)
  reel(g,-.166,.089,.147);reel(g,.166,.089,.147)
  g.box(M.slate,0,-.088,.057,.414,.088,.086,.009)
  g.box(M.rubber,0,-.096,.089,.371,.038,.039,.005)
  for(const k of both)g.cyl(M.nickel,k*.261,-.104,.069,.023,.097,'z',12)
  g.box(M.charcoal,.005,-.186,.029,.614,.089,.024,.004)
  for(let i=0;i<6;i++)button(g,(i-2.5)*.043,-.19,.041,.034,.033,i===0?M.red:M.putty)
  knob(g,-.203,-.188,.044,.023,M.black)
  knob(g,.212,-.188,.044,.023,M.black)
  lampDot(g,-.262,-.187,.046,M.ledRed,.008)
  g.text(M.white,0,-.087,.111,.251,.031,'DZIENNIK    /   T–04','black')
}
function books(g,n){
  let x=0
  for(let i=0;i<n;i++){
    const w=g.random(.027,.069),h=g.random(.192,.32),z=g.random(-.023,.033)
    const m=g.pick([M.bluegray,M.cream,M.ivory,M.rust,M.pewter,M.pine,M.navy])
    g.box(m,x,h*.5,z,w,h,.173,.006)
    g.box(M.parchment,x,h-.007,z-.016,w*.776,.011,.163)
    g.box(M.sand,x,h*.168,z+.087,w*.96,.011,.004)
    g.at(x,h*.6,z+.088,[0,0,H],()=>g.text(M.parchment,0,0,.001,h*.475,w*.47,['FLORA','ATLAS','GADY','CYKL 01','PAPROCIE','OWADY','GRZYBY'][i%7],i%2?'print':'black'))
    x+=w+.003
  }
}
function speaker(g){
  g.box(M.walnut,0,0,-.094,.323,.537,.204,.016)
  g.box(M.charcoal,0,0,.012,.296,.507,.022,.014)
  for(let k=0;k<2;k++){
    const r=k===0?.113:.067,y=k===0?-.086:.129
    g.cyl(M.black,0,y,.031,r,.027,'z',32)
    g.torus(M.gunmetal,0,y,.047,r*.911,r*.062,'z',32,6)
    g.cyl(M.ash,0,y,.049,r*.787,.029,'z',28,r*.251)
    g.ball(M.rubber,0,y,.066,r*.292,r*.292,r*.161,16,7)
  }
  fasten(g,.301,.51,.026,.004)
}
function storage(g){
  g.at(SIDE,0,2.644,[0,-H,0],()=>{
    g.at(-1.716,.234,.509,()=>{
      rack(g,.672,[
        [.236,'vent','ŁĄCZE',M.ash],[.158,'graph','BAT. B',M.slate],
        [.337,'screen','KLIMAT',M.sage,8],[.172,'toggle','AKTYWNE',M.bone],
        [.254,'dial','TEMP.',M.ivory,3],[.164,'radio','VHF',M.slate],
        [.234,'patch','GAZ',M.charcoal],[.284,'vent','WYCIĄG',M.bone]
      ])
      g.block(0,-.143,.694,.578)
      g.box(M.charcoal,0,-.114,-.143,.656,.25,.392,.012)
    })
    g.at(-.781,0,.311,()=>{
      g.box(M.sand,0,1.302,-.038,1.066,2.221,.393,.013)
      for(let j=0;j<3;j++)for(const k of both){
        g.at(k*.259,.582+.65*j,.164,()=>locker(g,.506,.646,j===1?M.bone:M.putty,'3'+(j*2+(k===1?1:0))))
      }
      g.at(-.28,1.21,.211,()=>pouch(g,.358,.438,.194,M.petrol,'T  /  5'))
      print(g,.133,1.864,.212,.301,.418,7,-.034)
      print(g,.292,1.619,.216,.164,.182,0,.082)
      print(g,.215,1.245,.217,.241,.324,10,-.071)
      g.block(0,-.012,1.11,.594)
      g.at(-.214,.379,.451,[0,-.244,-.073],()=>pouch(g,.397,.654,.269,M.moss,'PK–42'))
      g.block(-.214,.464,.42,.424)
    })
    g.at(.393,0,.441,()=>{
      g.box(M.sage,0,1.308,-.286,1.232,2.198,.161,.018)
      g.box(M.ash,0,1.511,-.184,1.139,1.43,.123,.021)
      g.at(0,0,.123,()=>drawers(g,1.234,.853,.678,M.bone))
      g.at(-.148,1.344,.097,()=>reelDeck(g))
      g.at(.411,1.357,.123,()=>speaker(g))
      g.box(M.walnut,0,1.708,.034,1.292,.056,.564,.014)
      g.box(M.gunmetal,0,1.659,.305,.971,.045,.086,.01)
      g.box(M.filament,0,1.636,.303,.853,.012,.041,.005)
      for(const i of both)g.light(i*.25,1.572,.348,[1,.527,.245],.056,.099)
      g.box(M.walnut,0,2.14,.034,1.292,.046,.564,.014)
      g.at(-.511,1.738,.126,()=>books(g,11))
      g.cyl(M.nickel,0,1.853,.332,.008,1.213,'x',9)
      for(const i of both){
        g.box(M.bone,i*.627,1.463,.037,.036,1.326,.556,.011)
        g.cyl(M.pewter,i*.608,1.781,.319,.021,.159,'y',10)
      }
      g.at(.31,1.902,.074,()=>pouch(g,.313,.248,.239,M.canvas,'K-03'))
      for(let i=0;i<3;i++) {
        book(g,-.34,.859+i*.046,.237,.27,.189,.044,i===1?M.sage:M.rust,'ZAPIS '+(i+1),-.181+i*.164)
      }
      pot(g,.372,.86,.265,.123,M.teal)
      g.block(0,.033,1.287,.883)
      g.box(M.navy,.196,.901,.278,.154,.055,.121,.011)
      g.box(M.nickel,.196,.927,.278,.157,.012,.122,.003)
    })
    g.at(1.544,0,.367,()=>{
      g.box(M.walnut,0,.903,-.162,.829,1.729,.166,.021)
      g.box(M.bone,0,.727,.034,.843,.054,.542,.011)
      pot(g,-.14,.759,.078,.164,M.rust)
      pot(g,.207,.759,-.046,.117,M.ivory)
      g.box(M.putty,0,1.937,.078,.816,.038,.528,.014)
      pot(g,.145,1.963,.094,.142,M.bone)
      ivy(g,.115,2.031,.382,1.081,3)
      ivy(g,-.263,1.987,.363,.861,2)
      g.at(-.085,.382,.018,()=>pouch(g,.537,.476,.289,M.canvas,'T–22'))
      g.block(0,-.062,.951,.889)
    })
    g.at(2.396,1.138,.19,()=>print(g,0,0,.044,.306,.408,4,.098))
    wireLoom(g,[[1.192,.214,.277],[1.152,.926,.432],[1.118,1.587,.436],[1.117,2.04,.451],[.834,2.393,.491],[.114,2.281,.479],[-.261,2.443,.488],[-.639,2.685,.594]],3,.012)
  })
}
function ceiling(g) {
  for(const k of both) {
    g.at(.457*k,2.852,1.618,[H,0,.015],()=>pouch(g,.833,.598,.23,k===1?M.canvas:M.webbing,'',true))
    g.at(1.464*k,2.507,3.825,[H,0,0],()=>pouch(g,.473,.926,.191,M.linen,'',true))
  }
  g.at(0,2.765,3.591,[H,0,0],()=>{
    g.cyl(M.bone,0,0,0,.573,.202,'z',44)
    circle(g,M.gunmetal,0,0,.11,.375,.569,.036,.011,56)
    circle(g,M.pewter,0,0,.144,.364,.416,.043,.005,56)
    g.cyl(M.ash,0,0,.122,.369,.021,'z',32)
    circle(g,M.ivory,0,0,.143,.12,.324,.031,.009,36)
    around(g,.257,17,()=>g.box(M.charcoal,0,0,.159,.124,.021,.007,.002))
    g.cyl(M.sand,0,0,.141,.129,.072,'z',26)
    around(g,.491,12,()=>screw(g,0,0,.132,.013,M.nickel))
  })
  g.tube(M.black,[[.621,2.867,4.812],[.823,2.47,4.317],[.867,2.569,4.028],[.793,2.71,3.44],[.71,2.024,2.938],[.87,1.941,2.845],[1.182,2.254,2.717],[1.465,2.442,2.443]],.011,42,7)
  hanging(g,1.094,1.997,4.017,.466,14,M.sage,PI+.548,.688)
  g.at(0,.003,2.955,[0,.039,0],()=>{
    g.box(M.mat(0x79422f,.9,0,M.CLOTH),0,.003,0,1.483,.008,1.113,.003)
    for(const i of both)for(let j=0;j<3;j++) {
      const col=[M.canvas,M.sand,M.petrol][j]
      g.box(col,0,.008, (.499-.017*j)*i,1.406,.001,j===0?.016:.007)
      g.box(col,(.7-.014*j)*i,.008,0,.007,.001,1.003)
    }
    for(let i=-6;i<=6;i++)for(const k of both) {
      g.at(i*.096,.008,k*.401,[0,PI*.25,0],()=>{
        g.box(M.canvas,0,0,0,.041,.001,.041)
        g.box(M.webbing,0,.0007,0,.028,.001,.028)
      })
    }
  })
}
export function cabin(g) {
  g.section('Koja i ogród',()=>berth(g))
  g.section('Biurko',()=>workspace(g))
  g.section('Biblioteka',()=>storage(g))
  g.section('Kabina',()=>ceiling(g))
}
