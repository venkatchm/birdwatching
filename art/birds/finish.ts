import { clamp, TAU } from '../../src/sim/math'
import { add, cross, lerp, mul, unit, type V, type Vertex } from './sculpt'

const dot=(a:V,b:V)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]

// Ease the junction where the crown, nape and trace of the back meet.
// Only smooth across parts, preserving the separate layers of coverts.
export function blendSeams(v:Vertex[],n:V[][],width:number) {
  const body:number[]=[],neck:number[]=[]
  v.forEach(({part=0},i)=>{
    if(!part)body.push(i)
    if(part===1)neck.push(i)
  })
  for(let k=0;k<3;k++){
    const original=n[k].slice()
    for(const ia of neck){
      const a=v[ia].xyz[k]
      let sum:V=[0,0,0],total=0
      for(const list of [neck,body]){
        for(const ib of list){
          const b=v[ib].xyz[k]
          if(Math.abs(a[1]-b[1])>width)continue
          const d=(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2
          if(d>width*width || dot(original[ia],original[ib])<-.25)continue
          const weight=(1-d/(width*width))**2
          sum=add(sum,mul(original[ib],weight));total+=weight
        }
      }
      if(total)n[k][ia]=unit(lerp(original[ia],unit(sum),.87))
    }
  }
}

// Orthographic software depth maps over a Fibonacci sphere. Bake soft
// contact shadows into the vertex colours so no runtime AO pass is needed.
export function occlusion(v:Vertex[],idx:number[],normals:V[],size:number) {
  const N=496,samples=48
  const zbuf=new Float32Array(N*N)
  const shade=new Float32Array(v.length), weight=new Float32Array(v.length)
  const pts=v.map(vertex=>vertex.xyz[0])
  const minY=pts.reduce((y,p)=>Math.min(p[1],y),1e3)
  const maxY=pts.reduce((y,p)=>Math.max(p[1],y),-1e3)
  const origin:V=[0,(minY+maxY)/2,0]
  const scale=N/size
  const X=new Float32Array(v.length),Y=new Float32Array(v.length),Z=new Float32Array(v.length)
  for(let l=0;l<samples;l++) {
    const c=1-(l+.5)*2/samples, r=Math.sqrt(1-c*c), az=TAU*.61803399*l
    const D:V=[Math.sin(az)*r,c,Math.cos(az)*r]
    const A=unit(cross(D,[0,1,0])),B=cross(D,A)
    const xc=N/2-dot(origin,A)*scale,yc=N/2-dot(origin,B)*scale
    zbuf.fill(-1e4)
    for(let i=0;i<pts.length;i++){
      X[i]=xc+dot(pts[i],A)*scale;Y[i]=yc+dot(pts[i],B)*scale;Z[i]=dot(pts[i],D)*scale
    }
    for(let f=0;f<idx.length;f+=3){
      const i=idx[f],j=idx[f+1],k=idx[f+2]
      const x0=X[i],x1=X[j],x2=X[k],y0=Y[i],y1=Y[j],y2=Y[k]
      const u=x1-x0,vv=x2-x0,t=y1-y0,q=y2-y0
      const det=u*q-t*vv
      if(Math.abs(det)<.0001)continue
      const loX=Math.ceil(Math.min(x0,x1,x2)),hiX=Math.max(x0,x1,x2)
      const loY=Math.ceil(Math.min(y0,y1,y2)),hiY=Math.max(y0,y1,y2)
      for(let y=loY;y<=hiY;y++)for(let x=loX;x<=hiX;x++){
        const w1=((x-x0)*q-(y-y0)*vv)/det,w2=((y-y0)*u-(x-x0)*t)/det
        if(w1<0||w2<0||w1+w2>1)continue
        const z=Z[i]+w1*(Z[j]-Z[i])+w2*(Z[k]-Z[i])
        const p=y*N+x
        if(z>zbuf[p])zbuf[p]=z
      }
    }
    for(let i=0;i<v.length;i++){
      const w=Math.max(dot(D,normals[i]),0)
      if(!w)continue
      weight[i]+=w
      const dz=zbuf[Math.round(Y[i])*N+Math.round(X[i])]-Z[i]
      if(dz>1.72)shade[i]+=w*clamp(1.2-dz/110)
    }
  }
  v.forEach((a,i)=>{
    const factor=1-.44*clamp(shade[i]/Math.max(1,weight[i]))
    a.c=mul(a.c,factor)
  })
}
