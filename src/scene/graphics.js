import {diagram} from './plan.js'
// Fixed coordinates let Node and browsers construct exactly the same geometry.
// Artwork uses top-left raster coordinates. Local +Y is up on station panels.
const tile=(x,y,w,h,margin=3)=>[(x+margin)/4096,(y+h-margin)/4096,(w-2*margin)/4096,-(h-2*margin)/4096]
export const picture=id=>tile(id%4*512,Math.floor(id/4)*512,512,512,6)
export const monitor=id=>tile(2048+512*(id%4),Math.floor(id/4)*384,512,384,4)
export const gauge=id=>tile(2048+256*(id%8),1536+Math.floor(id/8)*256,256,256,2)
export function graphics(g,paper) {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=4096
  const c=canvas.getContext('2d')
  c.fillStyle='#efe9dc'
  c.fillRect(0,0,4096,4096)
  c.drawImage(paper,0,0,2048,2048)
  for(const {text,style,aspect,x,y,width} of g.signs.values()){
    const [bg,ink]=({
      red:['#ad3523','#ffead3'],black:['#232521','#f5eede'],ink:['#f5f0e2','#252827'],
      warning:['#f1ba52','#252726'],reverse:['#f7f0dd','#b83a24'],sage:['#275e59','#fbf3dc'],
      print:['#d4c8b3','#443d33'],light:['#363d3e','#b1eecc']
    })[style]||['#f5f0e2','#232421']
    c.save()
    c.translate(x,y)
    c.scale(width/512,1)
    c.fillStyle=bg;c.fillRect(0,0,512,64)
    c.font='bold 43px "Arial",sans-serif'
    const span=c.measureText(text).width
    const sx=Math.min(465/span,8.5/aspect)
    c.translate(256,33)
    c.scale(sx,1)
    c.textAlign='center';c.textBaseline='middle'
    c.fillStyle=ink;c.fillText(text,0,0)
    c.restore()
  }
  for(let i=0;i<16;i++){
    c.save();c.translate(2048+512*(i%4),Math.floor(i/4)*384);display(c,i);c.restore()
    c.save();c.translate(2048+256*(i%8),1536+Math.floor(i/8)*256);analog(c,i);c.restore()
  }
  return canvas
}

