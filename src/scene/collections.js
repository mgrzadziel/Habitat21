import {PI,H,TAU,V} from './forge.js'
import {SIDE} from './plan.js'
import {both,handle,screw,fasten,around,circle,louvres,wireLoom} from './metal.js'
import {terminal,unit,lampDot,toggle} from './instruments.js'
import {print,locker,drawers,pouch} from './props.js'
import * as M from './materials.js'
const green=M.mat(0x24463a,.475,.142)
const roots=M.mat(0x482f23,.572,.085)
const tissue=M.mat(0x72451e,.615,.01)
const {sin,cos}=Math

// Botanical reference collection in three narrow, liquid-filled jars.
function sprig(g,kind,mat){
  const radial=kind===1
  const phase=g.random(0,6.2),height=kind===1?.519:.426
  const stem=t=>V(.017*sin(phase+t*9.38),t*height,.018*cos(phase+6.85*t))
  const path=Array.from({length:18},(_,i)=>stem(i/17).toArray())
  g.tube(roots,path,.0049,28,6)
  for(let i=0;i<9;i++){
    const a=TAU*i/9
    g.tube(roots,[path[2],[.037*sin(a),.018,.027*cos(a)],[.083*sin(a),.003,.086*cos(a)]],.004,7,5)
  }
  const n=radial?24:17
  for(let i=0;i<n;i++){
    const t=.114+i*(.828/n)
    const p=stem(t),a=phase+(radial?2.397*i:i*PI+.08*i)
    const width=.083*(.36+.64*sin(PI*t)),v=V(sin(a),0,cos(a))
    const tip=p.clone().addScaledVector(v,width)
    tip.y+=g.random(.026,.079)
    const middle=p.clone().lerp(tip,.5)
    middle.y-=.024
    g.rod(roots,p.toArray(),middle.toArray(),.0038,6,.0023)
    g.rod(g.pick([green,roots,tissue]),middle.toArray(),tip.toArray(),.0025,6,.0012)
    if(radial){
      // Alternating folded leaves spiralling up a central shaft.
      const across=V(cos(a),0,-sin(a))
      const face=V(-v.x,.77,-v.z).normalize()
      for(const k of both)g.grid(g.pick([green,green,tissue]),3,5,(u,h)=>{
        const x=2*u-1,w=Math.sin(PI*h)*.019
        const local=p.clone().lerp(tip,h).addScaledVector(across,x*w)
        local.y+=w*(x*x*.41-.5)
        return [local,face.clone().addScaledVector(across,-.56*x).multiplyScalar(k).normalize()]
      },null,k<0)
      g.ball(mat,tip.x,tip.y,tip.z,.005,.012,.005,7,5)
    }else{
      const knot=kind===2?.007:.011
      for(let j=0;j<4;j++){
        const end=tip.clone().add(V(.014*sin(3*j),j*.007,.013*cos(3*j)))
        g.rod(tissue,middle.toArray(),end.toArray(),.0016,5,.0009)
        g.ball(mat,end.x,end.y,end.z,knot*g.random(.52,.96),knot,knot*.72,6,4)
      }
    }
  }
}
function jar(g,x,id,col,energy){
  g.at(x,.837,.289,()=>{
    const r=.145,h=.634
    g.optical(()=>g.cyl(M.clearGlass(r,col,.42),0,.39,0,r,h,'y',52,r,true))
    for(const k of both)g.at(0,.39+k*h/2,0,[k===1?PI:0,0,0],()=>{
      g.cyl(M.charcoal,0,0,0,r+.011,.042,'y',40)
      g.cyl(M.nickel,0,.023,0,r+.006,.009,'y',40)
      g.cyl(M.brass,0,.039,0,r+.005,.013,'y',40)
      g.cyl(M.ivory,0,-.045,0,r+.014,.049,'y',36)
      g.cyl(M.silk(col,1.114),0,.027,0,r-.012,.009,'y',36)
      for(let j=-2;j<=2;j++)g.at(0,0,0,[0,j*.571,0],()=>screw(g,0,-.043,r+.014,.009,M.gunmetal,false))
    })
    for(const k of both)g.cyl(M.pewter,.12*k,.4,-.127,.011,.827,'y',10)
    const pigment=M.silk(col,energy)
    g.at(0,.106,0,()=>sprig(g,id,pigment))
    g.light(0,.443,-.061,pigment.slice(0,3).map(v=>v*v),.014,.089,1)
    g.bubbleColumn(.11,.664,.13,76,pigment)
    g.text(M.white,0,-.062,.193,.173,.038,['S – 02   ARIL','S – 11   LIŚĆ','S – 18   PYŁ'][id],'black')
    g.cyl(M.darkBronze,0,.815,-.048,.024,.128,'y',14)
    g.tube(M.black,[[.057,.762,-.031],[.084,.789,-.067],[.118,.866,-.049],[.051,.91,-.017],[0,.922,-.096]],.009,15)
  })
}

