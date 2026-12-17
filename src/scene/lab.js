import {PI,H,TAU,V} from './forge.js'
import {LAB,SIDE} from './plan.js'
import {both,handle,screw,fasten,around,circle,louvres,wireLoom} from './metal.js'
import {dial,terminal,screen,unit,rack,keyboard,knob,button,lampDot,toggle} from './instruments.js'
import {desk,print,mug,papers,book,thermos,pens,locker,drawers,caseBox,pouch,lamp} from './props.js'
import * as M from './materials.js'
export function hanging(g,x,y,z,w,id,m=M.bone,angle=0,drop=.584){
  g.at(x,y,z,[0,angle,0],()=>{
    const r=w*.258
    g.box(M.charcoal,0,drop,-r,.272,.052,.283,.012)
    g.cyl(M.pewter,0,drop-.093,-r,.061,.163,'y',18)
    g.cyl(M.nickel,0,(drop+w*.37)/2,-r,.032,drop-w*.37,'y',14)
    g.cyl(M.gunmetal,0,drop-.161,-r,.047,.061,'y',14)
    g.cyl(M.steel,0,w*.398,-r,.064,.233,'x',15)
    g.at(0,0,0,[.185,0,.043],()=>{
      terminal(g,w,id,m)
      g.box(M.slate,0,w*.382,-r,.202,.037,.179,.008)
    })
    for(let i=0;i<3;i++){
      const dx=w*.32+i*.019
      g.tube(i===1?M.rust:M.black,[[.06,drop,-r],[.137,drop-.129,-r-.061],[dx,drop-.206,-r-.067],[dx+.071,.138,-r-.146],[dx+.125,-.149,-r-.073],[dx+.065,-.194,-r-.033],[dx-.023,-.113,-r-.057],[dx-.05,-.067,-r]],.0078,27,6)
    }
  })
}
function scope(g){
  g.box(M.rubber,0,.019,0,.236,.038,.181,.009)
  g.box(M.bone,0,.061,0,.228,.065,.177,.012)
  g.cyl(M.charcoal,0,.105,0,.071,.02,'y',22)
  g.cyl(M.steel,0,.131,0,.053,.055,'y',18)
  g.cyl(M.ivory,0,.258,0,.066,.201,'y',16)
  g.cyl(M.gunmetal,0,.378,0,.067,.041,'y',18)
  g.at(0,.456,0,[.182,0,0],()=>{
    g.box(M.bone,0,0,0,.36,.19,.228,.026)
    g.cyl(M.slate,0,.02,.114,.081,.067,'z',32)
    g.cyl(M.black,0,.02,.162,.076,.085,'z',32)
    g.cyl(M.rubber,0,.02,.222,.079,.049,'z',32)
    g.cyl(M.glass,0,.02,.249,.058,.018,'z',32)
    g.ball(M.glass,0,.02,.255,.054,.054,.019)
    for(const i of both){
      g.cyl(M.pewter,i*.127,.043,.125,.027,.047,'z',12)
      g.cyl(M.black,i*.127,.043,.162,.034,.054,'z',15)
      g.box(M.rust,i*.13,-.051,.118,.053,.019,.012,.003)
    }
    for(let i=0;i<8;i++)g.torus(i===0?M.red:M.charcoal,0,.02,.186+i*.005,.078,.0024,'z',26,5)
    g.tube(M.black,[[.146,-.015,0],[.218,.014,-.02],[.218,-.122,.016],[.212,-.339,.026],[.093,-.438,.021]],.008)
  })
  g.text(M.white,0,.063,.091,.14,.026,'OPTYKA  2R','black')
}
function samples(g) {
  const amber=M.mat(0x632807,.127,.073,M.GLASS)
  const mint=M.mat(0x1a4c40,.138,.101,M.GLASS)
  const caps=[M.rust,M.sand,M.olive,M.black,M.red,M.bone]
  for(let i=0;i<6;i++)g.at(i*.068,0,g.random(-.021,.025),[0,g.random(-.31,.43),0],()=>{
    const h=[.102,.15,.13,.142,.16,.099][i]
    const body=i===2||i===5?mint:amber
    g.revolve(body,0,0,0,[[.001,0],[.026,0],[.03,.004],[.03,h*.7],[.028,h*.73],[.018,h*.8],[.018,h*.86],[.015,h*.91]],22)
    g.cyl(M.darkBronze,0,h*.844,0,.022,.006,'y',18)
    g.cyl(caps[i],0,h*.922,0,.021,h*.15,'y',18)
    g.torus(M.nickel,0,h*.874,0,.021,.00095,'y',18,4)
    g.cyl(M.parchment,0,.39*h,0,.0304,.423*h,'y',22,.0304,true)
    g.cyl(i%2?M.rust:M.pine,0,.556*h,0,.0306,.006,'y',22,.0306,true)
    g.text(M.white,0,.385*h,.031,.038,.014,'F–0'+(i+1),'ink')
  })
}
function herbarium(g) {
  const fern=M.mat(0x506323,.68,0,M.LEAF)
  g.box(M.canvas,0,0,0,.227,.006,.283,.003)
  g.box(M.parchment,0,.004,0,.217,.002,.269)
  g.at(0,.0054,0,[-H,0,0],()=>{
    g.text(M.white,.029,-.111,.0008,.124,.019,'HERBARIUM    •    F–03','sage')
    for(let i=0;i<37;i++){
      g.box(M.ash,-.092,(i-17)*.006,.0005,i%5?.005:.012,.0006,.0004)
    }
    g.tube(M.olive,[[-.052,-.117,.002],[-.016,-.026,.004],[.015,.035,.005],[.065,.118,.004]],.0015,14,5)
    for(let i=0;i<23;i++){
      const t=i/23,s=i%2?-1:1,span=.021+.055*Math.sin(.28+t*2.83)
      const root=V(-.034+.092*t,-.065+.168*t,.0038)
      const dir=V(s*.94,.34-.41*s+.33*t,0).normalize()
      const side=V(dir.y,-dir.x,0)
      g.grid(i%3?fern:M.tint(fern,1.18),4,7,(u,v)=>{
        const w=Math.sin(v*PI)**.63*(u-.5)*.182*span
        const p=root.clone().addScaledVector(dir,span*v).addScaledVector(side,w)
        p.y+=.012*v*v
        p.z+=.0023*Math.sin(v*PI)+.17*Math.abs(w)
        return [p,V(.12*s*(u-.5),0,1).normalize()]
      })
    }
    for(const [x,y] of [[-.047,-.103],[.053,.091]])g.box(M.cream,x,y,.007,.023,.005,.001)
  })
}
function leftLab(g) {
  g.section('Stół optyczny',()=>g.at(-1.706,0,.579,()=>{
    desk(g,1.634,.799,.832,M.sand)
    g.at(-.505,.006,.003,()=>drawers(g,.553,.71,.736,M.oat))
    g.box(M.pewter,.411,.321,-.155,.638,.556,.381,.015)
    g.at(.385,.576,.052,()=>unit(g,0,-.088,0,.522,.194,'toggle','ZASILANIE',M.charcoal))
    g.at(.346,.805,-.097,[0,-.151,0],()=>scope(g))
    papers(g,.512,.803,.169,.31,.16,4,10)
    g.at(-.148,.806,.176,[0,.126,0],()=>keyboard(g,.449,M.ivory,M.putty))
    thermos(g,-.597,.809,-.225,M.pine)
    mug(g,-.54,.8,.094,M.rust,-.358)
    book(g,.72,.802,-.161,.135,.229,.05,M.navy,'KLISZE',.178)
    g.at(-.382,.8,-.197,()=>samples(g))
    print(g,-.24,.595,.402,.163,.223,10,.084)
    g.tube(M.black,[[-.267,.832,.087],[-.34,.815,-.019],[-.226,.819,-.197],[-.065,.81,-.326],[.037,.789,-.467],[.009,.425,-.514],[-.185,.238,-.474]],.006)
    // Adjustable workstation arm.
    g.cyl(M.steel,-.738,1.401,.227,.029,1.327,'y',16)
    g.cyl(M.gunmetal,-.738,.847,.227,.045,.112,'y',16)
    g.cyl(M.gunmetal,-.738,1.465,.227,.042,.216,'y',16)
    g.box(M.slate,-.464,1.499,.216,.531,.067,.084,.013)
    g.cyl(M.pewter,-.257,1.496,.201,.066,.089,'z',12)
    g.at(-.186,1.521,.478,[.051,-.156,-.034],()=>terminal(g,.58,1,M.slate))
    for(const j of [0,1,2]){
      g.tube([M.black,M.black,M.orange][j],[[-.733,1.974,.222],[-.604,1.74,.213+j*.036],[-.65,1.428,.27+j*.014],[-.569,1.164,.314+j*.021],[-.46,1.249,.333+j*.017],[-.417,1.38,.276]],.008,38,7)
    }
    g.box(M.gunmetal,-.736,1.995,.213,.129,.143,.112,.014)
    g.tube(M.steel,[[-.733,1.98,.224],[-.722,2.104,.219],[-.694,2.143,.171],[-.725,2.222,-.081],[-.756,2.249,-.314]],.027,17,10)
    g.block(-.179,.438,.703,.23)
  }))
  g.section('Próbki',()=>{
    g.at(1.944,0,.488,()=>{
      desk(g,1.475,.803,.623,M.bone)
      g.at(.177,.059,-.02,()=>caseBox(g,0,0,0,.652,.433,.445,M.olive,.016))
      g.at(.291,.88,-.002,()=>unit(g,0,.081,0,.473,.229,'tune','OPORNIK',M.ivory))
      g.box(M.sage,.291,.936,-.148,.482,.258,.261,.017)
      pens(g,.597,.808,.003,M.mustard)
      g.at(-.529,.936,.021,[-.06,.07,0],()=>terminal(g,.303,11,M.putty))
      papers(g,-.143,.804,.105,0,.198,6,9)
      g.at(-.146,.824,.103,[0,-.093,0],()=>herbarium(g))
      // Hand-held sensor, strain relief and the return cable draped over the rim.
      g.at(.115,.818,.127,[0,-.353,0],()=>{
        g.cyl(M.black,0,0,0,.014,.134,'x',15)
        g.cyl(M.nickel,-.058,0,0,.0145,.019,'x',15)
        g.cyl(M.steel,-.081,0,0,.007,.039,'x',12)
        g.cyl(M.rust,.052,0,0,.0147,.016,'x',15)
        for(let i=0;i<5;i++)g.cyl(M.charcoal,.072+i*.005,0,0,.012-i*.0009,.0038,'x',12)
      })
      g.cyl(M.rubber,.461,.931,.054,.014,.038,'z',14)
      g.cyl(M.nickel,.461,.931,.075,.011,.014,'z',14)
      g.tube(M.rust,[[.198,.817,.158],[.231,.811,.186],[.239,.811,.269],[.24,.806,.313],
        [.241,.786,.339],[.252,.596,.374],[.285,.343,.366],[.38,.347,.371],[.419,.73,.363],
        [.433,.804,.336],[.461,.831,.266],[.47,.878,.176],[.461,.931,.082]],.0067,46,7)
      lamp(g,-.096,.804,-.171,-1,M.olive)
    })
    g.at(2.671,1.611,.183,[0,-.13,0],()=>{
      g.box(M.bone,0,0,0,.293,1.229,.223,.013)
      louvres(g,M.putty,0,.399,.114,.219,.246,13)
      dial(g,0,.108,.12,.105,8)
      for(let j=0;j<4;j++)toggle(g,(j-1.5)*.045,-.141,.119,M.red)
      print(g,-.03,-.39,.118,.207,.237,9,-.097)
    })
    g.at(-.152,.001,.377,()=>{
      caseBox(g,0,0,0,.812,.274,.486,M.pine,.037)
      g.block(0,0,.85,.55)
    })
    caseBox(g,-2.36,.003,1.262,.639,.351,.463,M.vermilion,-.061)
    g.block(-2.36,1.262,.665,.498)
    for(const i of both) {
      g.at(i*.907,1.33,.102,()=>{
        g.tube(M.black,[[0,-.64,0],[-.076,-.226,.166],[-.068,.183,.135],[-.073,.682,.129],[.022,.819,.137],[.076,.838,.094],[.087,.926,.096]],.0081)
        g.box(M.pewter,0,.27,.15,.116,.122,.071,.008)
        g.box(M.charcoal,0,.27,.191,.079,.104,.017,.004)
        lampDot(g,0,.291,.2,M.ledRed,.008)
        toggle(g,0,.248,.199)
      })
    }
  })
}
function trunk(g){
  for(let i=0;i<6;i++) {
    const x=(i-2.5)*.071,r=.017+i%3*.004
    g.cyl([M.nickel,M.bone,M.copper,M.gunmetal,M.ivory,M.black][i],x,1.32,.206+r,r,2.136,'y',12)
    for(let j=0;j<4;j++)g.cyl(M.darkBronze,x,.399+j*.524,.206+r,r+.006,.057,'y',10)
  }
  g.tube(M.rust,[[-.224,.226,.183],[-.232,.975,.313],[-.139,1.154,.311],[-.117,1.932,.299],[-.217,2.153,.219],[-.323,2.208,.227]],.039,21,12)
  g.box(M.charcoal,0,1.608,.379,.457,.621,.193,.022)
  g.at(0,1.61,.488,()=>unit(g,0,.135,0,.4,.267,'dial','CHŁODZENIE',M.putty,4))
  g.at(0,1.46,.489,()=>unit(g,0,0,0,.4,.249,'patch','POMPY',M.ivory))
  g.box(M.gunmetal,0,.79,.379,.434,.529,.239,.018)
  for(const k of both){
    g.cyl(M.pewter,k*.107,.792,.51,.077,.113,'z',18)
    g.cyl(M.steel,k*.107,.792,.573,.018,.112,'z',12)
    g.torus(k>0?M.red:M.teal,k*.107,.792,.615,.081,.011,'z',24,6)
    g.at(k*.107,.792,.615,()=>around(g,.042,3,()=>g.box(k>0?M.red:M.teal,0,0,0,.087,.013,.013)))
  }
  g.text(M.white,0,.979,.502,.207,.033,'OBIEG  A   /   B','black')
  for(let i=0;i<4;i++){
    const x=i*.037
    g.tube(g.pick([M.black,M.ivory,M.copper]),[[-.199+x,2.443,.546],[-.223+x,2.185,.642],[-.129+x,2.045,.679],[.027+x,2.109,.707],[.126+x,2.219,.648],[.228+x,2.295,.456],[.367+x,2.173,.324]],.0125,19,7)
  }
}
function phone(g) {
  g.box(M.sand,0,0,.068,.271,.458,.133,.018)
  g.box(M.ash,-.061,.012,.153,.094,.369,.056,.018)
  g.box(M.rubber,-.073,.002,.212,.059,.353,.054,.022)
  for(const i of both){
    g.cyl(M.black,-.073,.154*i,.247,.057,.091,'z',16,.064)
    g.cyl(M.charcoal,-.073,.154*i,.294,.056,.016,'z',16)
    for(let j=-1;j<=1;j++)g.box(M.black,-.073,.154*i+.012*j,.303,.067,.006,.003)
  }
  for(let i=0;i<3;i++)for(let j=0;j<4;j++)button(g,.066+.032*(i-1),.033*j-.064,.137,.021,.022,j===0?M.red:M.charcoal)
  g.text(M.white,.065,.143,.138,.119,.039,'INTERKOM','black')
  const spiral=[[-.074,-.197,.246]]
  for(let i=0;i<160;i++) {
    const a=20*TAU*(i/160)
    spiral.push([-.076+.016*Math.cos(a),-.25-.462*(i/160),.225+.018*Math.sin(a)])
  }
  spiral.push([-.05,-.771,.229],[.049,-.744,.207],[.074,-.672,.155],[.074,-.273,.106],[.063,-.193,.094])
  g.tube(M.black,spiral,.0058,208,5)
}
// This complete bank of equipment was moved from the field room when its
// right wall became the lab entrance. Local front faces the aisle (+Z).
export function instrumentation(g){
  g.section('Blok łączności',()=>g.at(-2.352,.176,.555,()=>{
    rack(g,.829,[
      [.159,'vent','KANAŁ  A',M.slate],
      [.282,'dial','CIŚNIENIE    /    kPa',M.bone,0],
      [.177,'radio','TELEMETRIA',M.putty],
      [.453,'screen','ODBIÓR   14',M.charcoal,5],
      [.162,'toggle','PRZEKAŹNIKI',M.ivory],
      [.21,'tune','STROJENIE',M.bone],
      [.239,'patch','LINIE  01—12',M.slate],
      [.174,'vent','WYCIĄG',M.putty]
    ])
    g.block(0,-.196,.85,.594)
    g.box(M.charcoal,0,-.063,-.167,.816,.199,.324,.018)
    g.box(M.basalt,0,1.997,-.167,.816,.248,.367,.014)
    for(const i of both)louvres(g,M.ash,.18*i,2,.021,.26,.154,9)
  }))
  g.section('Obieg',()=>g.at(-1.626,0,0,()=>{
    trunk(g);g.block(0,.321,.587,.638)
    caseBox(g,.097,.003,.917,.519,.374,.47,M.olive,-.099)
    g.block(.097,.913,.612,.511)
  }))
  g.section('Rejestratory',()=>g.at(-.764,.142,.593,()=>{
    rack(g,.899,[
      [.191,'graph','NAPIĘCIE   /   28V',M.slate],
      [.474,'screen','OSCYLOGRAF  B',M.sage,3],
      [.197,'toggle','PRZEŁĄCZNIKI   1 — 8',M.bone],
      [.239,'dial','POMIAR    03    •    04',M.charcoal,9],
      [.174,'row','ZAWORY',M.slate],
      [.195,'radio','PASMO  VHF',M.ivory],
      [.182,'toggle','OBIEG    /    B',M.putty],
      [.245,'vent','INWERTER',M.bone]
    ],M.ivory)
    g.block(0,-.202,.92,.635)
    g.box(M.black,0,.993,-.361,.879,2.105,.247,.026)
    g.at(.418,1.63,.153,[0,-.23,-.063],()=>print(g,0,0,0,.194,.23,10,-.026))
    g.tube(M.black,[[.013,.655,.038],[.067,.602,.119],[.131,.222,.196],[.27,.158,.15],[.345,.286,.179],[.359,.489,.141]],.0079)
  }))
}
function rightLab(g){
  g.section('Przyrządy wiszące',()=>g.at(1.13,0,0,()=>{
    g.at(.39,1.353,.197,()=>{
      g.box(M.bone,0,0,0,1.371,2.202,.297,.013)
      for(let j=0;j<4;j++)g.box(M.steel,.315*j-.457,0,.156,.014,2.164,.016)
      g.box(M.sage,0,.546,.166,1.302,.041,.046,.006)
      g.box(M.ash,0,-.242,.165,1.29,.043,.052,.005)
      print(g,-.419,.195,.184,.307,.456,8,.073)
      print(g,-.29,.389,.198,.139,.142,12,-.14)
      print(g,-.09,.212,.197,.229,.316,11,-.041)
      print(g,.161,.329,.186,.168,.184,5,.073)
      g.at(.401,.244,.191,()=>phone(g))
      g.at(-.321,.835,.294,()=>pouch(g,.54,.351,.254,M.canvas,'NARZĘDZIA'))
      g.at(.249,.851,.249,[0,0,.038],()=>pouch(g,.485,.321,.243,M.redBag,'MED   +'))
      for(let j=0;j<2;j++)lockerPart(g,j)
    })
    g.at(.326,0,.626,()=>{
      desk(g,1.228,.889,.761,M.ivory)
      g.at(-.221,.004,0,()=>drawers(g,.691,.791,.682,M.sage,4))
      g.at(.347,.079,-.059,()=>caseBox(g,0,0,0,.401,.56,.511,M.putty))
      g.at(-.342,1.072,.052,[-.061,.144,0],()=>terminal(g,.42,4,M.bone))
      g.at(-.159,.914,.24,[-.15,0,-.048],()=>keyboard(g,.329,M.ash,M.black))
      book(g,.253,.895,.113,.224,.269,.055,M.rust,'PROCEDURY',-.208)
      papers(g,.258,.956,.118,-.154,.178,4,13)
      pens(g,.491,.892,-.082,M.navy)
      mug(g,.071,.894,-.082,M.cream,.45)
      g.box(M.ledAmber,-.443,.824,.391,.089,.009,.006)
    })
    g.block(.39,.29,1.386,.565)
  }))
  g.section('Zapas',()=>g.at(2.572,0,0,()=>{
    g.box(M.sand,0,1.215,.261,.784,2.247,.422,.024)
    for(const j of both)g.at(0,1.268+j*.505,.503,()=>locker(g,.748,.999,j===1?M.sage:M.ivory,String(13+j)))
    g.at(.013,1.896,.574,[-.077,.018,-.153],()=>pouch(g,.48,.565,.203,M.orangeBag,'O₂   03'))
    g.at(.043,1.34,.579,()=>unit(g,0,0,0,.458,.46,'dial','POWIETRZE',M.charcoal,1))
    g.at(.017,.81,.57,()=>pouch(g,.422,.268,.122,M.canvas,'FILTR'))
    g.at(-.009,.273,.891,()=>{
      g.box(M.bone,0,0,0,.711,.523,.605,.018)
      g.box(M.ash,0,.261,0,.726,.047,.615,.011)
      louvres(g,M.oat,-.114,-.047,.31,.311,.316,22)
      handle(g,.155,.014,.305,.217,.078,.018,M.pewter,true)
      book(g,.009,.294,.024,.314,.273,.054,M.navy,'DZIENNIK',.19)
      thermos(g,.233,.293,-.136,M.steel)
    })
    g.block(-.009,.882,.732,.645)
    g.block(0,.338,.798,.683)
    g.box(M.charcoal,0,.125,.286,.786,.241,.456,.012)
  }))
}
function overhead(g){
  g.section('Rurociągi',()=>{
    g.at(0,2.792,-3.247,[H,0,0],()=>{
      g.cyl(M.sand,0,0,0,.711,.112,'z',48)
      circle(g,M.gunmetal,0,0,.046,.51,.702,.087,.012,64)
      circle(g,M.steel,0,0,.098,.536,.591,.058,.007,64)
      circle(g,M.rust,0,0,.084,.463,.514,.064,.009,64)
      g.cyl(M.bone,0,0,.069,.459,.048,'z',48)
      handle(g,0,0,.096,.387,.093,.028,M.orange)
      around(g,.647,21,()=>screw(g,0,0,.091,.017,M.nickel,false))
      around(g,.543,6,()=>g.box(M.charcoal,0,0,.132,.179,.063,.058,.01))
    })
    for(const z of [-5.368,-1.567]){
      for(const i of both) {
        g.rod(M.pewter,[i*.561,2.856,z],[i*.561,2.541,z],.019)
        g.cyl(M.gunmetal,i*.532,2.551,z,.049,.128,'x',12)
      }
      g.cyl(M.mustard,0,2.551,z,.028,1.054,'x',14)
    }
    wireLoom(g,[[1.88,1.815,-5.921],[1.613,2.222,-5.817],[1.243,2.544,-5.214],[.934,2.614,-4.186],[.846,2.63,-3.495],[.796,2.402,-2.93],[.862,2.358,-2.452],[1.118,2.64,-2.194],[1.451,2.257,-1.706]],5,.012,[M.black,M.black,M.rust,M.steel,M.sand])
    wireLoom(g,[[-1.794,1.413,-4.191],[-1.711,2.077,-4.214],[-1.504,2.484,-4.328],[-1.121,2.559,-4.434],[-.821,2.672,-4.774],[-.771,2.615,-5.482],[-1.051,2.421,-6.11],[-1.448,1.799,-6.272]],4,.014)
    for(let i=0;i<4;i++){
      const z=-.737-i*.521
      g.at(1.418,2.274,z,[.026,.018,1.03],()=>pouch(g,.455,.442,.214,i===0?M.rust:M.canvas,'',true))
    }
    g.tube(M.black,[[-1.17,2.751,-.233],[-1.128,2.35,-1.034],[-.972,2.553,-1.565],[-.924,2.624,-2.219],[-.979,2.245,-2.723],[-1.246,2.177,-3.096],[-1.758,2.316,-3.169]],.015,32,8)
    hanging(g,-1.217,1.928,-4.174,.528,10,M.bone,.263,.79)
  })
}
function lockerPart(g,j){
  g.at(-.322+j*.634,-.686,.174,()=>locker(g,.626,.826,M.putty,'2'+j))
}
export function fieldRoom(g) {
  g.at(-SIDE,0,LAB*.5,[0,H,0],()=>leftLab(g))
  g.rnd=240046493
  g.at(SIDE,0,LAB*.5,[0,-H,0],()=>rightLab(g))
  overhead(g)
}
