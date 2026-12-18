import test from 'node:test'
import assert from 'node:assert/strict'
import {Walk} from '../src/walk.js'
import {UPPER,windows} from '../src/scene/upper-plan.js'
import {Upper,target} from '../src/upper.js'

test('Both stair aisles connect to the sealed terrace and side modules',()=>{
  for(const sign of [-1,1]){
    const w=new Walk([])
    w.reset({x:sign*.81,z:4.71,y:UPPER.y+1.425,yaw:0,pitch:0})
    const move=(key,n)=>{
      w.clear()
      w.keys.add(key)
      for(let i=0;i<n;i++)w.update(1/60)
    }
    move('KeyW',141)
    assert(w.pose.z<1.3)
    move(sign===1?'KeyA':'KeyD',31)
    move('KeyW',209)
    assert(Math.abs(w.pose.z+4.47)<.24)
    move('KeyD',440)
    assert(w.pose.x>11)
    move('KeyA',440)
    move('KeyW',255)
    assert.equal(target(w.pose),'scope')
    assert(w.pose.z> -9.61)
    move('KeyD',29)
    move('KeyW',100)
    assert(w.pose.z> -10.76 && w.pose.z< -10)
    assert.equal(target({...w.pose,x:1.04}),'blind')
    assert.equal(windows.length,7)
  }
})

test('Independent crops need water and light, produce oxygen and food',()=>{
  const vector={value:{fromArray(){}}}
  const d=Object.assign(Object.create(Upper.prototype),{
    mode:'crop',i:0,water:[0,0,0],lit:[0,0,0],oxygen:20.6,food:0,
    view:{uniforms:{uGrow:vector,uWater:vector}},draw(){}
  })
  d.key('KeyV')
  d.tick(1)
  assert.equal(d.water[0],25)
  d.key('KeyX')
  for(let i=0;i<25;i++)d.tick(1)
  assert.deepEqual(d.water,[0,0,0])
  assert(d.oxygen>20.6)
  assert.equal(d.food,1)
  d.mode='scope'
  d.mag=2
  d.key('Equal')
  assert.equal(d.camera({}).mag,3)
  d.change(15)
  assert.equal(d.mag,12)
  d.change(-15)
  assert.equal(d.mag,1)
})
