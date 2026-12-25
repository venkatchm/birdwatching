import sharp from 'sharp'
import {mkdirSync} from 'node:fs'
const folder='public/assets/maps/'
mkdirSync(folder,{recursive:true})
for(const [file,output] of [
  ['brown_mud_diff','mud'],['brown_mud_nor_gl','mud-normal'],
  ['forest_ground_04_diff','trail'],['forest_ground_04_nor_gl','trail-normal'],
  ['bark_brown_01_diff','bark'],['rough_wood_diff','timber']
]){
  await sharp('.work/'+file+'.jpg').resize(1024,1024).webp({quality:output.includes('normal')?81:86}).toFile(folder+output+'.webp')
}
const sky=sharp('.work/drackenstein_quarry_puresky.jpg')
const meta=await sky.metadata()
await sky.extract({left:0,top:0,width:meta.width,height:Math.round(meta.height/2)})
  .resize(4096,1024,{fit:'fill'}).webp({quality:93}).toFile(folder+'clouds.webp')

// A seamless field of wave slopes, used twice at different speeds.
// Integer modes leave no seam at tile boundaries.
let state=479
const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
const n=512, w=new Float32Array(n*n), table=new Float32Array(n)
for(let x=0;x<n;x++) table[x]=Math.sin(x/n*Math.PI*2)
for(let k=0;k<360;k++){
  const theta=(rand()-.5)*(k%4?1.3:4)
  const f=2+Math.pow(rand(),2)*135
  const dx=Math.round(Math.cos(theta)*f),dy=Math.round(Math.sin(theta)*f)
  const phase=Math.floor(rand()*n),amp=1/f
  for(let y=0;y<n;y++){
    for(let x=0;x<n;x++)w[x+n*y]+=amp*table[(dx*x+dy*y+phase)&(n-1)]
  }
}
const a=Buffer.alloc(n*n*3)
const height=(x,y)=>w[(x+n)%n+((y+n)%n)*n]
const byte=x=>Math.round(Math.min(255,Math.max(0,x*255)))
for(let y=0;y<n;y++) for(let x=0;x<n;x++){
  const i=3*(x+y*n)
  a[i]=byte(.5+(height(x+1,y)-height(x-1,y))*.49)
  a[i+1]=byte(.5+(height(x,y+1)-height(x,y-1))*.49)
  a[i+2]=byte(.5+height(x,y)*.17)
}
await sharp(a,{raw:{width:n,height:n,channels:3}}).webp({lossless:true}).toFile(folder+'ripple.webp')
