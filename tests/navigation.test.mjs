import test from 'node:test'
import assert from 'node:assert/strict'
import {linkedRoom} from '../src/navigation.js'
import {diagram,ROOMS,PORTS,BIO,localPoint,wallSpans,TANK,START} from '../src/scene/plan.js'
import {acoustics} from '../src/tank-sound.js'

const near=(x,y)=>assert(Math.abs(x-y)<1e-6,`${x} and ${y} should coincide`)
test('Tank sound is local and follows the right axis of the listener',()=>{
  const at=yaw=>acoustics({x:TANK.x-1.09,z:TANK.z,yaw})
  const a=at(0),b=at(Math.PI)
  near(a.pan,-b.pan)
  near(at(-Math.PI/2).pan,0)
  assert(a.pan>.7&&a.signal>.78)
  assert(a.signal>acoustics(BIO.view).signal)
  near(acoustics(START).signal,0)
  near(acoustics({x:BIO.x1+1,z:TANK.z,yaw:0}).room,0)
})
test('Navigation labels and room fragments resolve to stable destinations',()=>{
  for(const r of ROOMS)for(const token of [r.id,String(r.index+1),r.key,r.name.toLocaleUpperCase('pl')]){
    assert.equal(linkedRoom('#'+token),r.index)
  }
  assert.equal(linkedRoom(''),-1)
  assert.equal(linkedRoom('#05xyz'),-1)
  assert.equal(linkedRoom('#laboratorium'),3)
})
test('The control panel and CRT show all capsules and place hatches at shared edges',()=>{
  for(const [w,h,l,t] of [[284,183,13,10],[380,200,0,0]]){
    const map=diagram(w,h,l,t)
    assert.equal(map.ports.length,PORTS.length)
    for(const {room:r,x,y,w:dx,h:dy} of map.rooms){
      assert(x>=l-1e-5&&x+dx<=l+w+1e-5&&y>=t-1e-5&&y+dy<=t+h+1e-5)
      const [cx,cy]=map.project(r.x,r.z)
      near(cx,x+.5*dx)
      near(cy,y+.5*dy)
      const [px,py]=map.project(r.view.x,r.view.z)
      assert(px>x&&px<x+dx&&py>y&&py<y+dy)
      for(const other of ROOMS.slice(r.index+1)){
        const sharedX=Math.min(r.x1,other.x1)-Math.max(r.x0,other.x0)
        const sharedZ=Math.min(r.z1,other.z1)-Math.max(r.z0,other.z0)
        assert(sharedX<1e-5||sharedZ<1e-5,r.key+' overlaps '+other.key)
      }
    }
    for(const [i,p] of PORTS.entries()){
      const {at:[px,py],sideways}=map.ports[i]
      for(const r of [p.a,p.b]){
        const {x,y,w,h}=map.rooms[r.index]
        if(sideways)near(Math.min(Math.abs(y-py),Math.abs(y+h-py)),0)
        else near(Math.min(Math.abs(x-px),Math.abs(x+w-px)),0)
      }
      const rear=localPoint(p.b,0,p.b.length*.5)
      near(rear.x,p.x)
      near(rear.z,p.z)
    }
  }
})
test('The original laboratory branch cuts only the necessary part of the workstation wall',()=>{
  const field=ROOMS[1]
  assert.deepEqual(wallSpans(field,'x1'),[[BIO.z1,field.z1]])
  assert.deepEqual(wallSpans(BIO,'x0'),[])
})

