export type Quality='high'|'balanced'|'light'|'auto'

// A narrow desktop window, a high-DPI Mac, an iPad and a touch laptop
// should all retain their existing presets. Check the phone in both
// orientations rather than using viewport width as a device identifier.
export function iPhoneSafari(ua:string,coarse:boolean,dpr:number){
  return coarse && dpr>=2 && /\biPhone\b/.test(ua) &&
    /\bVersion\/[\d.]+ Mobile\/\S+ Safari\//.test(ua)
}
export function retinaPhone(coarse=matchMedia('(pointer:coarse)').matches){
  return iPhoneSafari(navigator.userAgent,coarse,devicePixelRatio)
}
export function initialQuality(stored:string|null,coarse:boolean,phone:boolean):Quality {
  if(stored==='light'||stored==='balanced'||stored==='high')return stored
  return phone?'auto':coarse?'light':'high'
}

const presets={
  high:{scale:1.5,pixels:2800000,mirror:.64,samples:4},
  balanced:{scale:1.25,pixels:1550000,mirror:.48,samples:2},
  light:{scale:1,pixels:760000,mirror:.32,samples:1}
}

// Spend the phone's extra pixels on the image itself. Stacking desktop
// multisampling and a large reflection pass on a 3x surface is expensive.
export function fieldSettings(mode:Quality,phone:boolean,automaticScale:number){
  if(mode==='auto')return {...presets.light,scale:automaticScale,pixels:3000000}
  if(!phone||mode==='light')return presets[mode]
  return mode==='high'?{scale:3,pixels:3000000,mirror:.4,samples:1}
    :{scale:2,pixels:1550000,mirror:.32,samples:1}
}

// Account for sustained frame pressure without reacting to a single new
// model, camera shutter or orientation change. A steady 30 Hz is healthy.
export class PhoneResolution {
  private readonly steps:number[]
  private index=0
  private seconds=0
  private frames=0
  private slow=0
  private fast=0
  fps?:number
  constructor(dpr:number,private automatic=true){
    this.steps=[3,2,1.5,1].filter(n=>n<=dpr)
  }
  get scale(){return this.steps[this.index]}
  sample(dt:number){
    if(dt<=0)return false
    this.seconds+=dt
    this.frames++
    if(this.seconds<1)return false
    const fps=this.fps=this.frames/this.seconds
    this.seconds=this.frames=0
    if(!this.automatic)return false
    this.slow=fps<27?this.slow+1:0
    this.fast=fps>50?this.fast+1:0
    if(this.slow>=2 && this.index<this.steps.length-1)this.index++
    else if(this.fast>=15 && this.index>0)this.index--
    else return false
    this.slow=this.fast=0
    return true
  }
}
