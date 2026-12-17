import {STORE} from './scene/plan.js'

// Rows run from the hatch to the pressure cap. Each row has a left and right bay.
export const bays=[
  [{name:'Tlen',contents:'3 butle O₂ · reduktory i przewody'},
   {name:'Pomoc medyczna',contents:'2 apteczki · opatrunki · koce termiczne'}],
  [{name:'Woda',contents:'6 kanistrów wody pitnej · wkłady filtrujące'},
   {name:'Żywność',contents:'Racje liofilizowane · elektrolity · zapas awaryjny'}],
  [{name:'Energia',contents:'4 akumulatory 28 V · przewody · bezpieczniki'},
   {name:'Naprawy',contents:'Łaty do poszycia · uszczelki · narzędzia'}]
]
export const spacing=1.58
export function stockAt(p){
  const c=Math.cos(STORE.yaw),s=Math.sin(STORE.yaw)
  const x=(p.x-STORE.x)*c-(p.z-STORE.z)*s
  const z=(p.z-STORE.z)*c+(p.x-STORE.x)*s
  const dx=-Math.sin(p.yaw-STORE.yaw)
  const side=Math.abs(dx)<.1?(x>0?1:-1):Math.sign(dx)
  // Looking down the aisle selects the adjacent bay on the preferred side.
  const distance=Math.abs(dx)<.4?0:Math.max(0,(side*1.22-x)/dx)
  const hit=z-distance*Math.cos(p.yaw-STORE.yaw)
  return bays[Math.max(0,Math.min(2,1-Math.round(hit/spacing)))][side>0?1:0]
}
