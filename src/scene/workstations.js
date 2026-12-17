import {PI,H,TAU} from './forge.js'
import {SIDE} from './plan.js'
import {both,handle,screw,fasten,around,circle,louvres,wireLoom} from './metal.js'
import {dial,terminal,screen,unit,rack,keyboard,knob,button,lampDot,toggle} from './instruments.js'
import {desk,print,papers,book,pens,locker,drawers,caseBox,pouch,lamp} from './props.js'
import {flask,bottle,tubeRack,apparatus} from './vessels.js'
import * as M from './materials.js'
const h=M.BENCH_HEIGHT
const blue=M.mat(0x295a61,.381,.22)
const green=M.mat(0x35463d,.476,.32)
const ceramic=M.mat(0xece9d3,.249,.064)

function bench(g,w,id){
  desk(g,w,h,.86,M.counter)
  for(const k of both){
    g.box(M.ivory,w*.467*k,.419,-.013,.079,.78,.727,.012)
    g.box(M.pewter,w*.467*k,.445,.357,.051,.747,.027,.008)
    g.box(M.black,w*.469*k,.126,.335,.06,.113,.083,.012)
    g.box(M.slate,k*(w*.5-.062),h-.136,.383,.119,.201,.026,.004)
    fastenAt(g,k*(w*.5-.062),h-.136,.398,.113,.187)
  }
  g.box(M.ivory,0,h-.097,.408,w-.102,.092,.057,.006)
  g.box(M.gunmetal,0,h-.081,.443,w-.182,.006,.012,.002)
  g.text(M.white,-w*.251,h-.113,.438,.294,.037,'LAB 04   /   '+id,'sage')
  g.box(M.slate,w*.298,h-.112,.442,.222,.037,.014,.004)
  for(let i=0;i<5;i++)lampDot(g,w*.298-.079+i*.031,h-.112,.451,i===1?M.ledAmber:M.unlit,.006)
  g.box(M.bone,0,1.43,-.418,w-.043,1.115,.083,.016)
  g.box(M.steel,0,.998,-.365,w-.039,.136,.048,.011)
  for(let j=0;j<4;j++)screw(g,w*(j-1.5)*.291,.998,-.339,.007,M.gunmetal,false)
  g.box(M.gunmetal,0,.487,-.361,w-.206,.638,.064,.008)
  g.box(M.basalt,0,.286,-.324,w-.227,.169,.041)
  for(const j of both)g.cyl(j>0?M.red:M.black,0,.275+.047*j,-.29,.015,w-.207,'x')
}
function fastenAt(g,x,y,z,w,h){
  g.at(x,y,z,()=>fasten(g,w,h,.001,.005,.015,.013))
}
function plug(g,x,y){
  g.at(x,h+y,-.371,()=>{
    g.box(M.ivory,0,0,0,.113,.1,.029,.008)
    g.cyl(M.darkBronze,0,0,.025,.033,.026,'z',16)
    g.cyl(M.black,0,0,.056,.021,.047,'z',14)
    for(let i=0;i<5;i++)g.cyl(M.rubber,0,0,.08+i*.006,.015-.0012*i,.005,'z',12)
    fasten(g,.111,.099,.017,.005,.01,.012)
  })
}
function microscope(g,x,z){
  g.at(x,0,z,[0,.218,0],()=>{
    // Heavy cast foot, bent arm and coaxial fine/coarse focus controls.
    g.box(M.black,0,.016,.018,.213,.031,.31,.014)
    g.box(ceramic,0,.044,.019,.20,.052,.299,.017)
    g.revolve(M.charcoal,0,.071,.062,[[.064,0],[.063,.01],[.035,.023],[.033,.047]],20)
    g.cyl(M.stripCold,0,.12,.061,.029,.008,'y',18)
    g.light(0,.134,.061,[.475,.93,1],.0013,.018)
    g.box(ceramic,0,.239,-.104,.097,.382,.078,.024)
    g.box(M.gunmetal,0,.266,-.068,.068,.282,.052,.009)
    g.at(0,.421,-.024,[-.214,0,0],()=>g.box(ceramic,0,0,0,.099,.085,.224,.022))
    for(const k of both){
      g.cyl(M.black,k*.076,.216,-.089,.053,.065,'x',22)
      g.cyl(M.steel,k*.112,.216,-.089,.046,.017,'x',22)
      g.cyl(M.charcoal,k*.131,.216,-.089,.022,.035,'x',14)
      g.cyl(M.pewter,k*.15,.216,-.089,.016,.006,'x',14)
    }
    // Slide, clips and the three-objective nosepiece.
    g.box(M.black,0,.18,.039,.239,.019,.199,.005)
    g.box(M.pewter,0,.192,.052,.137,.005,.047)
    g.cyl(M.silk(0x58ebc8,1.118),0,.198,.059,.013,.005,'y',12)
    for(const k of both)g.box(M.bright,k*.062,.198,.035,.01,.006,.091)
    g.cyl(M.steel,0,.389,.061,.062,.107,'y',22)
    g.at(0,.34,.061,[0,.027,-.435],()=>{
      g.cyl(M.black,0,0,0,.072,.036,'y',22)
      for(let j=0;j<3;j++)g.at(0,0,0,[0,j*TAU/3,0],()=>g.at(.041,-.027,0,[0,0,.376],()=>{
        g.cyl(M.nickel,0,-.041,0,.017,.089,'y',14,.023)
        g.cyl([M.rust,M.teal,M.mustard][j],0,-.051,0,.019,.011,'y',14)
        g.cyl(M.black,0,-.094,0,.011,.021,'y',12)
      }))
    })
    g.cyl(ceramic,0,.478,.064,.067,.088,'y',26,.052)
    g.at(0,.509,.063,[.772,0,0],()=>{
      g.box(M.slate,0,.03,0,.145,.063,.071,.016)
      for(const k of both){
        g.cyl(M.black,.039*k,.092,0,.022,.105,'y',16)
        g.cyl(M.steel,.039*k,.104,0,.025,.02,'y',16)
        g.cyl(M.rubber,.039*k,.156,0,.032,.029,'y',18)
        g.cyl(M.glass,.039*k,.172,0,.021,.005,'y',18)
      }
    })
    toggle(g,.054,.047,.172)
    g.text(M.white,-.024,.047,.171,.079,.021,'OPTIK  /  II','black')
    g.tube(M.black,[[0,.039,-.118],[-.016,.025,-.171],[-.11,.009,-.191],
      [-.188,.013,-.156],[-.257,.048,-.187],[-.271,.146,-.269],
      [-.262,.19,-.344],[-.254,.192,-.39]],.006,26,6)
  })
}

