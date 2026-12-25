import { Mesh } from '@babylonjs/core/Meshes/mesh'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import '@babylonjs/core/Meshes/thinInstanceMesh'
import type { Scene } from '@babylonjs/core/scene'
import type { Material } from '@babylonjs/core/Materials/material'
import { mix, TAU } from '../sim/math'

export type Vec = [number,number,number]
export type MatrixSet=number[]
export const up:Vec=[0,1,0]
export const add=(a:Vec,b:Vec):Vec=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
export const minus=(a:Vec,b:Vec):Vec=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const scale=(a:Vec,s:number):Vec=>[a[0]*s,a[1]*s,a[2]*s]
export const blend=(a:Vec,b:Vec,t:number):Vec=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]
export const unit=(a:Vec):Vec=>scale(a,1/(Math.hypot(...a)||1))
export const cross=(a:Vec,b:Vec):Vec=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const rgb=(hex:number):Vec=>[(hex>>16)/255,(hex>>8&255)/255,(hex&255)/255]
export const offset=(p:Vec,angle:number,r:number,h:number):Vec=>[p[0]+Math.cos(angle)*r,p[1]+h,p[2]+Math.sin(angle)*r]

export class Batch {
  readonly positions:number[]=[]
  readonly normals:number[]=[]
  readonly colors:number[]=[]
  readonly uv:number[]=[]
  readonly indices:number[]=[]
  vert(p:Vec,n:Vec,c:Vec,u=0,v=0,w=0){
    const id=this.positions.length/3
    this.positions.push(...p)
    this.normals.push(...n)
    this.colors.push(...c,w)
    this.uv.push(u,v)
    return id
  }
  bridge(i:number,j:number){
    this.indices.push(i,j,i+1,i+1,j,j+1)
  }
  quad(a:Vec,b:Vec,c:Vec,d:Vec,col:Vec,n?:Vec,w=0,s=1,t=1){
    const norm=n??unit(cross(minus(b,a),minus(c,a)))
    const i=this.vert(a,norm,col,0,0,w)
    this.vert(b,norm,col,s,0,w)
    this.vert(c,norm,col,0,t,w)
    this.vert(d,norm,col,s,t,w)
    this.bridge(i,i+2)
  }
  box(at:Vec,size:Vec,col:Vec,w=0){
    const h=scale(size,.5),o=minus(at,h)
    for(const index of [0,1,2]) for(const side of [-1,1]){
      const n:Vec=[0,0,0],a:Vec=[...o]
      n[index]=side
      if(side>0)a[index]+=size[index]
      const i=index===0?2:0,j=index===1?2:1
      const b:Vec=[...a],c:Vec=[...a]
      b[i]+=size[i];c[j]+=size[j]
      const d:Vec=[...b];d[j]+=size[j]
      this.quad(a,b,c,d,col,n,w,size[i],size[j])
    }
  }
  tube(points:Vec[],radii:number[],col:Vec,sides=6,weight=0,grain=1){
    let last=0,length=0
    let axis:Vec=[1,0,0]
    for(let j=0;j<points.length;j++){
      const p=points[j]
      const t=unit(minus(points[Math.min(j+1,points.length-1)],points[Math.max(j-1,0)]))
      if(j===0 && Math.abs(t[0])>.87)axis=[0,0,1]
      const b=unit(cross(t,axis)),a=unit(cross(b,t))
      axis=a
      const start=this.positions.length/3
      if(j)length+=Math.hypot(...minus(p,points[j-1]))
      for(let i=0;i<=sides;i++){
        const phi=TAU*i/sides
        const n=add(scale(a,Math.cos(phi)),scale(b,Math.sin(phi)))
        const v=this.vert(add(p,scale(n,radii[j])),n,col,i/sides*TAU*radii[0]*grain,length*grain,weight)
        if(j && i)this.bridge(last+i-1,v-1)
      }
      last=start
    }
  }
  mesh(scene:Scene,name:string,material:Material,instances?:MatrixSet) {
    const mesh=new Mesh(name,scene)
    const vd=new VertexData()
    vd.positions=new Float32Array(this.positions)
    vd.normals=new Float32Array(this.normals)
    vd.uvs=new Float32Array(this.uv)
    vd.colors=new Float32Array(this.colors)
    vd.indices=this.positions.length>65535*3?new Uint32Array(this.indices):new Uint16Array(this.indices)
    vd.applyToMesh(mesh)
    mesh.hasVertexAlpha=false
    mesh.isPickable=false
    mesh.material=material
    if(instances?.length)mesh.thinInstanceSetBuffer('matrix',new Float32Array(instances),16,true)
    mesh.freezeWorldMatrix()
    return mesh
  }
}
export function place(a:MatrixSet,x:number,y:number,z:number,angle:number,w:number,h=w,d=w){
  const c=Math.cos(angle),s=Math.sin(angle)
  a.push(c*w,0,-s*w,0, 0,h,0,0, s*d,0,c*d,0, x,y,z,1)
}