const PI=Math.PI,TAU=PI*2
const sin=Math.sin,cos=Math.cos
function illustrator(c) {
  function stroke(points,color,w=2,fill=false) {
    c.beginPath()
    points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
    c.lineWidth=w
    if(fill){c.fillStyle=color;c.closePath();c.fill()}
    else {c.strokeStyle=color;c.stroke()}
  }
  function line(x,y,l,h,color){c.fillStyle=color;c.fillRect(x,y,l,h)}
  function box(x,y,w,h,color,width=1.5){
    c.lineWidth=width;c.strokeStyle=color;c.strokeRect(x,y,w,h)
  }
  function text(x,y,s,color,size=14,align='left'){
    c.fillStyle=color;c.textAlign=align;c.textBaseline='middle'
    c.font='bold '+size+'px "Courier New",monospace'
    c.fillText(s,x,y)
  }
  function circle(x,y,r,color,w=1){
    c.beginPath();c.arc(x,y,r,0,TAU)
    c.strokeStyle=color;c.lineWidth=w;c.stroke()
  }
  return {stroke,line,box,text,circle}
}
function display(c,id){
  const {stroke,line,box,text,circle}=illustrator(c)
  let seed=id*379+113
  function noise(){seed=(Math.imul(seed,48271)>>>0)%2147483647;return seed/2147483647}
  const colors=['#a6f5be','#ffc36a','#9cdde0','#f2974b','#bde9a4','#c7e9be','#dfd8ac','#78deb2']
  const hi=colors[id%colors.length]
  const mid=hi+'ab',dim=hi+'46',trace=hi+'20',white='#eaf4d3'
  const captions=['MAPA DOLINY','DRGANIA GRUNTU','MODUŁY BAZY','NASŁUCH','ZASILANIE','ŁĄCZNOŚĆ','SZLAK TERENOWY','PRZEPŁYWY','TERMOSTATY','PASMO 3','FILTRY','SYNC / RX','HODOWLA','MIKROSKOP','WIDMO EMISJI','WSTĘŻNICA']
  line(0,0,512,384,'#091211')
  line(0,0,512,384,hi+'0c')
  box(14,12,484,358,dim)
  line(16,46,480,2,mid)
  text(27,31,String(id+1).padStart(2,'0')+'   '+captions[id],hi,19)
  text(481,31,'HABITAT  21',mid,16,'right')
  text(26,353,'●  REJ   /   K-24',mid,15)
  text(386,352,'T +',hi,16,'right')
  line(16,333,480,2,dim)
  function graph(x,y,w,h,freq,salt,clr){
    const pts=[]
    for(let i=0;i<160;i++){
      const p=i/160
      const t=p*freq*TAU
      const val=sin(t+salt)*.22+cos(t*3.49+salt)*.097+.128*sin(t*7.81)*noise()
      pts.push([x+p*w,y+h*(.5+val)])
    }
    stroke(pts,clr,1.9)
  }
  function grid(x,y,w,h,n,m){
    for(let i=0;i<=n;i++)line(x+i*w/n,y,1,h,trace)
    for(let i=0;i<=m;i++)line(x,y+h*i/m,w,1,trace)
  }
  function bars(x,y,n){
    for(let i=0;i<n;i++) {
      const col=i%3===0?white:mid
      text(x,y+i*20,'P'+(i+8)+'  '+(noise()*78).toFixed(2),col,13)
      const stop=Math.floor(2+7*noise())
      for(let j=0;j<9;j++)line(x+82+j*6,y+i*20-6,4,11,j<=stop?col:trace)
    }
  }
  if(id===15){
    grid(27,65,283,249,12,10)
    c.save();c.translate(154,154);c.rotate(-.179)
    for(let i=0;i<42;i++){
      const t=i/41
      const r=94*Math.sqrt(1-t*t)
      const points=[]
      for(let j=0;j<=32;j++){
        const a=j*TAU/32
        points.push([r*Math.cos(a),r*(.141+.031*sin(11*a))*Math.sin(a)-t*75])
      }
      stroke(points,i===0?white:i%6?dim:mid,i===0?2.45:.942)
    }
    for(let j=0;j<21;j++){
      const a=j*TAU/21,points=[],tail=[]
      const distance=61+72*noise()
      for(let i=0;i<41;i++){
        const b=i*PI/80,t=i/40
        points.push([94*Math.cos(b)*cos(a),13*cos(b)*sin(a)-75*sin(b)])
        tail.push([94*cos(a)*(1-t*.819)+17*sin(a)+t*(12*sin(a+8*t)+9*sin(a+13*t)),13*sin(a)+t*distance])
      }
      stroke(points,hi,j%2?.87:1.55)
      stroke(tail,j%3?hi:'#ffb360',j%3?1.32:2.08)
    }
    c.restore()
    box(44,76,216,96,mid)
    stroke([[205,141],[273,94],[326,94]],white,1.3)
    text(329,87,'P – 07',hi,27)
    text(331,118,'LAGUNA',white,16)
    text(331,147,'4 OKAZY',mid,16)
    bars(330,181,4)
    graph(328,265,151,46,2.4,.51,hi)
  }else if(id===14){
    grid(37,71,428,199,16,8)
    for(let i=0;i<157;i++){
      const x=i/157
      const peak=92*Math.exp(-((x-.326)**2)*513)+147*Math.exp(-((x-.456)**2)*276)+81*Math.exp(-((x-.746)**2)*891)
      const h=7+noise()*23+peak
      line(42+i*2.664,261-h,1.94,h,'hsl('+(257-248*x)+', 71%, 68%)')
    }
    for(let i=0;i<7;i++)text(42+66*i,284,String(400+i*50),white,16)
    line(231,58,1.5,204,white);text(247,78,'536 nm',white,17)
    text(39,310,'PRÓBKA   08 / 21',hi,16)
    text(462,310,'F – 3.8',mid,16,'right')
  }else if(id===13){
    grid(31,60,282,260,11,11)
    circle(170,189,118,mid,2)
    for(let j=0;j<57;j++){
      const a=noise()*TAU,r=Math.sqrt(noise())*96
      const x=170+cos(a)*r,y=189+sin(a)*r,k=4+noise()*14
      circle(x,y,k,dim,3);circle(x,y,k*.86,hi,1)
      circle(x+.25*k,y-.2*k,k*.25,white,1.66)
    }
    line(40,291,63,3,white);text(40,311,'20 μm',white,15)
    text(334,85,'A – 03',hi,23)
    text(334,121,'× 400',white,23)
    bars(333,163,6)
  }else if(id===12){
    grid(25,60,277,256,11,10)
    const o=[96,304]
    for(let i=0;i<42;i++){
      const t=i/42,x=o[0]+87*t+59*t*t,y=o[1]-310*t+69*t*t
      const a=i%2===0?-.395:-1.914
      const r=sin(t*3.1)**.68*91+6
      const pts=[[x,y]]
      for(let j=1;j<=16;j++){
        const k=j/16
        pts.push([x+r*k*cos(a)+sin(k*3.14)*14,y+r*k*sin(a)-sin(k*3.14)*12])
      }
      stroke(pts,hi+'5a',6*sin(t*3.1)+.9);stroke(pts,hi,1.12)
      line(x-1,y,4,8,white)
    }
    box(73,116,166,135,mid)
    text(329,84,'SPORA 7',hi,24)
    text(329,118,'18 D   +42%',white,17)
    bars(329,158,5);graph(329,259,143,52,1.5,.1,hi)
  }else switch(id%6) {
    case 0:{
      // Isohypses follow both banks. Sample stations, the trail and the
      // animated base marker are all located in this same coordinate system.
      grid(24,62,306,252,9,7)
      c.save()
      c.beginPath();c.rect(24,62,306,252);c.clip()
      const stream=y=>162+41*cos(y*.0305)+13*sin(y*.056)-.21*(y-182)
      for(let j=-15;j<=15;j++){
        let pts=[]
        for(let y=60;y<318;y+=2){
          const x=stream(y)+j*(10.7+1.93*sin(y*.031+j*.21)+1.2*sin(y*.091-j*.41))
            +Math.min(1,Math.abs(j)*.25)*(6*sin(y*.081+j*.56)+2.6*cos(y*.177+j*.45))
          pts.push([x,y])
        }
        stroke(pts,j===0?'#84e5e6':j%4===0?mid:dim,j===0?6:j%4===0?1.9:1.28)
      }
      const path=[[56,243],[119,211],[172,178],[201,125],[254,107],[288,132]]
      c.setLineDash([6,5]);stroke(path,white,2.4);c.setLineDash([])
      for(const [x,y] of path){line(x-4,y-4,9,9,'#061211');box(x-4,y-4,9,9,white,2)}
      circle(172,178,12,hi,1.8)
      text(45,76,'N',hi,17,'center')
      stroke([[39,107],[45,87],[51,107],[45,102]],hi,1,true)
      line(253,297,63,3,white);text(282,285,'200 m',white,13,'center')
      c.restore()
      box(24,62,306,252,mid)
      text(348,78,'SEKTOR I',hi,21)
      text(348,106,'H   428 m',white,17)
      text(348,134,'RH        %',mid,18)
      bars(345,166,6)
      graph(344,286,138,39,2.4,.7,hi)
      break
    }
    case 1:{
      for(let j=0;j<3;j++){
        const color=j===1?white:hi
        text(32,79+89*j,['X / 3','Y / 1','Z / 2'][j],color,14)
        text(32,106+89*j,(noise()*38).toFixed(1),mid,17)
        grid(100,62+89*j,372,77,18,4)
        graph(102,62+89*j,372,77,1.9+j*.5,j+id,color)
      }
      break
    }
    case 2:{
      grid(26,65,296,246,12,10)
      const map=diagram(273,202,38,83)
      for(const {room,x,y,w,h} of map.rooms){
        c.beginPath();c.roundRect(x+3,y+3,w-6,h-6,13);c.fillStyle='#0c1918';c.fill()
        c.strokeStyle=hi;c.lineWidth=2;c.stroke()
        line(x+12,y+h-14,w-24,3,dim)
        text(x+w*.5,y+h*.5,room.id,white,19,'center')
        circle(x+w-13,y+15,3,hi,3)
      }
      for(const {at:[x,y],sideways} of map.ports)
        line(x-(sideways?9:4),y-(sideways?4:9),sideways?18:8,sideways?8:18,white)
      text(342,77,'CZUJNIKI',hi,16)
      bars(339,109,9)
      text(342,305,'101.3 kPa',white,19)
      break
    }
    case 3:{
      const cx=170,cy=186
      grid(27,58,292,258,8,7)
      for(let i=1;i<=5;i++)circle(cx,cy,24*i,mid,i%2?1:2)
      for(let i=0;i<64;i++){
        const a=i/64*TAU,r=i%4?117:107
        stroke([[cx+cos(a)*r,cy+sin(a)*r],[cx+cos(a)*124,cy+sin(a)*124]],hi,1.5)
      }
      line(cx-133,cy-1,266,2,hi);line(cx-1,cy-133,2,266,hi)
      stroke([[cx,cy],[cx-75,cy-92],[cx-39,cy-112]],dim,1,true)
      for(let i=0;i<24;i++)line(96+noise()*149,106+noise()*177,3.8,3.8,white)
      box(125,101,29,28,white)
      text(342,94,'032.7',hi,34)
      text(346,129,'SEKTOR  /  A',mid,16)
      bars(339,165,7)
      break
    }
    case 4:{
      for(let row=0;row<2;row++)for(let j=0;j<3;j++){
        const x=28+j*154,y=61+row*134
        box(x,y,145,124,dim);text(x+9,y+18,['U / V','I / A','T / °C','BAT 1','BAT 2','GEN.'][j+row*3],hi,16)
        text(x+9,y+53,(row?28+noise():23+noise()*16).toFixed(2),white,32)
        graph(x+10,y+72,125,41,1.3,5.7*noise(),hi)
      }
      break
    }
    default:{
      text(30,83,'KANAŁ A   /   121.850 MHz',hi,27)
      grid(27,115,452,125,25,5)
      for(let j=0;j<147;j++){
        const h=12+noise()*27+81*Math.pow(Math.max(0,cos(j*.205)),12)
        line(32+3*j,234-h,2,h,j===92?white:hi)
      }
      for(let j=0;j<3;j++)text(36,260+j*22,['12:41:08    ODBIÓR     0.003     +03.6','12:42:10    ODBIÓR     0.007     +03.3','12:44:15    ZAPIS      0.001     +03.1'][j],mid,15)
    }
  }
  for(let i=0;i<384;i+=3)line(0,i,512,1,'#00000051')
  const fall=c.createRadialGradient(254,192,103,254,192,302)
  fall.addColorStop(0,'#00000000');fall.addColorStop(1,'#0405029a')
  c.fillStyle=fall;c.fillRect(0,0,512,384)
}

function analog(c,id){
  const {stroke,line,box,text,circle}=illustrator(c)
  const flip=id%3===0,bg=flip?'#181c1b':'#eee6cf',ink=flip?'#fff5d6':'#20211e'
  line(0,0,256,256,bg)
  circle(128,128,118,ink,1.25)
  for(let i=0;i<=50;i++){
    const a=TAU*(.388+i*.0145)
    const r=i%5?97:85
    const col=i>42?'#cf3e27':ink
    stroke([[128+cos(a)*r,128+sin(a)*r],[128+cos(a)*106,128+sin(a)*106]],col,i%5?1.8:3.1)
    if(i%5===0)text(128+cos(a)*72,128+sin(a)*72,(i/5)*(1+id%3),col,14,'center')
  }
  text(128,160,['kPa','V','A','°C','RPM','O₂','kg','Hz'][id%8],ink,22,'center')
  text(128,193,'M  /  '+(id+41),ink,11,'center')
  const a=TAU*(.55+(id*.1489%1)*.39)
  stroke([[128-sin(a)*4,128+cos(a)*4],[128+cos(a)*99,128+sin(a)*99],[128+sin(a)*4,128-cos(a)*4]],'#cd3920',1,true)
  circle(128,128,6,ink,8)
}
