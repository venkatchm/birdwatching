import { Bird, DT } from './birds'
import { angle, clamp, mix, smooth, type Point } from './math'
import { roost } from './pools'

export type Passage='watch'|'patrol'|'alarm'|'turn'|'landing'|'quiet'
export const moments:Record<Passage,number>={watch:0,patrol:8,alarm:14,turn:18,landing:24,quiet:30}
export const phases=Object.keys(moments) as Passage[]
export const encounterSeconds=68

/** Encounter time belongs to the simulation, independent of wall time and
 * weather. Start when the player reaches the bend. The bird never chases
 * the walker. Leave the long pool and it finishes a circuit unobserved. */
export class Rising {
  age=-1
  phase:Passage='watch'
  circuits=0
  private ticks=-1
  step(observer:Point) {
    const nearby=observer.z> -16.7&&observer.z<4
    if(this.ticks<0&&!nearby)return
    this.ticks++
    if(this.ticks>=encounterSeconds/DT){
      this.circuits++
      this.ticks=nearby?0:-1
    }
    this.age=this.ticks<0?-1:this.ticks*DT
    const t=this.age
    this.phase=t<8?'watch':t<14?'patrol':t<18?'alarm':t<24?'turn':t<30?'landing':'quiet'
  }
}

// Time, easting, height of feet datum, northing. A high outside turn
// precedes the low upwind pass. Twice across the water, then back to timber.
const course=[
  [0,roost.x,roost.y,roost.z],[.78,-49.5,1.67,-.67],[2.2,-42.6,3.56,5.2],
  [3.21,-36.8,4.7,5.62],[4.43,-34.4,4.14,1.23],[5.72,-36.98,2.81,-5.5],
  [7.19,-44.15,2.91,-11.3],[8.49,-48.8,4.04,-18.2],[10.12,-45.2,5.23,-24.9],
  [11.51,-37.3,6.47,-24.1],[13.39,-30.93,4.22,-14.71],[15.6,-24.1,2.31,-3.26],
  [18.7,-21.67,3.12,14.6],[20.36,-27.53,4.27,21.13],[22.2,-37.58,3.75,18.2],
  [25.14,-47.41,2.13,4.3],[26.59,-51.07,1.91,-2.34],[27,roost.x,roost.y,roost.z]
]
function path(t:number,k:number){
  let i=0
  t=clamp(t,0,27)
  while(i<course.length-2 && course[i+1][0]<t)i++
  const a=course[i-1]??course[i],b=course[i],c=course[i+1],d=course[i+2]??c
  const h=c[0]-b[0],u=(t-b[0])/h
  const m0=(c[k]-a[k])*h/(c[0]-a[0]),m1=(d[k]-b[k])*h/(d[0]-b[0])
  return mix(b[k],c[k],(3-2*u)*u*u)+u*(1-u)*(m0*(1-u)-m1*u)
}
const heading=(t:number)=>Math.atan2(path(t+.028,1)-path(t-.028,1),path(t+.028,3)-path(t-.028,3))

export class Quartering extends Bird {
  constructor(seed:number,private episode:Rising){
    super('watcher','harrier','watch',roost,seed)
    this.yaw=2.85
  }
  step(){
    this.age+=DT
    const t=this.episode.age-moments.patrol
    if(t<0||t>=27){
      if(this.state==='fly'){
        this.change('rest',30)
        Object.assign(this,roost)
      }
      this.bank=0
      // Face south across the waders. Pivot on the feet just before
      // pushing off in the opposite direction.
      const watch=2.85+Math.sin(this.age*.296+this.phase)*.318
      const push=t<0&&this.episode.age>=0?smooth(-1.15,-.03,t):0
      this.turn(mix(watch,heading(0),push),push>0?.158:.014)
      return
    }
    if(this.state!=='fly')this.change('fly',27)
    this.age=t
    this.x=path(t,1)
    this.y=path(t,2)
    this.z=path(t,3)
    this.yaw=heading(t)
    this.bank=clamp(angle(heading(t+.21)-heading(t-.21))*1.26,-.84,.84)*smooth(.15,1,t)*(1-smooth(25,26.9,t))
  }
}
