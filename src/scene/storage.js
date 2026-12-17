import {H} from './forge.js'
import {SIDE} from './plan.js'
import * as M from './materials.js'
import {both,handle,louvres} from './metal.js'
import {pouch,caseBox} from './props.js'
import {dial,unit} from './instruments.js'
import {bays,spacing} from '../stock.js'

// The rack origin is on the wall. Positive Z faces the aisle.
function rack(g,label,color,levels){
  g.box(M.navy,0,1.25,.214,1.49,2.25,.072,.014)
  for(const k of both){
    g.box(M.gunmetal,k*.727,1.24,.504,.058,2.38,.544,.012)
    g.box(M.pewter,k*.727,1.24,.778,.052,2.38,.016)
    for(let i=0;i<14;i++)g.box(M.charcoal,k*.727,.244+i*.149,.787,.018,.048,.005)
  }
  for(const y of [.167,...levels,2.237]){
    g.box(M.steel,0,y,.509,1.432,.049,.557,.006)
    g.box(M.slate,0,y,.79,1.397,.062,.025,.005)
    for(const k of both)g.box(color,k*.618,y,.804,.109,.032,.006)
    if(y>.2)g.box(M.stripCold,0,y-.029,.676,.932,.012,.042)
  }
  g.box(color,0,2.332,.738,1.421,.176,.117,.012)
  g.text(M.white,0,2.331,.799,1.027,.109,label,'black')
  g.block(0,.438,1.524,.898)
}

function oxygen(g){
  for(let i=-1;i<=1;i++)g.at(i*.435,.193,.512,()=>{
    g.revolve(M.enamel,0,0,0,[[0,0],[.142,0],[.169,.038],[.169,1.29],
      [.161,1.345],[.127,1.391],[.065,1.423],[.045,1.426],[.045,1.46],[0,1.46]],28)
    for(const y of [.074,.395,1.093,1.278]){
      g.cyl(y===1.278?M.teal:M.gunmetal,0,y,0,.175,.094,'y',28)
      if(y===.395||y===1.093)g.box(M.steel,0,y,.175,.095,.075,.026,.008)
    }
    g.box(M.teal,0,.818,.165,.22,.231,.03,.012)
    g.text(M.white,0,.826,.182,.183,.124,'O₂','sage')
    g.cyl(M.brass,0,1.499,0,.048,.139)
    g.cyl(M.brass,0,1.541,0,.032,.218,'x')
    g.torus(M.red,-.114,1.541,0,.063,.012,'x',18)
    for(const a of [0,H])g.at(-.114,1.541,0,[a,0,0],()=>g.cyl(M.red,0,0,0,.008,.125))
    dial(g,.065,1.608,.052,.084,0)
    g.tube(M.black,[[.109,1.54,0],[.19,1.49,0],[.181,1.287,-.061],[.122,1.212,-.17],[0,1.175,-.25]],.016)
  })
  g.cyl(M.copper,0,1.368,.261,.023,1.362,'x')
  for(const k of both)g.at(k*.32,2.079,.362,()=>pouch(g,.587,.23,.313,M.petrol,'MASKA'))
}

function water(g){
  for(const y of [.193,.875])for(const x of [-.445,0,.445])g.at(x,y,.502,()=>{
    g.box(M.cyan,0,.238,0,.399,.475,.394,.047)
    for(const k of both)g.box(M.teal,0,.242+k*.176,0,.407,.031,.403,.01)
    g.at(-.056,.474,0,[-H,0,0],()=>handle(g,0,0,0,.174,.071,.019,M.navy))
    g.cyl(M.cream,.115,.497,.08,.056,.059)
    g.text(M.white,0,.235,.2,.29,.085,'H₂O  /  20 L','ink')
  })
  for(let j=-2;j<=2;j++){
    const x=j*.249
    g.cyl(M.ivory,x,1.85,.524,.096,.503)
    for(const k of both)g.cyl(M.teal,x,1.85+k*.226,.524,.101,.063)
  }
  g.cyl(M.nickel,0,1.765,.722,.017,1.409,'x')
}

function power(g){
  for(const y of [.193,.875])for(const k of both)g.at(k*.334,y,.501,()=>{
    g.box(M.charcoal,0,.238,0,.609,.467,.437,.027)
    g.box(M.mustard,0,.451,0,.627,.072,.446,.013)
    for(const j of both)g.cyl(j<0?M.red:M.black,j*.201,.509,0,.046,.069)
    louvres(g,M.ash,-.116,.201,.226,.261,.221,8)
    g.text(M.white,.156,.246,.222,.203,.066,'28 V','warning')
    for(let i=0;i<5;i++)g.box(i===4?M.ash:M.ledGreen,.084+i*.037,.148,.225,.024,.021,.009)
  })
  g.box(M.gunmetal,0,1.88,.449,1.186,.491,.39,.01)
  unit(g,0,1.88,.677,1.187,.495,'dial','ŁADOWANIE',M.bone,1)
}

function kits(g,medical,food){
  const color=medical?M.red:food?M.olive:M.rust
  if(medical){
    g.box(M.red,0,1.789,.416,1.281,.683,.253,.023)
    g.box(M.white,0,1.788,.548,.115,.424,.012)
    g.box(M.white,0,1.788,.549,.424,.115,.012)
  }
  for(const k of both){
    caseBox(g,k*.337,.193,.49,.63,.539,.45,color)
    caseBox(g,k*.337,.815,.49,.63,.482,.45,food?M.mustard:M.slate)
    if(medical){
      g.at(k*.433,1.791,.562,()=>pouch(g,.379,.559,.171,M.redBag,'MED'))
    }else{
      for(let j=0;j<2;j++)g.at(k*.337,1.592+j*.388,.365,()=>{
        pouch(g,.612,.358,.329,food?M.canvas:M.orangeBag,food?(j?'ELEKTROLITY':'RACJE'):(j?'USZCZELKI':'ŁATY'))
      })
    }
  }
  g.text(M.white,0,.789,.806,.564,.052,medical?'OPATRUNKI':food?'LIOFILIZATY':'NARZĘDZIA','ink')
}

export function storage(g){
  for(const [row,pair] of bays.entries())for(const [i,bay] of pair.entries()){
    const k=both[i],z=(1-row)*spacing
    g.section('Magazyn / '+bay.name,()=>g.at(k*SIDE,0,z,[0,-k*H,0],()=>{
      const colors=i?[M.red,M.olive,M.rust]:[M.teal,M.cyan,M.mustard]
      rack(g,(i?'B':'A')+(row+1)+'   /   '+bay.name.toLocaleUpperCase('pl'),colors[row],
        i?[.789,1.374]:row?[.849,1.531]:[1.921])
      if(i)kits(g,row===0,row===1)
      else [oxygen,water,power][row](g)
      g.light(0,2.15,.975,i?[1,.69,.41]:[.67,.9,1],.083,.12)
    }))
  }
  g.section('Rezerwa awaryjna',()=>{
    for(const k of both)for(let i=-5;i<=5;i++)
      g.box(M.mustard,k*.806,.001,i*.414,.028,.001,.318)
    g.at(0,.002,2.19,[-H,0,0],()=>g.text(M.white,0,0,0,1.22,.119,'05   /   REZERWA AWARYJNA','warning'))
  })
}
