/**
 * Right-handed glTF authoring in mm, +Y up and bill toward +Z.
 * All three poses share topology. Each patch is sampled at two densities.
 */
import { Document, NodeIO, VertexLayout, type vec3 } from '@gltf-transform/core'
import { blendSeams, occlusion } from './finish'
import { gzipSync } from 'node:zlib'
import { writeFileSync } from 'node:fs'
import { clamp, mix, TAU } from '../../src/sim/math'
export type V = vec3
export type Knot = [number,number,number,number] // centre z, centre y, half width, sagittal radius
export type Poses = [V,V,V]
export type Vertex={xyz:Poses,c:V,part?:number,weight?:number}
export type Tint = (p:V,u:number,a:number)=>V
export const add=(a:V,b:V):V=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
export const sub=(a:V,b:V):V=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const mul=(a:V,k:number):V=>[a[0]*k,a[1]*k,a[2]*k]
export const lerp=(a:V,b:V,f:number):V=>[mix(a[0],b[0],f),mix(a[1],b[1],f),mix(a[2],b[2],f)]
export const cross=(a:V,b:V):V=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const unit=(a:V)=>mul(a,1/(Math.hypot(...a)||1))
export function tilt(p:V,a:number):V {
  return [p[0],p[1]*Math.cos(a)-p[2]*Math.sin(a),p[1]*Math.sin(a)+p[2]*Math.cos(a)]
}
export function color(str:string):V{
  const v=parseInt(str,16)
  return [(v>>16)/255,(v>>8&255)/255,(v&255)/255]
}
export const fixed=(a:V):Poses=>[a,a,a]
export const pose=(fn:(i:number)=>V):Poses=>[fn(0),fn(1),fn(2)]
export function curve<T extends number[]>(list:T[],u:number):T {
  const t=clamp(u)*(list.length-1),i=Math.min(t|0,list.length-2),f=t-i
  const a=list[Math.max(0,i-1)],b=list[i],c=list[i+1],d=list[Math.min(i+2,list.length-1)]
  return b.map((x,k)=>x+.5*f*(c[k]-a[k]+f*(2*a[k]-5*x+4*c[k]-d[k]+f*(3*x-3*c[k]+d[k]-a[k])))) as T
}

