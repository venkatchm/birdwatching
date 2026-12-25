// Cutout of a single leafy twig cluster for distant crowns only.
import sharp from 'sharp'
let state=1138
const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
const size=768
const pixels=Buffer.alloc(size*size*4)
function leaf(x,y,a,w,h,v){
  const sa=Math.sin(a),ca=Math.cos(a),b=Math.ceil(Math.max(w,h))+1
  for(let i=-b;i<=b;i++)for(let j=-b;j<=b;j++){
    const u=(i*ca-j*sa)/w,t=(i*sa+j*ca)/h
    if(u*u+Math.abs(t)>.98)continue
    const px=(x+i)|0,py=(y+j)|0
    if(px<3||py<3||px>size-4||py>size-4)continue
    const k=4*(py*size+px)
    const value=Math.min(255,Math.max(0,v*(1+t*.15)))
    pixels[k]=value
    pixels[k+1]=value
    pixels[k+2]=value*.94
    pixels[k+3]=255
  }
}
for(let i=0;i<95;i++){
  const a=rand()*Math.PI*2,r=Math.sqrt(rand())*293,x=384+r*Math.cos(a),y=380+r*Math.sin(a)*.92
  const light=1-y/820+rand()*.47
  for(let k=0;k<6;k++){
    const b=rand()*6.28,w=rand()*58
    const x2=x+w*Math.cos(b),y2=y+w*Math.sin(b)
    for(let j=0;j<44;j++){
      const c=rand()*6.28,d=rand()*41
      leaf(x2+Math.cos(c)*d,y2+Math.sin(c)*d,rand()*6.28,5+rand()*12,3+rand()*6,65+light*92+rand()*54)
    }
  }
}
await sharp(pixels,{raw:{width:size,height:size,channels:4}}).resize(512).webp({quality:85}).toFile('public/assets/maps/canopy.webp')

// Four transparent twig sprays for the nearer, fully branched trees.
// Each acute leaf has a paler midrib and an asymmetrically folded blade.
const n=1024,rgba=Buffer.alloc(n*n*4)
function paint(x,y,lum,wood=false){
  x=256+(x-256)*.756
  y=245+(y-245)*.849
  if(x<1||y<1||x>510||y>510)return
  const k=((x|0)+originX+n*((y|0)+originY))*4
  rgba[k]=Math.min(255,Math.max(2,lum*(wood?1.16:1.01)))
  rgba[k+1]=Math.min(255,Math.max(3,lum*(wood?.76:1)))
  rgba[k+2]=Math.min(255,Math.max(2,lum*(wood?.65:.91)))
  rgba[k+3]=255
}
function blade(x,y,a,l,w,light){
  const c=Math.cos(a),s=Math.sin(a),bend=(rand()-.5)*w
  for(let j=0;j<l;j+=.51){
    const u=j/l,m=bend*u*u
    const r=.25+w*Math.pow(Math.max(0,Math.sin(Math.PI*u)),.76)*(1-.34*u)
    for(let i=-r;i<=r;i+=.46){
      const mid=Math.abs(i)<.5?1.16:i<=0?.81:1
      paint(x+c*j-s*(i+m),y+s*j+c*(i+m),light*mid*(.86+.21*u))
    }
  }
}
let originX=0,originY=0
function twig(x,y,a,len,w,depth,tone){
  const segments=6
  let theta=a
  const twist=(rand()-.5)*.115
  for(let i=0;i<segments;i++){
    const steps=Math.ceil(len/segments)
    theta+=twist+(rand()-.5)*.25
    for(let k=0;k<steps;k++){
      const c=Math.cos(theta),s=Math.sin(theta)
      x+=c;y+=s
      for(let d=-w;d<=w;d+=.74)paint(x-d*s,y+d*c,76,true)
    }
    w*=.82
    const side=i%2===0?1:-1
    if(depth>0 && (i>0 || depth===1)){
      const factor=.46+.37*rand()
      twig(x,y,theta+side*(.42+.81*rand()),len*factor,w*.76,depth-1,tone*(.87+.28*rand()))
    }else if(!depth){
      for(const d of [side,-side]){
        const l=14+24*rand()
        const light=tone*(.7+rand()*.49)*(.94+Math.min(.23,(294-y)*.00094))
        blade(x,y,theta+d*(.19+1.25*rand()),l,l*(.115+.096*rand()),light)
      }
    }
  }
}
for(let cell=0;cell<4;cell++){
  originX=(cell%2)*512
  originY=Math.floor(cell/2)*512
  for(let i=0;i<7+cell;i++){
    const a=-Math.PI/2+(i%2?1:-1)*(.33+1.2*rand())
    const x=249+(rand()-.5)*78,y=357+(rand()-.5)*101
    twig(x,y,a,94+rand()*71,2.6,2,145+rand()*83)
  }
}
await sharp(rgba,{raw:{width:n,height:n,channels:4}}).webp({quality:88,alphaQuality:88}).toFile('public/assets/maps/sprays.webp')
