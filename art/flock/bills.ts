import { clamp, mix, smooth } from '../../src/sim/math'
import { color, lerp, mul, pose, type Knot, type V, type Sculpture } from '../birds/sculpt'
import { coal, buff, paper, lane } from './plumage'
import type { Rig } from './frame'

function profile(s:Rig):Knot[]{
  const {id,f,billTip:[,height,length]}=s
  const {head:r,bill:b,bw,bd,build}=f
  const start=.91*r, w=.5*bw,d=.5*bd
  const shape=[[-.19,-.14*r,.6,.67],[0,-.11*r,1.39,1.13],[.17,-.108*r,1,.96],
    [.47,-.121*r,.79,.704],[.76,-.122*r,.51,.471],[.95,-.136*r,.211,.254],[1,height,.039,.028]]
  if(build==='ibis'){
    // Equal arc stations along the decurved culmen. The lower mandible
    // follows the curve, leaving a narrow blunt point for probing.
    const rings:Knot[]=[]
    for(let i=-1;i<=11;i++){
      const u=i/11
      const y=-.128*r-(.361*b-.128*r)*u*(.17+.83*u)
      const t=1-.61*u
      rings.push([start+u*(length-start),y,t*w,t*d])
    }
    rings.push([length+1,height-.78,.02,.02])
    return rings
  }
  if(build==='raptor'){
    return [[.49*r,-.18*r,5.6,5],[.81*r,-.135*r,10.5,11.1],[1.01*r,-.108*r,9.8,10.3],
      [1.22*r,-.064*r,7.7,8.8],[1.403*r,-.061*r,5.79,7.1],[1.54*r,-.12*r,4.2,5.6],
      [1.65*r,-.226*r,3.4,4.14],[1.672*r,-.409*r,2.02,2.6],[1.59*r,-.564*r,.86,1.4],[1.48*r,-.61*r,.09,.07]]
  }
  if(id==='stork'){
    return [[r*.37,-r*.194,13,15],[r*.82,-r*.17,24,26],[start+b*.21,-9,18,21.4],
      [start+b*.51,-15.7,15.7,17.4],[start+b*.756,-26,11.4,13.8],
      [start+b*.896,-38.6,8.1,9.8],[length-4,height+3.4,3.8,4.9],[length,height,.3,.72]]
  }
  if(id==='pelican'){
    return [[r*.35,-5,15,12],[r*.96,-3,28,21],[start+.21*b,-7,24,17],
      [start+.56*b,-12,20,11],[start+.86*b,-14,18,8.9],[length-12,-13.6,15,8.8],
      [length,-17,8.31,6.3],[length-1.8,height,3.34,3.2],[length-4.5,height-3,.4,.2]]
  }
  if(build==='duck'){
    const spoon=id==='shoveler'
    return [[.44*r,-.24*r,w*.79,d*.85],[.81*r,-.193*r,w*1.313,d*1.22],
      [start+b*.24,-.18*r,w,d*.91],[start+b*.51,-.214*r,w*(spoon?1.38:1.09),d*.708],
      [start+b*.793,-.22*r,w*(spoon?1.875:1.153),d*.66],
      [start+b*.935,-.24*r,w*(spoon?1.703:1),d*.641],
      [length-.92,height,w*.76,d*.44],[length,height,.07,.06]]
  }
  if(build==='rail'||id==='bronzeWing'){
    const high=id==='swamphen'?1.355:1
    return [[.44*r,-.22*r,w*.8,d*.7],[.79*r,-.066*r,w*1.81,d*1.47*high],
      [start+b*.198,-.049*r,w*1.19,d*1.24*high],[start+b*.476,-.061*r,w*.978,d*.91*high],
      [start+b*.777,-.102*r,w*.648,d*.549],[length-1,height,w*.41,d*.305],[length,height,.08,.07]]
  }
  if(id==='stilt')return [[r*.43,-2.4,w,d],[start,-1.81,w*1.14,d*1.14],
    [start+b*.33,-1.6,w*.84,d*.79],[start+b*.74,-2.21,w*.64,d*.57],[length-2,-3.11,w*.292,d*.284],[length,-3.49,.09,.13]]
  if(id==='nightHeron'||id==='cattle'){
    shape[2][3]=1.185
    shape[3][3]=.978
  }
  if(id==='reef'){
    return shape.map(([u,y,rx,ry])=>[u<0?start-r*.4:start+u*b,u<1?y-.071*b*u*u:height,w*rx,d*ry*(1+.14*u)])
  }
  return shape.map(([u,y,rx,ry])=>[u<0?start-r*.4:start+u*b,u<1?y-u*.024*b:y,w*rx,d*ry])
}

