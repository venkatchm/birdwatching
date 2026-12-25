import { ground, spit, trailOffset } from '../sim/land'
import { Batch, type Vec, unit, up } from './geometry'
import type { Palette } from './materials'

// Terrain uses a tighter mesh on the accessible bund. Water carries depth for
// the shore gradient and the distant water surface extends behind the reeds.
export function terrain(palette:Palette) {
  const {scene}=palette
  const sky=new Batch()
  sky.box([0,0,0],[1080,1080,1080],up)
  const dome=sky.mesh(scene,'Dawn',palette.sky)
  dome.alwaysSelectAsActiveMesh=true
  const xs:number[]=[]
  for(let x=-144;x<160;x+=x>=-90&&x<-31?.39:1.78)xs.push(x)
  const rows=561
  const stride=xs.length
  const dz=320/(rows-1)
  const h=new Float32Array(stride*rows)
  for(let j=0;j<rows;j++)for(let i=0;i<stride;i++)h[j*stride+i]=ground(xs[i],j*dz-160)
  const slope=(k:number,i:number,j:number):Vec=>unit([
    i===0||i===stride-1?0:(h[k-1]-h[k+1])/(xs[i+1]-xs[i-1]),1,
    !j||j===rows-1?0:(h[k-stride]-h[k+stride])/(dz*2)])
  // Match the field surface to the feet at the exposed feeding stations.
  // Align the patch borders with the original triangle grid. Values are
  // centre x/z, half extents and the two local subdivision factors.
  const patches=[
    [spit.x+1.37,spit.z-.72,4.64,3.96,6,9],
    [-38.5,-47.5,5.03,9.75,3,4], // storks, egrets, ibises
    [-51.86,-11.1,2.17,6.74,3,4], // sandpipers along Long Pool
    [-40.71,-3.9,3.84,3.27,3,4],
    [-63.57,7.56,2.4,2.81,3,4],
    [-57.94,36.85,2.05,1.92,3,4],
    [-60.82,29.62,1.97,2.12,3,4],
    [-58.4,-109.63,5.88,4.14,3,4]
  ].map(([x,z,w,d,ix,iz])=>({
    left:xs.findIndex(v=>v>=x-w)-1,right:xs.findIndex(v=>v>=x+w),
    first:Math.floor((z+160-d)/dz),last:Math.ceil((z+160+d)/dz),ix,iz
  }))
  const skip=new Uint8Array(h.length)
  for(const {first,last,left,right} of patches){
    for(let j=first+1;j<=last;j++)skip.fill(1,j*stride+left+1,j*stride+right+1)
  }
  // Split into strips for frustum culling.
  for(let start=0;start<rows-1;start+=70){
    const batch=new Batch()
    for(let j=start;j<=start+70;j++)for(let i=0;i<stride;i++){
      const k=j*stride+i,x=xs[i],z=j*dz-160
      const idx=batch.vert([x,h[k],z],slope(k,i,j),up,trailOffset(x,z),0)
      if(i && j!==start && !skip[k])batch.bridge(idx-stride-1,idx-1)
    }
    batch.mesh(scene,'Alluvium',palette.earth)
  }
  // At 12× even a 5 mm elevation error can hide a wagtail's feet.
  // Subdivide local patches only, sharing the exact outer ring of
  // vertices, including normals, with the surrounding coarse terrain.
  for(const {left,right,first,last,ix,iz} of patches){
    const patch=new Batch()
    const nx=(right-left)*ix,nz=(last-first)*iz
    const id=(x:number,z:number)=>z*(nx+1)+x
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
      const col=left+i/ix,row=first+j/iz,k=col+row*stride
      const lo=Math.floor(col)
      const x=xs[lo]+(col-lo)*(xs[lo+1]-xs[lo]),z=row*dz-160
      const d=.028
      const outside=i===0||i===nx||j===0||j===nz
      const n=outside && i%ix===0 && j%iz===0 ? slope(k,col,row) : unit([
        ground(x-d,z)-ground(x+d,z),2*d,ground(x,z-d)-ground(x,z+d)])
      patch.vert([x,ground(x,z),z],n,up,trailOffset(x,z),0)
      if(i>1 && j>1 && i<nx && j<nz)patch.bridge(id(i-1,j-1),id(i-1,j))
    }
    // Fan out each coarse boundary segment to the fine interior. The small
    // diagonal at each corner is shared by the two adjoining fans.
    function seam(n:number,step:number,at:(i:number,inset:number)=>number){
      for(let i=0;i<n;i+=step){
        const a=at(i,0),b=at(i+step,0)
        const split=i+Math.floor(step/2)
        patch.indices.push(a,at(split,1),b)
        for(let t=Math.max(1,i);t<Math.min(i+step,n-1);t++){
          patch.indices.push(t<split?a:b,at(t,1),at(t+1,1))
        }
      }
    }
    seam(nx,ix,(i,j)=>id(i,j))
    seam(nx,ix,(i,j)=>id(nx-i,nz-j))
    seam(nz,iz,(i,j)=>id(j,nz-i))
    seam(nz,iz,(i,j)=>id(nx-j,i))
    patch.mesh(scene,'Alluvium',palette.earth)
  }
  const pool=new Batch()
  const columns=192
  for(let j=0;j<=312;j++)for(let i=0;i<=columns;i++){
    const x=i===0?-400:i===columns?400:-121+i
    const z=j===0?-400:j===312?400:j-156
    const id=pool.vert([x,0,z],up,up,-ground(x,z),0)
    if(i&&j)pool.bridge(id-columns-2,id-1)
  }
  return pool.mesh(scene,'Water',palette.water)
}
