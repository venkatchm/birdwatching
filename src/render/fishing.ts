import type {Mesh} from '@babylonjs/core/Meshes/mesh'
import {type Bird} from '../sim/birds'
import {random,TAU,clamp} from '../sim/math'
import {Batch,place,up,type Vec} from './geometry'
import type {Palette} from './materials'
import type {BirdView} from './birdView'

import {Catches} from './catches'
import type {Wakes} from './wakes'

export class Fishing {
  readonly food:Catches
  private splash:Mesh
  private pool:Float32Array
  private count=0
  private drops:{vx:number,vy:number,vz:number,size:number,delay:number}[]=[]
  constructor(p:Palette){
    this.food=new Catches(p.scene)
    const b=new Batch(),matrices:number[]=[],rand=random(259)
    b.vert([0,1,0],up,up)
    b.vert([0,-1,0],[0,-1,0],up)
    for(let i=0;i<5;i++){
      const a=i*TAU/5,n:Vec=[Math.sin(a),0,Math.cos(a)]
      const k=b.vert(n,n,up),j=i===4?2:k+1
      b.indices.push(0,k,j,1,j,k)
    }
    for(let i=0;i<27;i++){
      const q=TAU*rand(),d=.091+.83*rand()
      this.drops.push({vx:d*Math.sin(q),vy:.46+rand()*1.37,vz:d*Math.cos(q),size:.001+rand()*.0026,delay:rand()*.087})
    }
    for(let i=0;i<520;i++)place(matrices,0,0,0,0,.003)
    this.splash=b.mesh(p.scene,'Droplets',p.dew)
    this.pool=new Float32Array(matrices)
    this.splash.thinInstanceSetBuffer('matrix',this.pool,16,false)
    this.splash.alwaysSelectAsActiveMesh=true
    this.splash.setEnabled(false)
  }
  begin(){this.count=0;this.food.begin()}
  private drop(x:number,z:number,vx:number,vy:number,vz:number,t:number,size:number){
    if(t<=0||this.count*16>=this.pool.length)return
    const h=t*(vy-4.905*t)
    if(h<0)return
    const a=this.pool,j=16*this.count++
    a[j+12]=x+t*vx
    a[j+13]=h
    a[j+14]=z+t*vz
    a[j]=a[j+10]=size
    a[j+5]=size*1.53
  }
  // One pooled buffer serves both foot splashes and smaller bill strikes.
  disturb(contact:NonNullable<Bird['impact']>,phase:number){
    const {x,z,age,force}=contact
    const cos=Math.cos(phase),sin=Math.sin(phase)
    const amount=Math.min(24,12*force)
    for(let i=0;i<amount&&this.count<493;i++){
      const d=this.drops[i]
      const vx=d.vx*cos-d.vz*sin,vz=d.vz*cos+d.vx*sin
      this.drop(x,z,vx,d.vy*(.64+.38*force),vz,age-d.delay,d.size*(1.29+.35*force))
    }
  }
  strike(b:Bird,view:BirdView,wakes:Wakes){
    const m=b.meal
    if(!m)return
    this.food.add(m,view)
    // A flying kingfisher already left a fixed impact at water entry.
    if(!m.wet||m.plunge)return
    const age=(view.bill.progress-m.contact)*m.seconds
    if(age<0||age>1.34)return
    const {x,z}=view.bill.target
    const force=clamp(m.length*8.4,.147,1.24)*(b.habitat==='lagoon'?.57:1)
    wakes.strike(x,z,age,force)
    if(age>.53||force<.224)return
    for(let i=0;i<Math.min(27,force*23);i++){
      const d=this.drops[i]
      this.drop(x,z,d.vx*force,d.vy*Math.sqrt(force),d.vz*force,age-d.delay,d.size*force)
    }
  }
  finish(){
    const {splash}=this
    this.food.finish()
    splash.setEnabled(this.count>0)
    if(this.count){
      splash.thinInstanceCount=this.count
      splash.thinInstanceBufferUpdated('matrix')
    }
  }
}
