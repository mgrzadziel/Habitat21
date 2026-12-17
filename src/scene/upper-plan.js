import {CEIL,REAR} from './plan.js'

// The aft cabin stairs run towards +Z. One set of dimensions is used for
// the ceiling cut, physical treads, collision rails and walking surface.
export const UPPER={x0:-1.94,x1:1.94,z0:1.28,z1:REAR-.08,y:CEIL+.16,clearance:2.39}
export const STAIRS={x:.136,w:1.16,z0:2.15,z1:4.19,steps:14}
export const stairLeft=STAIRS.x-STAIRS.w/2,stairRight=STAIRS.x+STAIRS.w/2
export const inStairLane=x=>x>stairLeft&&x<stairRight
export const RAIL=.048
export const isUpperPose=({y})=>y>UPPER.y+.7
// The solid back of the staircase blocks ground-floor access to the
// uppermost treads. Climbers use a separate path through the opening.
export const stairBack=[stairLeft,STAIRS.z1-.10,stairRight,STAIRS.z1]
export const upperObstacles=[
  // Outside faces of the upper cabin enclosure.
  [UPPER.x0-1,UPPER.z0-1,UPPER.x0,UPPER.z1+1],
  [UPPER.x1,UPPER.z0-1,UPPER.x1+1,UPPER.z1+1],
  [UPPER.x0-1,UPPER.z0-1,UPPER.x1+1,UPPER.z0],
  [UPPER.x0-1,UPPER.z1,UPPER.x1+1,UPPER.z1+1],
  // Guardrails: the aft end is left open to connect to the landing.
  ...[stairLeft,stairRight].map(x=>[x-RAIL/2,STAIRS.z0,x+RAIL/2,STAIRS.z1]),
  [stairLeft,STAIRS.z0-RAIL/2,stairRight,STAIRS.z0+RAIL/2],
]
