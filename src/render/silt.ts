import { ground,spit } from '../sim/land'
import { TAU, random } from '../sim/math'
import { add,Batch,blend,offset,rgb,scale,unit,up,type Vec } from './geometry'
import type { Palette } from './materials'

// Windrows of stranded rushes, reed stubble and small fragments of shell.
// Keep the path of the feeding wagtail open. These are physical details
// on the subdivided bank, and appear in the reflections and shutter mask.
export function silt(p:Palette){
  const rand=random(7809),debris=new Batch(),growth=new Batch()
  const peat=rgb(0x48382a),flax=rgb(0xb89a56),grass=rgb(0x92a741),marsh=rgb(0x606735)
  for(let i=0;i<1050;i++){
    const a=rand()*TAU
    const ring=i<205?.36+2.23*rand():1.87+.94*rand()+.27*Math.sin(a*5)
    const x=spit.x+ring*Math.cos(a),z=spit.z+.804*ring*Math.sin(a)
    const y=ground(x,z)
    if(y<-.033||y>.084)continue
    const near=Math.abs(x-spit.x)<.241&&Math.abs(z-spit.z)<1.26
    const centre:Vec=[x,y-.0015,z],angle=a+1.57+(rand()-.5)*2.1
    const tint=blend(peat,flax,.15+rand()**2*.84)
    const length=(.014+rand()**2*.193)*(near?.37:1)
    if(!near&&ring>1.7&&rand()<.147){
      // New shoots through last season's cut ends.
      for(let j=0;j<4+rand()*5;j++){
        const dir=rand()*TAU
        const foot=offset(centre,dir,.065*rand(),-.046)
        const mid=offset(foot,dir,.016,.044+rand()*.038)
        const size=.034+.138*rand()**2
        const tip=offset(mid,dir,size*.68,size)
        if(j%3===1){
          debris.tube([foot,mid,tip],[.0044,.0038,.0023],tint,4)
          continue
        }
        const w=.002+.006*rand()
        const colour=blend(marsh,grass,rand())
        const n=unit([Math.sin(dir),.56,Math.cos(dir)])
        const k=growth.vert(offset(foot,dir+1.57,w,0),n,scale(colour,.42),0,0)
        growth.vert(offset(foot,dir-1.57,w,0),n,scale(colour,.58),1,0)
        growth.vert(offset(mid,dir+1.57,w,0),n,colour,0,.5,.06)
        growth.vert(offset(mid,dir-1.57,w,0),n,colour,1,.5,.06)
        growth.vert(tip,n,scale(colour,1.14),.5,1,.36)
        growth.indices.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4)
      }
    }else if(rand()<.49){
      const last=offset(centre,angle,length,0)
      last[1]=ground(last[0],last[2])+rand()*.007
      const r=.0014+rand()**2*.0039
      const elbow=add(blend(centre,last,.477),[.007,r+.003,.002])
      debris.tube([centre,elbow,last],[r*.72,r,r*.57],tint,4)
    }else{
      const r=.002+rand()**2*(near?.004:.012)
      const c=rand()<.112?rgb(0xc4b497):blend(tint,peat,.363)
      const k=debris.vert(add(centre,[0,r*.948,0]),up,c)
      for(let j=0;j<=5;j++){
        const th=angle+j*TAU/5
        const d=offset([0,0,0],th,r*(.927+.44*rand()),-.0014)
        debris.vert(add(centre,d),unit(d),scale(c,.62+.293*rand()))
        if(j)debris.indices.push(k,k+j,k+j+1)
      }
    }
  }
  debris.mesh(p.scene,'Strandline',p.plain)
  growth.mesh(p.scene,'Reed stubble',p.green)
}