// Slotted steel fume hood and independently lit work lights.
function hood(g,w){
  g.box(M.charcoal,0,2.053,-.209,w-.006,.703,.537,.03)
  const n=Math.floor(w/.416),step=(w-.08)/n
  for(let i=0;i<n;i++)g.at((i+.5-n*.5)*step,2.051,.075,()=>{
    if(i===n-1){
      unit(g,0,.147,0,step,.325,'dial','PRZEPŁYW',M.ivory,5)
      unit(g,0,-.157,0,step,.275,'toggle','WYCIĄG',M.slate)
    }else if(i===0) {
      g.box(M.ivory,0,0,0,step-.012,.633,.079,.014)
      louvres(g,M.putty,0,.026,.046,step-.082,.388,22)
      fasten(g,step-.018,.628,.043)
      g.text(M.white,0,-.226,.043,.203,.044,'FILTR    04','red')
    }else locker(g,step,.658,i%2?M.sage:M.ivory,'0'+(i+2))
  })
  g.box(M.gunmetal,0,1.725,-.074,w,.126,.754,.024)
  g.box(M.putty,0,1.731,.284,w-.012,.107,.081,.013)
  g.box(M.black,0,1.664,-.017,w-.059,.018,.55,.009)
  g.box(M.sand,0,1.67,.288,w-.011,.021,.063,.003)
  g.text(M.white,-w*.238,1.729,.326,.627,.072,'04    |    ANALIZA   ŚWIATŁA','black')
  for(const k of both){
    g.box(M.steel,k*(w/2-.022),1.341,-.021,.044,.796,.661,.01)
    g.box(M.ash,k*(w/2-.022),1.335,.292,.038,.739,.073,.006)
    for(let i=0;i<5;i++)screw(g,k*(w/2-.022),1.06+i*.139,.331,.009,M.steel)
  }
  g.cyl(M.strip,0,1.636,.065,.028,w-.245,'x',18)
  for(const k of both)g.cyl(M.pewter,k*(w*.5-.124),1.637,.065,.038,.077,'x',14)
  for(let i=-1;i<=1;i++)g.light(i*w*.283,1.592,.072,[1,.712,.438],.037,.123)
  g.box(M.bone,0,1.728,.332,.101,.066,.028,.007)
  for(let j=0;j<3;j++)button(g,(j-1)*.025,1.73,.347,.019,.028,j===1?M.ledAmber:M.red)
  g.cyl(M.pewter,0,1.61,.251,.014,w-.08,'x',14)
}
function assay(g){
  const w=2.308
  bench(g,w,'FOTOMETRIA')
  hood(g,w)
  plug(g,-.513,.232)
  g.at(-.559,.026,.018,()=>drawers(g,.831,.772,.649,M.sage,4))
  g.at(.677,.042,-.018,()=>drawers(g,.569,.759,.647,M.putty,3))
  caseBox(g,.094,.025,.023,.383,.472,.463,M.pine)
  g.at(.049,1.358,-.362,()=>{
    louvres(g,M.oat,.121,.092,.032,.376,.212,17)
    fasten(g,.488,.411,.016)
    unit(g,.228,-.157,.054,.394,.156,'row','SEKCJE',M.slate)
    g.box(M.gunmetal,-.441,.086,.049,.339,.312,.061,.008)
    dial(g,-.441,.113,.089,.111,5)
    g.text(M.white,-.441,-.041,.081,.172,.028,'TEMPERATURA','black')
    for(let j=0;j<6;j++){
      const x=-1.047+.036*j
      g.cyl([M.steel,M.black,M.copper,M.red][j%4],x,-.017,.039,.013,.566,'y',10)
      g.cyl(M.pewter,x,-.093,.039,.016,.047,'y',10)
    }
  })
  g.at(0,h,0,()=>{
    apparatus(g,-.76,0,-.061)
    flask(g,-.502,0,.221,.08,.19,M.mint,'beaker',.693,null,-.31)
    flask(g,-.213,0,.218,.074,.213,M.cobalt,'cone',.417,null,.21)
    tubeRack(g,.177,0,.127,-.119,8,[M.honey,M.honey,M.coral,M.coral,null,M.ice,M.ice,
      M.honey,M.honey,M.honey,M.mint,M.mint,M.ice,M.cobalt],7)
    for(let i=0;i<4;i++)bottle(g,.046+i*.106,0,-.218,.044,.158+i%2*.051,14+i,i%2?M.sand:M.black)
    // Analyzer, key panel and patch leads next to the illuminated samples.
    g.at(.76,.313,-.02,[0,-.151,0],()=>{
      g.box(M.sage,0,-.221,-.137,.547,.184,.302,.017)
      terminal(g,.543,14,M.ivory)
      g.box(M.black,0,-.131,-.036,.534,.029,.093,.003)
      unit(g,0,-.245,.025,.498,.128,'row','POMIAR',M.steel)
    })
    g.at(.694,.002,.215,[0,-.11,0],()=>keyboard(g,.449,M.putty,M.charcoal))
    g.tube(M.rust,[[.683,.258,-.212],[.521,.34,-.236],[.431,.376,-.227],[.342,.351,-.216],[.355,.269,-.231],[.362,.221,-.296]],.0078,28)
    g.cyl(M.darkBronze,.362,.224,-.291,.021,.061,'z',12)
    g.cyl(M.rubber,.362,.224,-.263,.016,.028,'z',12)
  })
  g.at(.838,.929,.22,()=>g.tube(M.black,[[0,.007,0],[.151,.002,.012],[.183,.018,-.133],[.165,.062,-.188],[.134,.136,-.192]],.005,14))
}
function slides(g){
  const w=1.44
  bench(g,w,'MIKROSKOPIA')
  plug(g,-.445,.192)
  g.at(-.336,.017,-.01,()=>drawers(g,.529,.787,.651,M.sage,4))
  g.at(.296,.043,.001,()=>caseBox(g,0,0,0,.564,.34,.511,M.ash,.015))
  g.at(0,h,0,()=>{
    microscope(g,-.114,.042)
    lamp(g,-.529,.004,-.142,1,M.orange)
    papers(g,.366,.001,.149,-.135,.245,6,8)
    book(g,.398,.006,-.178,.283,.181,.044,M.pine,'LAGUNA  07',.074)
    pens(g,.556,.009,-.151,M.copper)
    g.at(-.4,.001,.253,()=>{
      g.box(M.pewter,0,.007,0,.326,.014,.206,.006)
      g.box(M.black,0,.015,0,.303,.005,.187,.002)
      for(let j=0;j<5;j++){
        g.box(M.steel,(j-2)*.056,.022,0,.042,.005,.147,.002)
        g.cyl(j%2?M.mint:M.honey,(j-2)*.056,.027,-.009,.013,.004,'y',14)
        g.box(M.white,(j-2)*.056,.026,.05,.031,.003,.022)
      }
    })
  })
  g.at(0,1.408,-.359,()=>{
    print(g,-.321,-.022,0,.287,.36,9,-.086)
    print(g,-.47,.128,.004,.137,.196,12,.051)
    print(g,-.143,.158,.014,.161,.211,11,.133)
    g.box(M.slate,.363,.149,.061,.619,.599,.111,.023)
    unit(g,.363,.192,.149,.606,.404,'screen','KAMERA   /   2',M.black,13)
    unit(g,.36,-.083,.152,.607,.152,'graph','NATĘŻENIE',M.ash)
    for(const k of both){
      g.tube(k===1?M.ivory:M.black,[[.179+.03*k,-.152,.129],[.161+.04*k,-.247,.182],[.133+.049*k,-.323,.166],[.11+.061*k,-.295,.073],[.091+.062*k,-.253,-.008]],.008,17)
      g.cyl(M.pewter,.091+.062*k,-.253,-.002,.021,.058,'z',12)
      g.cyl(M.charcoal,.091+.062*k,-.258,.032,.014,.025,'z',12)
    }
  })
  for(const k of both)g.at(.341*k,2.101,-.024,()=>locker(g,.685,.546,k===1?M.bone:M.putty,k===1?'14':'13'))
  g.box(M.ash,0,2.122,-.251,1.402,.596,.399,.028)
  g.box(M.steel,0,1.817,-.191,1.409,.049,.522,.012)
  g.cyl(M.pewter,0,2.407,.018,.029,1.307,'x',14)
}

