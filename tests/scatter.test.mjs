import test from 'node:test'
import assert from 'node:assert/strict'
import {scatter} from '../src/render/post.js'
import {UPPER} from '../src/scene/upper-plan.js'

test('Scattering stays finite across the horizon on both decks',()=>{
  const roof=Number(scatter.match(/vec3 hi=vec3\([^,]+,([\d.]+),/)[1])
  assert(roof>=UPPER.y+UPPER.clearance)
  assert(scatter.includes('travel/max(abs(dir)'))
  for(const eye of [1.425,2.95,UPPER.y+1.425]){
    for(const dy of [-1,-.01,-1e-8,-1e-12,0,1e-12,1e-8,.01,1]){
      const travel=dy>=0?roof-eye:eye+.03
      const end=Math.min(48,travel/Math.max(Math.abs(dy),1e-8))
      assert(end>0&&Math.exp(-end*.037)<=1)
      if(Math.abs(dy)<.01)assert.equal(end,48)
    }
  }
})
