export const LAB=-6.5, FRONT=-10.9, REAR=5.45, SIDE=2.03, CEIL=2.92, CENTER=1.316
export const SUN=[-1,.55,-.71]
export const ROOMS=[
  {id:'01',name:'Obserwatorium',from:FRONT,to:LAB},
  {id:'02',name:'Pracownia',from:LAB,to:0},
  {id:'03',name:'Kabina',from:0,to:REAR}
]
export const START={x:.163,y:1.425,z:-7.352,yaw:.567,pitch:-.036}
export const VIEWS=[
  {x:-.554,y:START.y,z:-9.243,yaw:-.173,pitch:-.029},
  {x:.429,y:START.y,z:-.708,yaw:.705,pitch:-.070},
  {x:.134,y:START.y,z:.808,yaw:3.119,pitch:-.083},
  {x:.015,y:START.y,z:1.84,yaw:.006,pitch:-.044}
]
export function roomAt(z){return z<LAB?0:z<0?1:2}
export const SUN_B=[-.46,.80,-1]
export const SUN_C=[-1,.218,-.43]
