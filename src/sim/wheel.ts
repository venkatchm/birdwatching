import { clamp, mix, smooth, TAU, type Point } from './math'

// The two sandpiper lines fly low, the stilts make one broad wheel and
// the larger egrets lift later over them. Timings and tracks are an
// interpretation of a mixed-flock flush, not measurements from the site.
const routes = {
  peeps:  {start:15.14,duration:8.88,scale:.816,depth:8.4,alt:1.56,x:-48,z:-12.6},
  stilts: {start:14.19,duration:11.68,scale:1,depth:11.94,alt:3.39,x:-47,z:-11},
  herons: {start:18.16,duration:12.24,scale:1.09,depth:12.75,alt:5.37,x:-40,z:-3.5},
  single: {start:0,duration:6.94,scale:.4,depth:11,alt:2.37,x:0,z:0}
}
export type Formation=keyof typeof routes
export function launchYaw(group:Formation){
  return Math.atan2(3.3,-routes[group].depth)
}
export const lapTime=(group:Formation)=>routes[group].duration

// Integral of a trapezoidal speed profile. In particular the distance moved
// on the last tick approaches zero, regardless of the starting position.
function lap(time:number,seconds:number){
  const launch=.868,brake=1.32
  const t=clamp(time,0,seconds),left=seconds-t,total=seconds-(launch+brake)*.5
  return t<launch?t*t/(2*launch*total):left<brake?1-left*left/(2*brake*total):(t-.5*launch)/total
}

export function wheel(at:Point,from:Point,home:Point,group:Formation,
                      time:number,duration:number,alarm:number,phase:number){
  const solo=group==='single'
  const r=routes[group]
  const f=clamp(time/duration)
  // Neighbours follow the same turn signal as the flock gathers after
  // take-off. Preserve each bird's position within its string. Independently
  // offset circles can overtake each other at the far end of the pool.
  const gather=solo?0:smooth(0,.386,f)*(1-smooth(.615,1,f))
  const u=mix(lap(time,duration),lap(time+alarm-r.start,r.duration),gather)
  const a=TAU*u,wave=Math.sin(a),out=1-Math.cos(a)
  const lax=solo?0:(home.x-r.x),laz=solo?0:(home.z-r.z)
  const spread=out*.5
  const dx=r.scale*(12.5*out+wave*3.3)+spread*(.281*lax-.188*laz+.148*Math.sin(phase+a))
  const dz=r.scale*(-r.depth*wave+out*2.11)+spread*(.228*laz+.212*lax+.14*Math.cos(phase+a))
  at.x=mix(from.x,home.x,u)+dx
  at.z=mix(from.z,home.z,u)+dz
  const lift=smooth(0,.21,f)*(1-smooth(.735,1,f))
  const ripple=Math.sin(a*2.13+phase)*.242+Math.sin(phase)*.369
  at.y=mix(from.y,home.y,u)+lift*(r.alt+ripple+.52*spread-.064*lax+.056*laz)
}