export function bill(m:Sculpture,s:Rig) {
  const {id,f,c,face}=s
  const {head:r}=f
  const path=profile(s)
  const yellow=color('f2b939'),red=color('c83821'),olive=color('989450')
  m.loft([path],(_,u,a)=>{
    const y=Math.sin(a)
    let base=c.bill
    if(id==='pelican')base=lerp(base,color('e3b57c'),smooth(.64,.9,u))
    if(id==='spotDuck'){
      base=lerp(base,yellow,smooth(.55,.65,u))
      base=lerp(base,red,lane(u,.21,.069,.024)*smooth(.05,.77,y))
    }
    if(id==='harrier')base=lerp(yellow,c.bill,smooth(.228,.31,u))
    if(id==='waterhen')base=lerp(red,base,smooth(.22,.37,u))
    if(id==='moorhen')base=lerp(base,color('f4ce36'),smooth(.54,.63,u))
    if(id==='littleHeron')base=lerp(base,olive,(1-smooth(-.36,-.08,y))*(1-smooth(.34,.67,u)))
    if(id==='reef')base=lerp(base,color('735637'),smooth(-.13,.86,y))
    if(id==='pondHeron'||id==='intermediate'||id==='bronzeWing')base=lerp(base,coal,smooth(.602,.725,u))
    if(id==='woodSand'||id==='commonSand')base=lerp(olive,base,smooth(.12,.6,u))
    if(id==='pintail')base=lerp(base,coal,smooth(.54,.86,y))
    if(s.female&&id==='shoveler')base=lerp(base,coal,smooth(.11,.83,y)*.78)
    if(id==='shoveler'||id==='garganey'||id==='pintail')base=lerp(base,coal,smooth(.733,.89,u))
    const cut=lane(y,-.186,.031,.12)*(1-smooth(.69,.976,u))
    return mul(base,(1-.58*cut)*(.959+.092*y+.027*Math.cos(4.6*u)))
  },m.detailed?35:22,m.detailed?24:15,{part:7,place:face,jaws:true,bend:f.build==='raptor'||f.build==='ibis'})
  if(id==='pelican'){
    m.loft([[[9,-27,20,15],[51,-31,36,31],[114,-30,34,34],[188,-32,27,25],[282,-30,21,16],[349,-25,15,8.9],[370,-19,3,.5]]],
      (_,u,a)=>mul(color('c29591'),.98+.113*Math.cos(Math.sin(a)*39+u*3.1)*Math.sin(3*u)+.048*Math.sin(a)),33,36,{part:-7,place:face})
    for(const side of [-1,1]){
      for(let i=0;i<11;i++){
        const q=i/11
        m.oval([side*(24.3-q*6.9),-5.5-q*7+3*Math.sin(i*12.14),117+i*21],[1.43,3.2+1.21*Math.sin(i*26),5.4],color('613c39'),face,7,1,5,7)
      }
    }
  }
  const shield=id==='swamphen'||id==='coot'||id==='bronzeWing'||id==='moorhen'
  if(shield){
    const col=id==='bronzeWing'?red:c.bill
    m.oval([0,.251*r,.88*r],[r*(id==='swamphen'?.535:.349),r*.641,r*.371],col,face,7,1,14,18)
  }
  if(m.detailed && id!=='pelican')for(const side of [-1,1]){
    const i=id==='harrier'?2:2
    const [z,y,rx,ry]=path[i]
    m.oval([side*rx*.949,y+.33*ry,z],[rx*.104,ry*.113,f.bill*.056],mul(c.bill,.42),face,7,1,5,9)
    if(s.duck){
      const point=path[4]
      for(let j=0;j<23;j++){
        const u=j/23
        const z=mix(path[3][0],point[0],u)
        const w=mix(path[3][2],point[2],u)
        const y=mix(path[3][1],point[1],u)
        m.tube([[side*w,y,z,.139],[side*w*.94,y-.12*r,z,.043]],mul(c.bill,1.29),face,7,()=>1,4,2)
      }
    }
  }
}
