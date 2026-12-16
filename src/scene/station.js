import {details} from './details.js'
import {Forge} from './forge.js'
import {hull} from './hull.js'
import {laboratory} from './lab.js'
import {bridge} from './bridge.js'
import {cabin} from './cabin.js'
import {exterior} from './exterior.js'
export function station(options){
  const g=new Forge(options)
  hull(g)
  laboratory(g)
  bridge(g)
  cabin(g)
  details(g)
  exterior(g)
  return g
}
