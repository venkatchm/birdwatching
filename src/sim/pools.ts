import {mix,smooth} from './math'

// Composed feeding depths within the surveyed water cover. They give each
// group enough room to feed without moving the original diver channels.
// [x,z,half-width,half-length,bed elevation,edge feather in metres]
export const shelves=[
  [-47.2,-11.4,6.6,7.9,-.036,2.7], // Long pool. Thin rim of wet silt to the west
  [-38.5,-47.5,4.4,8.9,-.048,3.5], // heron feeding line
  [-40.8,-3.9,4.3,3.7,-.043,1.7],
  [-48.4,-29.9,1.3,1.31,.019,1.8],
  [-64.4,6.6,2.06,2.94,.028,2.16],
  [-62.5,13,2.4,4,-.024,1.5],
  [-55,22.5,6.1,5.15,-.641,3.3],
  [-58,36.9,1.32,1.47,.016,2.17],
  [-57.25,44.4,1.84,2.61,-.021,1.79],
  [-58.45,53.7,2.13,1.81,-.029,1.93],
  [-65.6,60.98,1.93,2.46,-.016,2.36],
  [-69.5,67.1,1.68,2.24,-.013,2.15],
  [-73.1,76.9,4.12,4.71,-.106,2.15], // pad raft above water
  [-70.4,87.8,5.22,3.77,-.84,2.79],
  [-64.6,99.1,3.61,2.09,-.056,2.62],
  [-57.3,108,2.26,1.88,-.022,2.25],
  [-51.3,124,5.93,5.48,-.495,2.81],
  [-65.6,-68,5.75,4.1,-.622,3.41],
  [-65.3,-82.6,5.12,3.86,-.544,3.27],
  [-60.9,-94.1,4.33,3.52,-.526,2.85],
  [-58.61,-109.2,4.01,3.61,-.023,2.35],
  [-60.32,-124.3,4.16,4.23,-.055,2.45],
  [-65.38,-73.4,1.78,1.62,-.017,1.52],
  [-60.9,29.63,1.59,1.82,.026,1.58],
  [-54.01,-110.72,1.39,1.26,-.022,1.57]
]
const byRow=Array.from({length:320},(_,j)=>shelves.filter(([,z,,h,,margin])=>Math.abs(z-j+160)<h+margin+1))
export function shelfHeight(x:number,z:number,fine:number,bed:number){
  if(x> -29||x< -81||z< -136||z>139)return bed
  const row=byRow[Math.floor(z+160)]
  for(let i=0;i<row.length;i++){
    const [u,v,w,h,y,r]=row[i]
    const dx=Math.abs(x-u)-w,dz=Math.abs(z-v)-h
    if(dx>r||dz>r)continue
    let d=Math.sqrt(Math.max(0,dx)**2+Math.max(0,dz)**2)
    let level=y
    if(u===-48.4){
      // A narrow tongue of silt breaks into two shallow cuts at the tip.
      const a=x-u,b=z-v
      d=Math.max(0,Math.hypot(a*.96,b+.27*Math.sin(a*2.73))-1.02+.12*Math.cos(z*5.4))
      level+=.011*Math.sin(x*3.2-z*2.9)
    }
    if(u===-47.2){
      level-=.022*Math.sin(.69*z+.47*x)
      level+=.055*smooth(.1,1,-.33*(x+49.31))
    }
    if(u===-38.5)level+=.057*Math.sin(z*.703+x*.81)
    if(u===-40.8)level+=.039*Math.cos(z*1.07+x*.72)
    if(u===-58.61)level+=.024*Math.sin(z*.52-x*.72)
    const f=.85+.149*Math.sin(z*1.3+x*.81)
    bed=mix(level+fine*(y<-.1?.82:.145),bed,smooth(.04,r*f,d))
  }
  return bed
}

export const roost={x:-51.4,y:1.62,z:-3.29}
export const islands=[
  {x:-21,z:-53,width:7.57,height:9.27},
  {x:-38,z:28,width:7.6,height:9.7},
  {x:-43.8,z:83.4,width:5.31,height:7.6}
]
// Small authored thickets. The open side of each has a line of sight from
// a nearby bend, and a deeper retreat for secretive birds.
export const hides=[
  {x:-64.4,z:6.6,side:1,depth:1.26},
  {x:-57.9,z:36.9,side:-1,depth:1.51},
  {x:-57.25,z:44.4,side:1,depth:1.66},
  {x:-58.45,z:53.7,side:-1,depth:1.39},
  {x:-65.6,z:60.98,side:1,depth:1.52},
  {x:-69.5,z:67.1,side:-1,depth:1.39},
  {x:-57.3,z:108,side:1,depth:1.32}
]
export const tangles=[
  {x:-65.38,z:-73.4,side:1,depth:1.16},
  {x:-60.9,z:29.63,side:-1,depth:1.42}
]
