import {upperRooms,isUpperPose} from './scene/upper-plan.js'
import {diagram,ROOMS,roomAt} from './scene/plan.js'

// World Z is horizontal on both the navigation chart and the forward CRT.
// Only the location marker moves. The geometry is rebuilt from the room
// registry when the offline file is opened, including all new branches.
export class Navigation {
  constructor(map,list,choose) {
    this.map=map
    this.plan=diagram(284,183,13,10)
    const grid=`<defs><pattern id="grid" width="13" height="13" patternUnits="userSpaceOnUse"><path d="M13 0H0V13" fill="none" stroke="#f8edc7" stroke-opacity=".087" stroke-width=".69"/></pattern></defs>
      <rect width="310" height="205" fill="url(#grid)" stroke="none"/>`
    const frames=this.plan.rooms.map(({room,x,y,w,h})=>`
      <g data-module="${room.index}" class="module">
        <rect x="${x+2.6}" y="${y+2.6}" width="${w-5.2}" height="${h-5.2}" rx="${Math.min(w,h)*.191}"/>
        <path d="M${x+10} ${y+8}h${w-20}m0 ${h-16}h${20-w}" />
        <text x="${x+w/2}" y="${y+h/2+4}">${room.id}</text>
      </g>`).join('')
    const ports=this.plan.ports.map(({at:[x,y],sideways})=>`
      <g class="port" transform="translate(${x} ${y}) rotate(${sideways?90:0})">
        <rect x="-5.5" y="-10" width="11" height="20" rx="1.85"/>
        <path d="M-2.5 -8V8 M2.5 -8V8"/>
      </g>`).join('')
    const scale=2*this.plan.scale
    map.innerHTML=grid+frames+ports+`
      <g class="measure" transform="translate(22 174)">
        <path d="M0 -3V3 M0 0h${scale}m0 -3V3"/><text x="${scale/2}" y="-8">2 m</text>
      </g>
      <g id="positionMark">
        <path d="M0 0L-25 -14A29 29 0 0 0 -25 14Z" fill="#ffc599" opacity=".17" stroke="none"/>
        <circle r="5" fill="#ffd7a8" stroke="#4a3720" stroke-width="1.65"/>
        <path d="M-8 -3L-12 0L-8 3" stroke="#fff4dd" stroke-width="2"/>
      </g>`
    this.marker=map.querySelector('#positionMark')
    this.items=ROOMS.map(room=>{
      const shape=map.querySelector('[data-module="'+room.index+'"]')
      const row=document.createElement('button')
      row.dataset.room=room.id
      row.innerHTML=`<span>${room.id}</span><strong>${room.name}</strong><small>Tu jesteś</small>
        <svg viewBox="0 0 18 18" aria-hidden="true"><path d="M2 9h12m-5-5 5 5-5 5"/></svg>`
      const high=val=>{
        row.classList.toggle('highlight',val)
        shape.classList.toggle('highlight',val)
      }
      for(const obj of [shape,row]){
        obj.onclick=()=>choose(room.index)
        obj.onpointerenter=()=>high(true)
        obj.onpointerleave=()=>high(false)
      }
      row.onfocus=()=>high(true)
      row.onblur=()=>high(false)
      list.append(row)
      return {row,shape}
    })
  }
  update(p){
    const upper=isUpperPose(p)
    if(this.upper!==upper){
      this.upper=upper
      this.items.forEach(({row},i)=>{
        row.querySelector('strong').textContent=(upper?upperRooms:ROOMS)[i].name
      })
    }
    const active=roomAt(p.x,p.z)
    const [x,y]=this.plan.project(p.x,p.z)
    this.marker.setAttribute('transform',`translate(${x} ${y}) rotate(${p.yaw*180/Math.PI})`)
    this.items.forEach(({shape,row},i)=>{
      const current=active===i
      row.setAttribute('aria-current',current?'location':'false')
      shape.classList.toggle('current',current)
      // Hide the diagram number underneath the marker, keeping it on the row.
      const r=this.plan.rooms[i]
      shape.querySelector('text').style.opacity=current&&Math.abs(r.x+r.w/2-x)<27&&Math.abs(r.y+r.h/2-y)<15?'0':'1'
    })
  }
}
export function linkedRoom(hash){
  const key=hash.replace(/^#/,'').toLocaleLowerCase('pl')
  if(!key)return -1
  return ROOMS.findIndex(r=>r.id===key||String(r.index+1)===key||r.key===key||r.name.toLocaleLowerCase('pl')===key)
}
