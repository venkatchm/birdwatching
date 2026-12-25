import { stations,type Seat } from '../sim/perches'
import { mix,random,TAU } from '../sim/math'
import { add, Batch, blend, minus, offset, rgb, scale, unit, type Vec } from './geometry'
import type { Palette } from './materials'

type Leaf=(b:Batch,p:Vec,a:number,tilt:number,l:number,w:number,c:Vec,t:number)=>void

// Two passes of corner cutting soften the growth bends. Repeat controls
// on each side of a perch keep its centre horizontal and at foot height.
function bow(b:Batch,points:Vec[],radii:number[],c:Vec,sides:number,levels=1){
  for(let level=0;level<levels;level++){
    const q=[points[0]],r=[radii[0]]
    for(let i=1;i<points.length;i++)for(const f of [.224,.776]){
      q.push(blend(points[i-1],points[i],f))
      r.push(mix(radii[i-1],radii[i],f))
    }
    q.push(points[points.length-1])
    r.push(radii[radii.length-1])
    points=q;radii=r
  }
  const start=b.positions.length
  b.tube(points,radii,c,sides,0,2.32)
  // A little relief over the thicker bark. Work in position space to
  // avoid splitting the duplicated UV seam along the back of the branch.
  for(let i=start;i<b.positions.length;i+=3){
    const x=b.positions[i],y=b.positions[i+1],z=b.positions[i+2]
    const rough=Math.sin(49*x+31*y+12*z)*Math.cos(83*z-51*x+13*y)
    const knot= Math.max(0,Math.sin(37*x+29*z)*Math.cos(33*y+18*z))**3
    const w=radii[Math.floor((i-start)/3/(sides+1))]
    const swell=Math.max(w-.02,0)*(.103*rough+.152*knot)
    for(let j=0;j<3;j++){
      b.positions[i+j]+=b.normals[i+j]*swell
      b.colors[i/3*4+j]*=1+rough*.08+knot*.29
    }
  }
}