export class Sculpture {
  private billLine?:number[][]
  private vertices:Vertex[]=[]
  private indices:number[]=[]
  private normals=Array.from({length:3},()=>[] as V[])
  constructor(readonly detailed:boolean){}
  grid(nx:number,ny:number,point:(u:number,v:number)=>Vertex,reverse=false,wrap=false){
    const m=this.detailed?nx:Math.max(2,Math.round(nx*.4))
    const n=this.detailed?ny:Math.max(wrap?5:2,Math.round(ny*.38))
    const start=this.vertices.length
    const at=(i:number,j:number)=>start+i*(n+1)+j
    for(let i=0;i<=m;i++)for(let j=0;j<=n;j++)this.vertices.push(point(i/m,j/n))
    for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){
      const ia=at(i,j),ib=at(i,j+1),ic=at(i+1,j),id=at(i+1,j+1)
      if(i<m && j<n){
        if(reverse)this.indices.push(ia,ic,ib,ib,ic,id)
        else this.indices.push(ia,ib,ic,ib,id,ic)
      }
      for(let k=0;k<3;k++){
        const pu=this.vertices[at(Math.max(0,i-1),j)].xyz[k]
        const qu=this.vertices[at(Math.min(m,i+1),j)].xyz[k]
        const pv=this.vertices[at(i,j===0?wrap?n-1:0:j-1)].xyz[k]
        const qv=this.vertices[at(i,j===n?wrap?1:n:j+1)].xyz[k]
        const norm=unit(cross(sub(qv,pv),sub(qu,pu)))
        this.normals[k].push(Math.hypot(...norm)<.1?[0,1,0]:reverse?mul(norm,-1):norm)
      }
    }
  }
  // A smooth longitudinal loft. Rings in the neck follow the S-curve.
  loft(profiles:Knot[][],tint:Tint,nx:number,ny:number,opts:{
    bend?:boolean,part?:number,weight?:(u:number)=>number,jaws?:boolean,
    place?:(p:V,pose:number,u:number)=>V
  }={}){
    const sample=(u:number,a:number)=>{
      const xyz=pose(k=>{
        const shape=profiles[k]??profiles[0]
        const [z,y,rx,ry]=curve(shape,u)
        const h=Math.max(.001,ry)*Math.sin(a)
        let c=1,s=0
        if(opts.bend){
          const before=curve(shape,u-.005),after=curve(shape,u+.005)
          const r=Math.atan2(after[1]-before[1],after[0]-before[0])
          c=Math.cos(r);s=Math.sin(r)
        }
        const p:V=[Math.max(.001,rx)*Math.cos(a),y+h*c,z-h*s]
        return opts.place?opts.place(p,k,u):p
      })
      return {xyz,c:tint(xyz[0],u,a),part:opts.part,weight:opts.weight?.(u)}
    }
    if(!opts.jaws){
      this.grid(nx,ny,(u,v)=>sample(u,TAU*v),false,true)
      return
    }
    // The opposing tomia share the same rim when closed. Separate palates
    // let light through the open bill without stretching a single solid.
    // Save the midline of the rims in mm for all three poses. The same stations
    // drive the headless feeding target and the renderer at either LOD.
    this.billLine=Array.from({length:11},(_,i)=>{
      const [p,q,r]=sample(i/10,0).xyz
      return [p[1],p[2],q[1],q[2],r[1],r[2]].map(v=>Math.round(v*1000)/1000)
    })
    for(const side of [1,-1]){
      const part=7*side
      this.grid(nx,Math.ceil(ny/2),(u,v)=>({...sample(u,Math.PI*side*v),part}),side<0)
      this.grid(nx,2,(u,v)=>{
        const rim=sample(u,0)
        const xyz=pose(k=>{
          const [x,y,z]=rim.xyz[k]
          return [x*(1-2*v),y,z]
        })
        return {xyz,c:lerp(color('592526'),mul(rim.c,.56),u),part}
      },side>0)
    }
  }
  oval(center:V,r:V,c:V,place:(p:V,k:number)=>V,part=0,weight=1,nx=9,ny=14){
    this.grid(nx,ny,(u,v)=>{
      const a=(u-.5)*3.139
      const p=add(center,[r[0]*Math.cos(a)*Math.cos(TAU*v),r[1]*Math.cos(a)*Math.sin(TAU*v),r[2]*Math.sin(a)])
      return {xyz:pose(k=>place(p,k)),c,part,weight}
    },false,true)
  }
  tube(knots:[...V,number][],color:V|((u:number,v:number)=>V),place:(p:V,k:number,u:number)=>V,part=0,weight:(u:number)=>number=()=>1,sides=8,count=knots.length*2){
    this.grid(count,sides,(u,v)=>{
      const path=(t:number)=>curve(knots,t).slice(0,3) as V
      const T=unit(sub(path(u+.002),path(u-.002)))
      const A=unit(cross(T,Math.abs(T[0])>.96?[0,0,1]:[1,0,0]))
      const B=cross(T,A),r=Math.max(.002,curve(knots,u)[3])
      const p=add(path(u),add(mul(A,r*Math.cos(v*TAU)),mul(B,r*Math.sin(v*TAU))))
      return {xyz:pose(k=>place(p,k,u)),c:typeof color==='function'?color(u,v):color,part,weight:weight(u)}
    },false,true)
  }
  async save(name:string,study?:{width:number,box:number}){
    blendSeams(this.vertices,this.normals,study?.width??(name==='wagtail'?4:name==='egret'?12:10))
    occlusion(this.vertices,this.indices,this.normals[0],study?.box??(name==='wagtail'?272:name==='egret'?688:592))
    const doc=new Document()
    const buf=doc.createBuffer()
    const floats=(a:V[])=>doc.createAccessor().setBuffer(buf).setType('VEC3').setArray(new Float32Array(a.flat()))
    const pos=this.vertices.map(v=>mul(v.xyz[0],.001))
    const prim=doc.createPrimitive().setAttribute('POSITION',floats(pos))
      .setAttribute('NORMAL',floats(this.normals[0]))
      .setAttribute('COLOR_0',doc.createAccessor().setBuffer(buf).setType('VEC3').setNormalized(true)
        .setArray(new Uint16Array(this.vertices.flatMap(v=>v.c.map(x=>Math.round(65535*clamp(x)**2.2))))))
      .setAttribute('_MOTION',doc.createAccessor().setBuffer(buf).setType('VEC2').setArray(
        new Float32Array(this.vertices.flatMap(v=>[v.part??0,v.weight??1]))))
      .setIndices(doc.createAccessor().setBuffer(buf).setType('SCALAR').setArray(
        this.vertices.length>65535?new Uint32Array(this.indices):new Uint16Array(this.indices)))
      .setMaterial(doc.createMaterial('Plumage').setDoubleSided(true).setRoughnessFactor(.72).setMetallicFactor(0))
    for(const k of [1,2]){
      const positions=this.vertices.map((v,i)=>sub(mul(v.xyz[k],.001),pos[i]))
      const normals=this.normals[k].map((n,i)=>sub(n,this.normals[0][i]))
      prim.addTarget(doc.createPrimitiveTarget().setAttribute('POSITION',floats(positions)).setAttribute('NORMAL',floats(normals)))
    }
    const mesh=doc.createMesh(name).addPrimitive(prim).setWeights([0,0]).setExtras({
      targetNames:['Forage','Glide'],...(this.billLine?{billLine:this.billLine}:{})
    })
    doc.createScene('Pallikaranai').addChild(doc.createNode(name).setMesh(mesh))
    const io=new NodeIO().setVertexLayout(VertexLayout.SEPARATE)
    const bytes=await io.writeBinary(doc)
    const compressed=gzipSync(bytes,{level:9})
    const stem=name+(this.detailed?'':'-low')+'.glb'
    writeFileSync('art/models/'+stem,bytes)
    if(!study)writeFileSync('public/assets/birds/'+stem+'.gz',compressed)
    else if(this.detailed)writeFileSync('public/assets/birds/'+name+'.model.gz',compressed)
    console.log(stem,this.vertices.length,'verts',this.indices.length/3,'triangles',Math.round(compressed.length/1024),'KB on wire')
  }
}
