import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {Lighting,phases} from '../src/render/lighting.js'
import {Blinds} from '../src/render/atmosphere.js'
import {START} from '../src/scene/plan.js'

function setup(){
  let changes=0,probes=0
  const uniforms=Object.fromEntries(['uDay','uRain','uWet','uSky','uBlend','uLamp','uBio','uWork','uFlash','uBlinds','uExposure'].map(n=>[n,{value:0}]))
  uniforms.uSun={value:new Vector3()}
  uniforms.uPower={value:new Vector3()}
  const blinds=new Blinds({add(){}},uniforms)
  const view={blinds,uniforms,photo:{enabled:false},history:5,updateSun(){changes++},capture(){probes++}}
  const lighting=new Lighting(view)
  return {lighting,view,blinds,u:uniforms,sunUpdates:()=>changes,probes:()=>probes}
}
const run=(light,seconds)=>{for(let i=0;i<60*seconds;i++)light.update(1/60,START)}
test('Bioluminescence survives a blackout and relights independently of cabin lamps',()=>{
  const {lighting:l,u}=setup()
  const normal=u.uWork.value,shade=u.uBio.value
  l.observe(true)
  run(l,.53)
  assert(u.uWork.value<normal&&u.uBio.value>shade)
  run(l,2)
  const bright=u.uBio.value
  assert(u.uWork.value<.05&&bright>shade*1.6&&!l.dirty)
  assert.equal(u.uLamp.value,1)
  l.bulbs=0
  run(l,1)
  assert.equal(u.uLamp.value,0)
  assert.equal(u.uWork.value,0)
  assert.equal(u.uBio.value,bright)
  l.observe(false)
  l.bulbs=1
  run(l,1.7)
  assert.equal(u.uBio.value,shade)
  assert.equal(u.uWork.value,normal)
})
test('Night, dawn and noon settle to known light states',()=>{
  const {lighting:l,u,sunUpdates,probes}=setup()
  for(let i=0;i<phases.length;i++){
    l.set(i)
    run(l,3)
    assert.equal(l.phase,i)
    assert(Math.abs(u.uSun.value.length()-1)<.00001)
    assert(Math.abs(u.uSky.value-phases[i].sky)<.00001)
    assert(Math.abs(u.uPower.value.x-phases[i].power[0])<.00001)
    assert(!l.dirty)
  }
  assert(sunUpdates()>0&&probes()>0)
})
test('Rain attenuates direct sunlight, with thunder after the light pulse',()=>{
  const {lighting:l,u,view}=setup()
  const golden=u.uPower.value.length()
  let thunder=0
  l.thunder=()=>thunder++
  l.setRain(3,true)
  run(l,8)
  assert(u.uFlash.value>.02)
  assert.equal(thunder,0)
  assert.equal(l.rain,1)
  assert(u.uPower.value.length()<.05*golden)
  run(l,3)
  assert.equal(thunder,1)
  l.allowLightning=false
  run(l,14)
  assert.equal(thunder,1)
  assert.equal(u.uFlash.value,0)
  l.allowLightning=true
  view.photo.enabled=true
  run(l,14)
  assert.equal(thunder,1)
  assert.equal(u.uFlash.value,0)
  l.setRain(-.1)
  run(l,3)
  assert.equal(l.rain,0)
  assert(Math.abs(u.uPower.value.length()-golden)<1e-5)
})
test('Adjustable blinds cast shadows throughout the travel',()=>{
  const {lighting:l,blinds,u,sunUpdates}=setup()
  assert(!blinds.mesh.visible)
  blinds.set(1)
  run(l,.93)
  const middle=blinds.mesh.count
  assert(blinds.mesh.visible&&middle>=40)
  run(l,1.25)
  assert.equal(blinds.value,1)
  assert.equal(u.uBlinds.value,1)
  assert(blinds.mesh.count>middle&&blinds.mesh.count===275)
  assert(sunUpdates()>30)
  blinds.set(0,true)
  run(l,.05)
  assert.equal(blinds.mesh.count,0)
  assert(!blinds.mesh.visible)
})
test('Automatic cycle visits every phase without discontinuities',()=>{
  const {lighting:l,u}=setup()
  l.auto=true
  let hi=0,lo=3
  for(let i=0;i<60*90;i++){
    const prev=l.phase
    l.update(1/60,START)
    assert(Math.abs(l.phase-prev)<.003)
    hi=Math.max(hi,l.phase)
    lo=Math.min(lo,l.phase)
    assert(u.uExposure.value>0&&Number.isFinite(u.uSun.value.length()))
  }
  assert.equal(hi,3);assert.equal(lo,0)
})
