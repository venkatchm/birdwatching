import { Mesh } from '@babylonjs/core/Meshes/mesh'
import { Geometry } from '@babylonjs/core/Meshes/geometry'
import type { Scene } from '@babylonjs/core/scene'
import { firstLight } from '../sim/optics'
import { pairs,study,type StudyID } from '../sim/plumage'
import { additions, isNewBird } from '../sim/fauna'

// This deliberately small reader is for the single-primitive models produced
// by art/build.ts. It preserves our per-vertex motion channels on the GPU.
interface Primitive {
  attributes:Record<string,number>
  targets:Record<string,number>[]
  indices:number
}
interface Model {
  p:Float32Array, n:Float32Array, pigment:Float32Array, motion:Float32Array,
  feed:Float32Array, reachN:Float32Array, soar:Float32Array, soarN:Float32Array, indices:Uint16Array|Uint32Array
}
const assets=new Map<string,Promise<Model>>()

async function download(file:string){
  const result=await fetch(file)
  if(!result.ok || !result.body)throw Error('Missing bird study '+file)
  // Vite serves .gz with Content-Encoding, some static hosts serve raw bytes.
  const payload=await result.arrayBuffer()
  return new DataView(payload).getUint16(0)===0x1f8b
    ?await new Response(new Blob([payload]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    :payload
}
function unpack(bytes:ArrayBuffer):Model{
  const data=new DataView(bytes)
  if(data.getUint32(0,true)!==0x46546c67 || data.getUint32(4,true)!==2)throw Error('Invalid glTF 2.0 study')
  const len=data.getUint32(12,true)
  const json=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,len)))
  const primitive:Primitive=json.meshes[0].primitives[0]
  const attribute=(i:number)=>{
    const a=json.accessors[i],v=json.bufferViews[a.bufferView]
    return {offset:28+len+(v.byteOffset??0)+(a.byteOffset??0),count:a.count,type:a.componentType,stride:v.byteStride}
  }
  const floats=(id:number,n=3)=>{
    const a=attribute(id)
    if(a.type!==5126 || a.stride!==n*4)throw Error('Unexpected vertex layout')
    return new Float32Array(bytes,a.offset,a.count*n)
  }
  const attr=primitive.attributes, paint=attribute(attr.COLOR_0)
  const pigment=new Float32Array(paint.count*3)
  for(let i=0;i<paint.count;i++)for(let c=0;c<3;c++){
    pigment[i*3+c]=(data.getUint16(paint.offset+i*paint.stride+c*2,true)/65535)**(1/2.2)
  }
  const index=attribute(primitive.indices)
  const [feed,glide]=primitive.targets
  return {p:floats(attr.POSITION),n:floats(attr.NORMAL),pigment,motion:floats(attr._MOTION,2),
    feed:floats(feed.POSITION),reachN:floats(feed.NORMAL),soar:floats(glide.POSITION),soarN:floats(glide.NORMAL),
    indices:new (index.type===5125?Uint32Array:Uint16Array)(bytes,index.offset,index.count)}
}
const root=import.meta.env.BASE_URL+'assets/birds/'
async function detailed(id:StudyID){
  const file=root+id+(isNewBird(id)||id.endsWith('-female')?'.model.gz':'.glb.gz')
  // Share decoded data across the field and the inspector. Keep the
  // most recent files so sweeping across the whole guide does not retain
  // every original GLB. Geometries still in use own their typed arrays.
  const model=assets.get(file)??download(file).then(unpack)
  assets.delete(file)
  assets.set(file,model)
  if(assets.size>6)assets.delete(assets.keys().next().value!)
  try{return await model}
  catch(error){
    if(assets.get(file)===model)assets.delete(file)
    throw error
  }
}
function geometry(scene:Scene,id:string,model:Model) {
  const {p,n,indices,...rest}=model
  const geo=new Geometry(id,scene)
  geo.setVerticesData('position',p,false,3)
  geo.setVerticesData('normal',n,false,3)
  for(const [name,data] of Object.entries(rest)) geo.setVerticesData(name,data,false,name==='motion'?2:3)
  geo.setIndices(indices)
  return geo
}
export interface Pair {
  high:Geometry, low:Geometry
  load?:()=>Promise<void>
  release?:()=>void
  lastDraw?:number
}
export type Library = Map<StudyID,Pair>

export async function ensureStudy(scene:Scene,lib:Library,id:StudyID) {
  const source=lib.has(id)?undefined:await detailed(id)
  const high=lib.get(id)?.high??geometry(scene,id,source!)
  lib.delete(id)
  lib.set(id,{high,low:high})
  // Leave both forms of the current comparison warm. The turntable has
  // its own WebGL context so the field cannot reuse these GPU buffers.
  for(const [key,pair] of lib){
    if(lib.size<=2)break
    if(key===id||pair.high.meshes.length)continue
    pair.high.dispose()
    lib.delete(key)
  }
}
export async function library(scene:Scene):Promise<Library>{
  const entries:Library=new Map()
  const packed=(file:string,forms:StudyID[])=>download(root+file).then(bytes=>{
    const data=new DataView(bytes)
    let offset=0
    for(const expected of forms){
      const len=data.getUint32(offset+8,true)
      const header=new TextDecoder().decode(new Uint8Array(bytes,offset+20,data.getUint32(offset+12,true)))
      if(JSON.parse(header).meshes[0].name!==expected)throw Error('Wrong model in flock library')
      const low=geometry(scene,expected+'-low',unpack(bytes.slice(offset,offset+len)))
      offset+=len
      const pair:Pair={low,high:low}
      let loading:Promise<void>|undefined
      const request=()=>loading??=detailed(expected).then(model=>{
        pair.high=geometry(scene,expected,model)
        pair.load=undefined
      }).catch(error=>{
        // Retain a usable mesh on a failed high resolution request.
        pair.load=undefined
        console.warn('Detailed bird asset unavailable',expected,error)
      })
      pair.load=request
      pair.release=()=>{
        if(pair.high===low||pair.high.meshes.length)return
        pair.high.dispose()
        pair.high=low
        loading=undefined
        pair.load=request
      }
      entries.set(expected,pair)
    }
    if(offset!==bytes.byteLength)throw Error('Unexpected additional study')
  })
  await Promise.all([packed('flock.pack',additions),packed('plumages.pack',pairs.map(id=>study(id,true))),...firstLight.map(async id=>{
    const [high,low]=await Promise.all([detailed(id),download(root+id+'-low.glb.gz').then(unpack)])
    entries.set(id,{high:geometry(scene,id,high),low:geometry(scene,id+'-low',low)})
  })])
  return entries
}
// All visible meshes take priority over the budget. A very busy frame
// may exceed it. Only detached high-detail geometry can be retired.
export function trimField(lib:Library,draw:number,limit:number){
  let count=0
  for(const pair of lib.values()){
    if(!pair.release||pair.high===pair.low)continue
    if(pair.high.meshes.length)pair.lastDraw=draw
    count++
  }
  if(count<=limit)return
  const cold=Array.from(lib.values()).filter(pair=>pair.release&&pair.high!==pair.low&&!pair.high.meshes.length)
  cold.sort((a,b)=>(a.lastDraw??0)-(b.lastDraw??0))
  for(let i=0;i<Math.min(count-limit,cold.length);i++)cold[i].release!()
}

export function model(scene:Scene,id:string,geometry:Geometry) {
  const mesh=new Mesh(id,scene)
  geometry.applyToMesh(mesh)
  return mesh
}
