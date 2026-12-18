import {CEIL,REAR} from './plan.js'

// The aft cabin stairs run towards +Z. One set of dimensions is used for
// the ceiling cut, physical treads, collision rails and walking surface.
export const UPPER={x0:-2.03,x1:2.03,z0:0,z1:REAR,y:CEIL+.16,clearance:CEIL}
export const STAIRS={x:0,w:.84,z0:1.68,z1:4.12,steps:14}
export const stairLeft=STAIRS.x-STAIRS.w/2,stairRight=STAIRS.x+STAIRS.w/2
export const inStairLane=x=>x>stairLeft&&x<stairRight
export const RAIL=.048
export const isUpperPose=({y})=>y>UPPER.y+.7
// The solid back of the staircase blocks ground-floor access to the
// uppermost treads. Climbers use a separate path through the opening.
export const stairBack=[stairLeft,STAIRS.z1-.10,stairRight,STAIRS.z1]
export const pots=[4.2,5.51,6.82]
export const windows=[
  [0,-10.9,0,3.1,2.03],[-2.03,-8.7,Math.PI/2,3.2,2.2],[2.03,-8.7,-Math.PI/2,3.2,2.2],
  [-2.03,-3.25,Math.PI/2,3.55,3.25],
  [0,5.45,Math.PI,2.72,2.03],
  [5.51,-6.5,0,4.1,3.48],[11.89,-6.5,0,3.3,2.9]
]
export const upperObstacles=[
  [-2.3,-11,-1.89,5.6],[1.89,-2.58,2.2,5.6],[1.89,-11,2.15,-6.36],
  [-2.2,-11.2,2.2,-10.76],[-2.2,5.31,2.2,5.6],
  [2,-6.8,15,-6.36],[2,-2.58,15,-2.2],[14.65,-6.5,15,-2.44],
  ...[0,-6.5].flatMap(z=>[-1,1].map(k=>[k*1.47-.76,z-.29,k*1.47+.76,z+.29])),
  ...[2.03,8.99].flatMap(x=>[-1,1].map(k=>[x-.29,-4.47+k*1.47-.76,x+.29,-4.47+k*1.47+.76])),
  ...[stairLeft,stairRight].map(x=>[x-RAIL/2,STAIRS.z0,x+RAIL/2,STAIRS.z1]),
  [stairLeft,STAIRS.z0-RAIL/2,stairRight,STAIRS.z0+RAIL/2],
  [-.35,-10.32,.35,-9.6],[3.68,-6.5,7.34,-5.75],
  [12.13,-3.4,14.33,-2.44],[10.23,-4,10.75,-3.42],
  [-2,1.1,-1.18,3.5],[1.18,1.1,2,3.5],
  [1.18,-3,2,-.55],[-2,-4.52,-1.18,-2.08],
  [4.3,-3.3,6.72,-2.44],[9.28,-3.3,11.67,-2.44],
  [11,-6.5,13.43,-5.7],[14.19,-5.76,14.8,-3.64],
  ...[-1,1].map(k=>[k*1.44-.42,-9.65,k*1.44+.42,-7.55])
]

export const upperRooms=[
  ['Taras widokowy',0,-7.36,0],
  ['Analityka',0,-3.33,1.52],
  ['Łącznik',.81,4.73,.02],
  ['Hydroponika',5.51,-4.32,0],
  ['Sypialnia',11.77,-4.52,-2.36]
].map(([name,x,z,yaw])=>({name,view:{x,z,yaw,y:UPPER.y+1.425,pitch:-.12}}))
