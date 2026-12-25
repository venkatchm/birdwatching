export type Point = { x:number, y:number, z:number }
export type Box = { min:Point, max:Point }
export const PI = Math.PI, TAU = 2*PI, RAD = PI/180
export const clamp = (x:number, lo=0, hi=1)=>Math.max(lo,Math.min(hi,x))
export const mix = (a:number,b:number,f:number)=>a+(b-a)*f
export const smooth = (a:number,b:number,x:number)=>{
  const t=clamp((x-a)/(b-a))
  return t*t*(3-2*t)
}
export const angle = (yaw:number)=>Math.atan2(Math.sin(yaw),Math.cos(yaw))
export const horizontal = (a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z)
export const distance = (a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)

// Mulberry32. Separate generators for set dressing and each encounter keep
// habitat density changes independent of gameplay.
export function random(seed:number) {
  return ()=>{
    seed=(seed+0x6D2B79F5)|0
    let t=Math.imul(seed^(seed>>>15),seed|1)
    t^=t+Math.imul(t^(t>>>7),t|61)
    return ((t^(t>>>14))>>>0)/4294967296
  }
}

export function segmentInBox(a:Point,b:Point,box:Box) {
  let lo=0,hi=1
  for(const axis of ['x','y','z'] as const){
    const d=b[axis]-a[axis]
    if(Math.abs(d)<1e-8) {
      if(a[axis]<box.min[axis] || a[axis]>box.max[axis]) return false
    } else {
      const t1=(box.min[axis]-a[axis])/d, t2=(box.max[axis]-a[axis])/d
      lo=Math.max(lo,Math.min(t1,t2))
      hi=Math.min(hi,Math.max(t1,t2))
      if(lo>hi)return false
    }
  }
  return hi>0 && lo<1
}
