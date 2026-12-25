import { random,TAU } from '../sim/math'
import { trailX } from '../sim/land'
import { pools } from '../sim/west'
import { add,Batch,blend,minus,offset,place,rgb,scale,unit,up,type Vec } from './geometry'
import {tussock} from './vegetation'
import type { Palette } from './materials'

// The nearer trees have branching trunks and bent, independently oriented
// sprays at the twig tips. The skyline can use a much simpler crown.
export function grove(p:Palette){
  const r=random(478407)
  const peat=new Batch(),grass:number[]=[]
  const bark=rgb(0x645847),lichen=rgb(0x8a886e)
  const greens=[rgb(0x61713c),rgb(0x53602f),rgb(0x76803e),rgb(0x495731)]
  function mound(x:number,z:number,radius:number){
    const n=21,phase=r()*TAU
    for(let j=0;j<5;j++){
      for(let i=0;i<=n;i++){
        const a=i/n*TAU,k=1+.103*Math.cos(3*a+phase)+.17*Math.sin(a*2)+.077*Math.sin(9*a-phase)
        const d=j*.25
        const y=.165-.242*d*d+d*.029*Math.cos(a*7)
        const v=offset([x,y,z],a,k*d*radius,0)
        const normal=unit([Math.cos(a)*d*.47,1,Math.sin(a)*d*.47])
        const id=peat.vert(v,normal,up,-12,z)
        if(j && i)peat.bridge(id-n-2,id-1)
      }
    }
    for(let i=0;i<22;i++){
      const t=.16+.62*r()
      const at=offset([x,.12-.24*t*t,z],r()*TAU,radius*t,0)
      place(grass,at[0],at[1],at[2],r()*TAU,.75+r()*.78,.35+r()*.78,.81+r()*.9)
    }
  }
  for(let row=0;row<5;row++){
    const wood=new Batch(),leaves=new Batch()
    // A bowed three-by-three surface. Its normals follow the crown, so
    // sidelight carries across neighbouring groups of individual leaves.
    function spray(at:Vec,dir:number,lean:number,w:number,h:number,normal:Vec,colour:Vec){
      const variant=Math.floor(r()*4)
      const x:Vec=[Math.sin(dir),.49*r()-.245,-Math.cos(dir)]
      const vertical:Vec=[Math.cos(dir)*Math.sin(lean),Math.cos(lean),Math.sin(dir)*Math.sin(lean)]
      for(let j=0;j<=2;j++)for(let i=0;i<=2;i++){
        const u=i/2,v=j/2,d=.74-v
        const along=add(scale(x,w*(u-.5)),scale(vertical,h*d))
        along[1]+=h*(.079-(u-.5)**2*.17-.16*d*d)
        const n=unit(add(normal,add(scale(x,u-.5),scale(vertical,d*.63))))
        const k=leaves.vert(add(at,along),n,colour,((variant%2)+.01+u*.98)*.5,((variant>>1)+.01+v*.98)*.5,.1+.67*(1-v))
        if(i&&j)leaves.bridge(k-4,k-1)
      }
    }
    function tree(x:number,z:number,h:number){
      const drift=r()*TAU
      const foot:Vec=[x,.08,z]
      const top=offset(foot,drift,h*(.02+.146*r()),h*(.325+.148*r()))
      const core=offset(top,drift,h*.057,h*.284)
      const girth=h*(.019+r()*.015)
      const spread=h*(.316+r()*.213)
      const colour=greens[Math.floor(r()*greens.length)]
      const timber=blend(bark,lichen,r()*.68)
      mound(x,z,h*(.19+.18*r()))
      const t1=offset(blend(foot,top,.16),drift-1,.07,0)
      const t2=offset(blend(foot,top,.45),drift+1,.16,.03)
      const t3=offset(blend(foot,top,.77),drift+.34,.08,0)
      wood.tube([foot,t1,t2,t3,top,blend(top,core,.61),core],
        [1.63,1.07,1,.82,.77,.48,.12].map(n=>n*girth),timber,10,0,1.52)
      for(let i=0;i<7;i++){
        const a=i*2.398+drift
        wood.tube([t1,offset(foot,a,girth*1.2,.167),offset(foot,a,girth*3.5,-.055)],
          [girth*.49,girth*.41,girth*.107],timber,5,0,1.61)
      }
      const count=5+Math.floor(r()*3)
      for(let i=0;i<count;i++){
        const a=i*2.4+drift,rise=i/(count-1)
        const base=rise<.4?blend(t3,top,rise*2.5):blend(top,core,(rise-.4)*.87)
        const arm=spread*(.35+r()*.42)*(1-.45*rise)
        const end=offset(top,a,arm,h*(.08+.189*rise+.17*r()))
        const joint=offset(blend(base,end,.53),a+1.52,h*(r()-.5)*.126,h*(r()-.56)*.071)
        wood.tube([base,blend(base,joint,.42),joint,offset(blend(joint,end,.62),a,.06,.046),end],
          [.69,.48,.39,.25,.137].map(t=>girth*t),timber,6,0,1.64)
        const forks=3+Math.floor(r()*3)
        for(let j=0;j<forks;j++){
          const angle=a+j*2.164+r()*.67
          const point=blend(joint,end,.38+.62*r())
          const tip=offset(end,angle,spread*(.154+.25*r()),h*(.225*r()-.035))
          const bend=offset(blend(point,tip,.64),angle-.84,h*.039,.022)
          wood.tube([point,bend,tip],[.259*girth,.136*girth,.044*girth],timber,5,0,1.87)
          const light=.79+.28*r()+.24*rise
          for(let k=0;k<4;k++){
            const b=k*2.27+angle+r()*.87
            const lift=k===0?.7+r()*.82:r()*.97-.16
            const bud=offset(tip,b,spread*(.064+.19*r()),h*(.19*r()-.062))
            wood.tube([tip,bud],[girth*.092,.002],timber,3)
            const tint=scale(colour,light*(.88+.3*r()))
            const n=unit(add(unit(minus(bud,core)),[Math.cos(b)*.17,.18,Math.sin(b)*.17]))
            const length=h*(.18+r()*.13)
            spray(bud,b,lift,length*1.22,length,n,tint)
            if(k%2===0)spray(bud,b+1.6,lift*.72,length,length*.79,n,scale(tint,.92))
          }
        }
      }
    }
    for(let j=0;j<9;j++){
      const z=-148+row*60+(j+r())*6.53
      let x=trailX(z)-7.3-r()**1.4*23
      // Keep mounds, trunks and the outer crown off the approaches.
      // Re-site entire trees without resampling the rest of the grove.
      for(const pool of Object.values(pools)){
        const reach=Math.abs(z-pool.z)
        const crossing=pool===pools.inlet||pool===pools.grove||pool===pools.south
        if(reach>(crossing?13.9:5.8))continue
        if(x>pool.x-(crossing?10:6.2)&&x<pool.x+(crossing?12.42:6.2)){
          x=pool.x-(crossing?10.5:6.9)-.29*Math.abs(x-pool.x)
        }
      }
      tree(x,z,4.63+r()*5.66)
    }
    wood.mesh(p.scene,'Branches '+row,p.wood)
    leaves.mesh(p.scene,'Twig sprays '+row,p.sprig)
  }
  peat.mesh(p.scene,'Raised islands',p.earth)
  tussock(random(192),false,true).mesh(p.scene,'grass under canopy',p.green,grass)
}
