import {details} from './details.js'
import {Forge} from './forge.js'
import {hull} from './hull.js'
import {fieldRoom} from './lab.js'
import {biolab} from './biolab.js'
import {storage} from './storage.js'
import {ROOMS} from './plan.js'
import {bridge} from './bridge.js'
import {cabin} from './cabin.js'
export function station(options){
  const g=new Forge(options)
  hull(g)
  // Keep the original three fitted interiors in world space. New capsules
  // get local coordinates and independent random streams for set dressing.
  g.rnd=1976637363;fieldRoom(g)
  g.rnd=3058206433;bridge(g)
  g.rnd=134568430;cabin(g)
  g.rnd=883283239
  details(g)
  const interiors={biolab,storage}
  for(const r of ROOMS.slice(3)){
    const build=interiors[r.key]
    if(!build)throw Error('Missing interior for '+r.key)
    g.rnd=41003+r.index*739
    g.at(r.x,0,r.z,[0,r.yaw,0],()=>build(g,r))
    g.finishOptics()
  }
  return g
}