function archive(g){
  const w=1.309
  bench(g,w,'PRÓBKI WODY')
  g.at(-.304,.019,.016,()=>drawers(g,.478,.781,.589,M.ivory,3))
  g.at(.256,.013,.012,()=>drawers(g,.497,.789,.62,M.sage,5))
  g.at(0,h,0,()=>{
    tubeRack(g,-.284,0,.187,.109,31,[M.iris,M.iris,M.ice,M.ice,M.cobalt,M.ice,
      M.cobalt,M.cobalt,M.mint,M.mint,M.mint,M.mint])
    flask(g,.198,0,.203,.102,.273,M.honey,'beaker',.693,null,-.34)
    flask(g,.432,0,.128,.081,.247,M.coral,'cone',.329,M.red,.16)
    flask(g,.046,0,-.093,.101,.294,M.mint,'cone',.48,M.black,.26)
    for(let i=0;i<4;i++)bottle(g,-.489+.108*i,0,-.168,.041,.219,16+i,i%2?M.rust:M.sand)
    for(let i=0;i<2;i++)bottle(g,.308+.121*i,0,-.179,.053,.29-i*.047,11+i,M.black)
  })
  g.box(M.ivory,0,1.56,-.169,1.287,.048,.482,.008)
  g.box(M.charcoal,0,1.516,-.131,1.19,.049,.097,.012)
  g.cyl(M.stripCold,0,1.49,-.13,.017,1.096,'x',12)
  g.light(.014,1.456,-.143,[.522,.828,1],.028,.138)
  for(const k of both){
    g.box(M.navy,.608*k,1.846,-.253,.046,.614,.221,.008)
    g.box(M.bone,.613*k,1.87,-.191,.037,.511,.307,.006)
    g.rod(M.steel,[.612*k,1.553,.04],[.612*k,1.931,-.26],.011)
  }
  g.at(0,1.594,-.142,()=>{
    for(let j=0;j<7;j++){
      const x=(j-3)*.131
      bottle(g,x,0,-.034,.044,.214+g.random(-.021,.034),5+j,j%3?M.red:M.black)
    }
    g.cyl(M.steel,0,.066,.094,.009,1.221,'x',12)
    g.cyl(M.pewter,0,.141,.094,.008,1.221,'x',12)
    g.box(M.ivory,0,.367,-.054,1.283,.048,.482,.008)
    g.at(-.239,.462,-.013,()=>pouch(g,.567,.213,.217,M.canvas,'RĘKAWICE'))
    g.at(.236,.51,-.014,()=>pouch(g,.319,.221,.198,M.redBag,'ZESTAW'))
  })
  g.cyl(M.copper,.534,1.488,-.327,.016,1.249,'y',10)
  g.box(M.slate,.056,1.335,-.32,.831,.312,.072,.012)
  g.text(M.white,.056,1.406,-.281,.653,.103,'04   /   LAGUNA','black')
  for(let i=0;i<13;i++)g.box(i%4?M.ash:M.mustard,(i-6)*.051,1.284,-.278,.031,.023,.009)
}

export function workstations(g){
  const jobs=[
    [1,1.863,assay,'Fotometr'],[1,-.068,slides,'Mikroskop'],
    [-1,-.229,archive,'Próbki z laguny']
  ]
  for(const [k,z,build,name] of jobs)g.section(name,()=>{
    g.at(k*(SIDE-.565),0,z,[0,-H*k,0],()=>build(g))
  })
}