function vault(g){
  g.box(M.charcoal,0,1.276,.109,2.097,2.214,.172,.022)
  g.box(M.navy,0,1.316,.171,1.36,1.28,.052,.007)
  for(const k of both){
    for(let i=0;i<5;i++){
      const x=k*(.698+i*.062)
      g.cyl([M.steel,M.sage,M.copper,M.black,M.steel][i],x,1.327,.237,.018+i%2*.008,2.24,'y',14)
      for(const j of both)g.cyl(M.darkBronze,x,1.316+j*(.48+i*.043),.238,.034,.064,'y',12)
    }
    g.box(M.sand,k*.612,1.197,.319,.084,2.236,.337,.017)
    g.box(M.bone,k*.611,1.212,.489,.071,2.201,.065,.016)
    handle(g,k*.61,1.203,.527,.456,.063,.016,M.pewter,true)
    g.box(M.slate,k*.831,1.32,.293,.311,.815,.117,.017)
    unit(g,k*.831,1.53,.357,.293,.284,'dial','OBIEG',M.ivory,k===1?5:3)
    unit(g,k*.831,1.298,.357,.296,.169,'toggle','ZAWORY',M.sage)
    unit(g,k*.831,1.103,.357,.296,.211,'graph','UV',M.charcoal)
    g.at(.84*k,.651,.214,()=>{
      g.cyl(M.gunmetal,0,0,.081,.099,.156,'z',18)
      g.cyl(M.steel,0,0,.186,.021,.089,'z',12)
      g.torus(M.rust,0,0,.236,.103,.015,'z',27,7)
      around(g,.052,3,()=>g.box(M.rust,0,0,.236,.119,.024,.021,.008))
    })
    g.at(k*.287,.44,.33,()=>{
      g.box(M.gunmetal,0,0,0,.543,.594,.273,.018)
      g.at(0,0,.148,()=>locker(g,.536,.563,k<0?M.ivory:M.putty,k>0?'22':'21'))
    })
    g.at(k*.292,2.019,.442,()=>locker(g,.579,.574,k===1?M.sage:M.ivory,'0'+(k>0?1:2)))
    g.at(k*.478,1.205,.162,()=>{
      for(let j=0;j<16;j++)g.box(M.steel,0,j*.042-.286,0,.069,.007,.033)
    })
  }
  g.box(M.pewter,0,.776,.31,1.321,.122,.381,.016)
  g.box(M.charcoal,0,.762,.466,1.151,.083,.045,.004)
  g.box(M.ivory,0,1.686,.321,1.297,.114,.377,.018)
  g.box(M.steel,0,1.636,.474,1.227,.055,.094,.007)
  g.box(M.black,0,1.606,.454,.994,.045,.029,.006)
  g.text(M.white,0,1.691,.512,.527,.067,'ZIELNIK   /   04','black')
  for(let i=0;i<3;i++)jar(g,(i-1)*.346,i,[0xff9a32,0xc0f76e,0xff6952][i],[1.421,1.13,1.196][i])
  g.block(0,.27,2.109,.589)
}
function consoleBay(g){
  g.box(M.slate,0,1.251,.201,2.082,2.127,.356,.019)
  g.box(M.bone,0,1.268,.376,2.05,2.094,.087,.014)
  for(let i=-1;i<=1;i++)g.at(.658*i,.575,.44,()=>{
    locker(g,.652,.676,i===0?M.ivory:M.sage,'3'+(i+2))
    louvres(g,M.putty,0,-.093,.037,.353,.197,13)
  })
  g.box(M.charcoal,0,1.449,.412,1.981,1.012,.077,.014)
  g.at(-.567,1.429,.474,()=>{
    unit(g,0,.181,0,.739,.532,'screen','P – 07   /   PRZEKRÓJ',M.slate,15)
    unit(g,0,-.168,0,.739,.153,'graph','AKTYWNOŚĆ',M.bone)
    unit(g,0,-.324,0,.739,.149,'toggle','REJESTRATOR',M.sage)
  })
  g.at(.041,1.439,.467,()=>{
    unit(g,0,.286,0,.419,.27,'dial','ZASILANIE',M.putty,7)
    unit(g,0,.036,0,.419,.228,'patch','SONDY',M.slate)
    unit(g,0,-.25,0,.419,.335,'vent','CHŁODZENIE',M.bone)
  })
  g.at(.613,1.442,.455,()=>{
    g.box(M.olive,0,0,0,.662,.914,.06,.016)
    print(g,-.133,.203,.041,.301,.422,8,-.095)
    print(g,.133,.163,.047,.288,.311,12,.112)
    print(g,-.075,-.171,.064,.369,.403,11,.079)
    print(g,.132,-.159,.078,.28,.317,10,-.086)
    g.box(M.black,0,-.388,.084,.373,.063,.011,.003)
    g.text(M.ivory,0,-.388,.091,.342,.052,'DOLINA   /   SEKTOR  2','sage')
  })
  for(const k of both){
    g.cyl(M.steel,k*.997,1.227,.412,.018,2.102,'y',12)
    g.box(M.putty,k*.975,1.247,.437,.035,2.086,.034)
    for(let j=0;j<13;j++)screw(g,.975*k,.359+j*.151,.457,.009,M.gunmetal,false)
    g.cyl(M.pewter,.508*k,2.138,.46,.032,.811,'x',12)
    g.cyl(M.black,.468*k,2.219,.458,.026,.851,'x',12)
  }
  g.at(.036,2.151,.457,()=>pouch(g,.433,.266,.135,M.orangeBag,'OPTYKA'))
  g.block(0,.271,2.112,.582)
}
function workLight(g,x){
  const left=x<0
  g.at(x,2.354,.419,()=>{
    g.box(M.gunmetal,0,.063,0,.424,.129,.19,.018)
    g.cyl(M.steel,0,-.017,.087,.071,.128,'y',18)
    g.at(0,-.079,.146,[left?.797:.668,left?-.797:1.021,0,'YXZ'],()=>{
      g.box(M.charcoal,0,0,0,.313,.141,.161,.021)
      g.box(M.putty,0,0,.062,.293,.123,.091,.017)
      g.box(M.pewter,0,0,.111,.281,.102,.023,.009)
      g.box(M.filament,0,0,.123,.241,.063,.018,.009)
      for(const k of both)g.cyl(M.gunmetal,k*.153,.013,.007,.049,.051,'x',14)
      for(let j=-2;j<3;j++)g.box(M.darkBronze,.049*j,0,.148,.004,.079,.031)
      g.light(0,0,.175,[1,.518,.193],left?1.32:1.02,.089,0,[.154,.302])
      g.light(0,0,.178,[1,.538,.217],.063,.078)
    })
  })
}
export function collections(g){
  for(const k of both)g.at(SIDE*k,0,-2.015,[0,-H*k,0],()=>{
    g.section(k<0?'Zielnik podwodny':'Stanowisko zapisu',()=>{
      if(k<0)vault(g)
      else consoleBay(g)
      workLight(g,k*.648)
      for(const j of both){
        g.box(M.gunmetal,.98*j,2.446,.311,.108,.107,.316,.012)
        g.cyl(M.copper,.988*j,2.309,.329,.024,.328,'y',12)
      }
      wireLoom(g,[[-.948,2.259,.337],[-.936,2.396,.391],[-.587,2.402,.413],[-.155,2.346,.465],
        [.231,2.406,.46],[.737,2.451,.419],[.98,2.275,.344]],5,.011,[M.black,M.red,M.bone,M.pewter,M.black],'z')
    })
  })
}