// Each spreading limb has a short level saddle perpendicular to the
// bird's gripping toes. Keep wind on the leaves, off the foot contacts.
export function twigs(p:Palette,leaf:Leaf){
  const r=random(910347)
  const wood=new Batch(),green=new Batch()
  const umber=rgb(0x6e6154),lichen=rgb(0xa7a98c)
  const roots=new Map<string,{point:Vec,colour:Vec}>()
  function sprig(start:Vec,a:number,k:number,colour:Vec){
    const radius=.176+.337*r()
    const tilt=.39*r()-.081
    const fork=offset(start,a,radius*.628,tilt*.59)
    const end=offset(fork,a+r()*.806-.403,radius*.466,tilt*.39+.043)
    const tip=offset(end,a+.27,.076,.051)
    bow(wood,[start,fork,end,tip],[.0077,.0051,.0019,.0007],scale(colour,.92),5)
    const olive=blend(rgb(0x546f2a),rgb(0x88a643),r())
    for(let i=0;i<k;i++){
      const t=(i+1)/k
      const where=t<.6?blend(start,fork,t/.6):blend(fork,end,(t-.6)/.4)
      const yaw=a+1.37*(i%2?1:-1)+r()*.68
      const l=.064+r()*.067
      leaf(green,where,yaw,.24+r()*.83-.51*t,l,l*(.191+.146*r()),scale(olive,.82+r()*.39),.06)
    }
  }
  function limb(s:Seat,radius:number){
    if(!s.root)return
    const {x,y,z}=s.root,key=x+'/'+z
    let fork=roots.get(key)
    if(!fork){
      const base:Vec=[x,y-.21,z]
      const lower=offset(base,r()*TAU,.162,.4+.237*r())
      const upper:Vec=[x+.32*(r()-.5),s.y-.59,z+.41*(r()-.5)]
      const elbow=offset(blend(lower,upper,.537),r()*TAU,.154,0)
      const colour=blend(umber,lichen,r()*.64+.15)
      fork={point:upper,colour}
      roots.set(key,fork)
      const w=.069+.047*r()
      bow(wood,[base,lower,elbow,upper],[1.53*w,w,.78*w,.61*w],colour,11,2)
      for(let j=0;j<4;j++){
        const a=1.49*j+r()*.27
        wood.tube([lower,offset(base,a,w*1.4,.309),offset(base,a,w*3.67,.126)],
          [w*.56,w*.441,.006],colour,6,0,1.49)
      }
      const dir=Math.atan2(z-s.z,x-s.x)
      // The far fork carries leaves. The short, sunlit side is open.
      const crown=offset(upper,dir,.337+.25*r(),.491+r()*.41)
      const top=offset(crown,dir+.65,.26+r()*.42,.36+r()*.651)
      bow(wood,[upper,blend(upper,crown,.52),crown,top],[.055,.041,.034,.006],colour,8)
      for(let j=0;j<5;j++){
        const yaw=dir+j*2.383
        const origin=j<3?blend(crown,top,.18+j*.393):blend(upper,crown,(j-2)*.44)
        const node=offset(origin,yaw,.19+r()*.237,.246)
        const tip=offset(node,yaw+.34,.41+r()*.211,.266+r()*.381)
        bow(wood,[origin,node,tip],[.019,.014,.004],colour,6)
        for(let i=0;i<5;i++)sprig(blend(node,tip,i*.25),yaw+2.49*i,r()<.18?0:10,colour)
      }
      sprig(elbow,dir+2.26,8,colour)
    }
    const {point,colour}=fork
    const centre:Vec=[s.x,s.y-radius-.0003,s.z]
    const right:Vec=[Math.cos(s.yaw),0,-Math.sin(s.yaw)]
    const toward=minus(centre,point)
    const side=right[0]*toward[0]+right[2]*toward[2]>0?1:-1
    const axis=scale(right,side)
    const near=add(centre,scale(axis,-.142)),far=add(centre,scale(axis,.139))
    const head=add(blend(point,near,.39),[.096*r(),.161,-.082])
    const kink=add(blend(point,near,.771),[.028,.042,.012])
    const follow=unit([toward[0],0,toward[2]])
    const along=unit(blend(axis,follow,.63))
    const style=Math.sin(x*12.931+z*16.403)
    const bend=add(far,add(scale(along,.169),[.023,-.026+.054*style,.024]))
    const end=add(bend,add(scale(along,.21+r()*.191),[.045,-.082+r()*.067+.092*style,-.061]))
    const tip=offset(end,Math.atan2(along[2],along[0])+r()-.5,.21,.048)
    bow(wood,[point,head,kink,near,add(centre,scale(axis,-.048)),centre,add(centre,scale(axis,.05)),far,bend,end,tip],
      [.044,.031,radius*1.37,radius*1.14,radius,radius,radius,radius*.91,.0109,.0064,.0012],colour,12,2)
    const dir=Math.atan2(along[2],along[0])
    sprig(head,dir+2.01+r(),9,colour)
    sprig(end,dir+.42,r()<.37?5:0,colour)
    const snag=blend(head,kink,.47)
    const d=unit(minus(snag,centre))
    const n=add(snag,add(scale(d,.141),[.038,.153,.065]))
    bow(wood,[snag,blend(snag,n,.56),n],[.012,.0089,.0021],colour,6)
    const off=offset(end,dir-.81,.139,-.049)
    bow(wood,[blend(bend,end,.58),off,offset(off,dir+.19,.136,.029)],[.0071,.0033,.0009],colour,5)
    if(style>.19){
      const bud=offset(off,dir+.87,.102,.043)
      const side=offset(bud,dir+.45,.146,.058)
      bow(wood,[off,bud,side],[.0044,.0027,.0008],colour,5)
      for(let i=0;i<6;i++)leaf(green,blend(bud,side,i*.184),dir+i*2.15,
        .27*Math.cos(i*1.93),.08+.021*Math.sin(i),.015,scale(rgb(0x819535),.7+i*.1),.063)
    }
  }
  for(const {a,b,name} of stations){
    const radius=name==='beeEater'?.0128:name==='kingfisher'?.0174:.0198
    limb(a,radius)
    limb(b,radius)
  }
  wood.mesh(p.scene,'Forked limbs',p.wood)
  green.mesh(p.scene,'Fresh leaves',p.green)
}
