import {random} from '../sim/math'
import {Batch,blend,rgb,scale,type Vec} from './geometry'
import type {Palette} from './materials'

const plaster=[0xecdbb6,0xc5d580,0x71b6ba,0xdb9c8b,0xd3c9af,0xeecc93,0xacc6d5,0xd7afa9].map(rgb)
const concrete=rgb(0xa9a495),cream=rgb(0xefe2c5),shade=rgb(0x635e54),metal=rgb(0x41494b)
const charcoal=rgb(0x363c40)
export const outskirts=[
  {x:64,z:-171,count:4}, {x:83,z:-64,count:3},
  {x:79,z:41,count:5}, {x:58,z:114,count:4}
]

// Low pastel houses and flat terraces seen through the shelterbelt. The
// colours and roof details follow the reference views. No single building
// or address is modelled. Leave a break on the line towards the rising sun.
export function roofline(p:Palette){
  const r=random(674339),b=new Batch()
  for(const [index,cluster] of outskirts.entries()){
    let along=cluster.z
    for(let k=0;k<cluster.count;k++){
      const x=cluster.x+r()*6,z=along
      const floors=2+(r()<.57?1:0),storey=2.94,top=storey*floors+.6
      const d=7+r()*4,w=7.62+r()*4
      const wall=plaster[(index*3+k)%plaster.length]
      const trim=r()<.56?cream:blend(wall,concrete,.6)
      const accent=scale(wall,.79)
      const balcony=r()>.3
      const front=x-d*.5
      const block=(u:number,h:number,v:number,depth:number,height:number,width:number,color:Vec)=>{
        b.box([front+u,h,z+v],[depth,height,width],color)
      }
      block(.5*d,.5*top-.2,0,d,top+.4,w,wall)
      // Parapet, stairwell, cornice and a small return on the roof.
      block(.5*d,top+.065,0,d+.53,.264,w+.54,trim)
      block(.5*d,top+.541,0,d,.75,w,accent)
      block(.5*d,top+.944,0,d+.067,.133,w+.131,cream)
      block(d*.516,top+1.75,w*.22,3.45,1.8,3,wall)
      block(d*.516,top+2.69,w*.22,3.83,.17,3.3,trim)
      block(d*.516-1.738,top+1.96,w*.22,.067,.46,1.27,shade)
      if(r()<.64){
        const tx=x+r()*1.42,tz=z-w*.26
        const tank=r()<.73?charcoal:rgb(0x8eaaae)
        b.tube([[tx,top+.906,tz],[tx,top+1.1,tz],[tx,top+2.23,tz],[tx,top+2.41,tz],[tx,top+2.48,tz]],
          [.64,.73,.73,.596,.22],tank,10)
        for(let q=0;q<3;q++)b.tube([[tx,top+1.36+q*.31,tz],[tx,top+1.43+q*.31,tz]],[.744,.745],scale(tank,1.38),10)
        block(d*.5-.71,top+1.64,-w*.26-.15,.084,1.89,.082,concrete)
      }
      for(let floor=0;floor<floors;floor++){
        const h=.61+floor*storey
        block(0,h+.054,0,.33,.15,w+.4,trim)
        for(let j=0;j<3;j++){
          const v=(j-1)*w*.319
          const pane=blend(metal,shade,r())
          block(-.03,h+1.47,v,.14,1.39,1.68,accent)
          block(-.126,h+1.5,v,.089,1.218,1.461,pane)
          block(-.192,h+1.5,v,.064,1.23,.077,trim)
          block(-.22,h+2.26,v,.73,.149,1.97,cream)
        }
        if(balcony){
          block(-.66,h+.11,-w*.211,1.47,.211,w*.493,concrete)
          block(-1.38,h+.54,-w*.211,.178,.94,w*.493,trim)
          block(-1.38,h+1.02,-w*.211,.22,.121,w*.498,accent)
          for(const side of [-1,1])block(-1.38,h+1.47,-w*.211+side*w*.24,.164,storey,.157,trim)
        }
        for(const side of [-1,1]){
          for(let j=0;j<2;j++)block(d*(.31+.42*j),h+1.46,side*(w*.5+.01),1.19,1.33,.077,shade)
        }
      }
      // Fine Yagi silhouette above a few terraces.
      if(r()<.32){
        const a:Vec=[x,top+1.1,z+1]
        b.tube([a,[x,top+4.1,z+1]],[.033,.022],metal,4)
        b.tube([[x,top+3.87,z],[x,top+3.9,z+1.83]],[.046,.016],metal,4)
      }
      along+=w+1.78+r()*3.32
    }
  }
  b.mesh(p.scene,'Terraces behind the wetland',p.city)
}
