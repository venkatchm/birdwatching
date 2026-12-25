import type {Species} from '../sim/optics'
import {fauna,isNewBird} from '../sim/fauna'
import {smooth,TAU} from '../sim/math'
import {reach,studyFood} from '../sim/feeding'

export type StudyPose='rest'|'feed'|'glide'|'dry'

// Alternate short turns with still intervals. Birds tend to hold a gaze
// while moving the body. The small rapid return is easiest to see on stilts.
export function glance(t:number) {
  const a=t%6.43
  return .276*(smooth(.587,.77,a)-smooth(1.408,1.676,a))-
    .392*(smooth(2.42,2.583,a)-smooth(3.17,3.45,a))+
    .153*(smooth(3.4,3.523,a)-smooth(4.1,4.28,a))+
    .321*(smooth(5.32,5.536,a)-smooth(5.94,6.192,a))
}

// The tail drops back almost to the mud after the first flick. The
// shorter return follows a few tenths of a second later.
export function flick(t:number) {
  const u=t%3.74
  const pulse=(a:number,d:number)=>smooth(a,a+d*.43,u)*(1-smooth(a+d*.43,a+d,u))
  return .016+.411*pulse(.58,.39)+.253*pulse(1.019,.321)+.312*pulse(2.72,.421)
}

export function examine(id:Species,pose:StudyPose,t:number) {
  const s=isNewBird(id)?fauna[id]:undefined
  const shape=s?.build
  const wag=id==='wagtail',raptor=id==='harrier'
  const fly=pose==='glide',dry=pose==='dry'
  const hz=s?.hz??(wag?10.2:id==='egret'?2.86:4.93)
  // Quarter speed preserves separation between primary tips while the
  // observer orbits the wings. All timings here are illustrative.
  const beat=t*TAU*hz*.25
  const flap=beat+.095*Math.sin(beat*1.21)
  let feed=0,progress=0
  if(pose==='feed'){
    const cycle=wag?1.64:shape==='shore'?2.2:shape==='duck'?4.68:shape==='stork'?5.13:3.93
    const m=studyFood(id)
    if(m){
      progress=(t/cycle+m.contact)%1
      feed=reach(m,progress)
    }else{
      const u=t%cycle/cycle
      feed=1-smooth(.165,.482,u)+smooth(.782,1,u)
    }
  }
  const turn=(dry?1.05:0)+(raptor?1.78:shape==='bittern'?.58:1)*glance(t)+.031*Math.sin(t*1.691)
  const tail=wag?flick(t):id==='commonSand'?-.168*Math.max(0,Math.sin(8.24*t))**2:
    shape==='rail'?.142*Math.sin(5*t):.019*Math.sin(1.76*t)
  const nod=glance(t*1.49)*.189+.035*Math.sin(t*2.71)
  return {feed,progress,fly:+fly,dry:+dry,flap,turn,tail:tail*(1-feed),nod}
}
