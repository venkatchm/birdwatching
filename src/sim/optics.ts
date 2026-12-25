import { distance, segmentInBox, type Box, type Point } from './math'
import { additions } from './fauna'
export const firstLight = ['egret','cormorant','wagtail'] as const
export type Original = typeof firstLight[number]
export const species = [...firstLight,...additions] as const
export type Species = typeof species[number]
export type Lens = { at:Point, yaw:number, pitch:number, aspect:number, fov:number, power:number, focus:number }
export type Subject = { id:string, species:Species, center:Point, size:number, hidden:boolean }
export type Framed = Subject & { u:number, v:number, range:number, extent:number, score:number }

export function project(lens: Lens, p:Point){
  const dx=p.x-lens.at.x,dy=p.y-lens.at.y,dz=p.z-lens.at.z
  const cy=Math.cos(lens.yaw),sy=Math.sin(lens.yaw),cp=Math.cos(lens.pitch),sp=Math.sin(lens.pitch)
  const forward=dx*sy+dz*cy
  const z=forward*cp+dy*sp
  const height=2*z*Math.tan(lens.fov*.5)
  return {u:.5+(dx*cy-dz*sy)/(height*lens.aspect),v:.5-(dy*cp-forward*sp)/height,height,z}
}

// Dioptres give a smooth transition from nearby reed tips to the far bank.
export function defocus(power:number,range:number,focus:number){
  return Math.abs(1/Math.max(.2,range)-1/focus)*Math.max(0,power-1)*1.8
}

export function candidates(lens:Lens,subjects:Subject[],solids:Box[],ignoreFocus=false):Framed[] {
  const found:Framed[]=[]
  for(const s of subjects){
    if(s.hidden)continue
    const {u,v,z,height}=project(lens,s.center)
    if(z<.1 || Math.abs(u-.5)>.485 || Math.abs(v-.5)>.485) continue
    const extent=s.size/height
    const radius=Math.hypot((u-.5)*lens.aspect,v-.5)
    const range=distance(lens.at,s.center)
    if(extent<.014 || extent>1.9 || range>145)continue
    if(lens.power>1.2){
      // The player looks through the union of two circular fields. Reject
      // the feathered rim, even when this point is inside the canvas.
      const eyeDistance=Math.hypot((Math.abs(u-.5)-.11)*lens.aspect,v-.5)
      const glass=Math.min(.48,.54*lens.aspect)
      if(eyeDistance>.935*glass)continue
    }
    if(!ignoreFocus && defocus(lens.power,range,lens.focus)>.45)continue
    if(solids.some(box=>segmentInBox(lens.at,s.center,box)))continue
    // Compare the miss from centre in apparent bird lengths. The mere
    // proximity of a distant speck to the centre should not pull the
    // binoculars away from a much larger nearby subject. Cap the benefit
    // once a bird fills the frame and favour proximity on the same ray.
    const score=radius/Math.min(.2,extent)+range*.004
    found.push({...s,u,v,range,extent,score})
  }
  return found.sort((a,b)=>a.score-b.score || a.range-b.range)
}
