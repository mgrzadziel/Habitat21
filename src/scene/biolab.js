import {PI,H} from './forge.js'
import * as M from './materials.js'
import {both,wireLoom} from './metal.js'
import {SIDE,LAB} from './plan.js'
import {cooling} from './details.js'
import {instrumentation} from './lab.js'
import {vat} from './vat.js'
import {workstations} from './workstations.js'
import {collections} from './collections.js'
export function biolab(g,r){
  // Facing the far pressure cap, the old equipment bay is now on the left.
  const shift=r.length/2-3.184
  g.at(-SIDE,0,shift,[0,H,0],()=>instrumentation(g))
  g.section('Wymiennik ciepła',()=>g.at(0,0,LAB/2+shift,[0,PI,0],()=>cooling(g)))
  vat(g,-1.59)
  workstations(g)
  collections(g)
  g.section('Obwód sali 04',()=>{
    // A feed across the ceiling joins the older transfer racks with
    // the two wet benches. Accessible from either face of the threshold.
    for(let i=0;i<3;i++){
      const z=1.469+i*.087
      g.cyl([M.black,M.copper,M.gunmetal][i],0,2.685,z,.032,2.683,'x',12)
      for(const k of both)g.cyl(M.nickel,k*.816,2.685,z,.04,.063,'x',12)
    }
    wireLoom(g,[[-1.331,2.164,.932],[-1.153,2.281,.991],[-.882,2.571,1.231],
      [-.414,2.534,1.376],[.31,2.406,1.482],[.815,2.491,1.556],[1.359,2.404,1.702]],
      6,.01,[M.black,M.rust,M.sand,M.steel,M.black,M.red],'z')
    for(const k of both){
      for(let j=0;j<7;j++){
        const z=2.535-.488*j
        g.box(j===0||j===6?M.mustard:M.sand,k*.778,.00063,z,.013,.0011,.37)
      }
      g.at(k*.579,.0012,2.709,[-H,0,0],()=>{
        g.text(M.sand,0,0,0,.279,.043,'04   /   LAB','black')
      })
    }
  })
}
