import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture'
import { Texture } from '@babylonjs/core/Materials/Textures/texture'
import { Constants } from '@babylonjs/core/Engines/constants'
import type { Scene } from '@babylonjs/core/scene'
import type { Bird } from '../sim/birds'
import { fauna, isNewBird } from '../sim/fauna'

// Local spatial grid of moving wave emitters. Each cell holds two nearby
// sources in full precision. Water and mud shaders sample the local cell
// instead of testing every individual in the basin for every fragment.
const columns=80,rows=64
export class Wakes {
  private readonly pixels=new Float32Array(columns*rows*8)
  private readonly distances=new Float32Array(columns*rows*2)
  private readonly map:RawTexture
  private x=0
  private z=0
  constructor(scene:Scene){
    this.map=RawTexture.CreateRGBATexture(this.pixels,columns*2,rows,scene,false,false,
      Texture.NEAREST_SAMPLINGMODE,Constants.TEXTURETYPE_FLOAT)
    this.map.wrapU=this.map.wrapV=Texture.CLAMP_ADDRESSMODE
  }
  get texture(){return this.map}
  begin(x:number,z:number){
    this.x=Math.floor(x)-columns/2
    this.z=Math.floor(z)-rows/2
    this.pixels.fill(0)
    this.distances.fill(Infinity)
  }
  add(b:Bird,p:Pick<Bird,'x'|'y'|'z'|'yaw'>){
    if(b.impact){
      const {x,z,age,force,landing}=b.impact
      // Two high ranges encode stationary pulses at launch and landing.
      this.write(x,z,age,(landing?8:4)+force,1.77)
      return
    }
    if(b.submerged||b.state==='fly'||b.y>.12||b.staged)return
    const f=isNewBird(b.species)?fauna[b.species]:undefined
    const swim=b.habitat==='lagoon'||b.habitat==='backwater'
    const amp=swim?-(f?.axis??120)*.00587:
      (b.state==='walk'||b.state==='feed'?.632:.284)*(f?.axis??123)/100
    const r=swim?2.97:1.22
    this.write(p.x,p.z,swim?p.yaw:b.phase,amp,r)
  }
  strike(x:number,z:number,age:number,force:number){
    this.write(x,z,age,4+force,1.29)
  }
  private write(px:number,pz:number,phase:number,amp:number,r:number){
    const x=px-this.x,z=pz-this.z
    for(let j=Math.max(0,Math.floor(z-r));j<=Math.min(rows-1,Math.floor(z+r));j++){
      for(let i=Math.max(0,Math.floor(x-r));i<=Math.min(columns-1,Math.floor(x+r));i++){
        const d=(x-i-.5)**2+(z-j-.5)**2
        const first=(i+j*columns)*2
        const place=this.distances[first]>this.distances[first+1]?first:first+1
        if(d>=this.distances[place])continue
        const k=place*4
        this.distances[place]=d
        this.pixels[k]=px;this.pixels[k+1]=pz
        this.pixels[k+2]=phase
        this.pixels[k+3]=amp
      }
    }
  }
  finish(){this.map.update(this.pixels)}
}
