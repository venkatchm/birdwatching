import { type Additional, type Fit } from '../../src/sim/fauna'
import { form,paired } from '../../src/sim/plumage'
import { add, curve, lerp, mul, pose, tilt, type V, type Knot, type Sculpture } from '../birds/sculpt'
import { bodyPaint, plumage, femalePlumage } from './plumage'
import { clamp, mix, random, smooth, TAU } from '../../src/sim/math'

type Rig=ReturnType<typeof rig>
export type {Rig}
export function rig(id:Additional,female=false){
  const f=form(id,female), c=female&&paired(id)?femalePlumage[id]:plumage[id]
  const {height:H,axis:L,head:r,build,depth:D,crown:C,reach:Z,angle}=f
  const heron=build==='heron',bittern=build==='bittern',shore=build==='shore',duck=build==='duck'
  const short=['nightHeron','cattle','pondHeron','littleHeron'].includes(id)
  const pitch=build==='raptor'?.21:duck?.49:f.waterline?.34:heron?.42:bittern?.64:shore?.57:build==='ibis'?.39:.535
  const drop=H*(id==='stilt'?.113:heron||build==='stork'?.047:shore?.096:bittern?.13:.054)
  const body=(point:V,k:number)=>add(tilt(point,[0,pitch+angle,angle][k]),[0,H-(k===1?drop:0),0])
  const root=pose(k=>body([0,.042*D,.49*L],k))
  const feedPitch=build==='raptor'?.94:build==='ibis'?.51:id==='pelican'?.64:build==='stork'?.81:shore?1.13:f.waterline?.87:1.06
  const restPitch=id==='commonSand'?-.027:build==='raptor'?.083:build==='ibis'?.087:id==='pelican'?.11:duck?.116:bittern?-.126:heron?.063:.041
  const angles=[restPitch,feedPitch,build==='raptor'?.15:f.waterline?.09:.01]
  const billTip=tip(f,id)
  const feedingY=(f.waterline||2.4)-tilt(billTip,feedPitch)[1]-(f.waterline?.28*r:0)
  const feedingZ=id==='pelican'?1.06*L:build==='raptor'?1.27*L:build==='stork'?1.51*L:
    heron?L*(short?1.52:1.94):bittern?L*1.86:build==='ibis'?L*1.72:duck?L*1.45:shore?L*1.49:L*1.41
  const drawnIn=heron||bittern||id==='pelican'
  const flightZ=id==='pelican'?L*.77:drawnIn?L*1.23:build==='stork'?L*1.99:
    build==='raptor'?L*1.05:L*(build==='ibis'?2.03:shore?1.67:duck?1.59:1.52)
  const skull:V[]=[[0,C,Z],[0,feedingY,feedingZ],[0,H+D*(drawnIn?1.09:.34),flightZ]]
  const face=(p:V,k:number)=>add(skull[k],tilt(p,angles[k]))
  return {id,f,c,body,face,root,skull,heron,bittern,short,shore,duck,drawnIn,drop,billTip,female}
}
function tip(f:Fit,id:Additional):V{
  const {head:r,bill:b,build}=f
  const z=b+.91*r
  if(build==='ibis')return [0,-b*.361,z-.071*b]
  if(id==='stork')return [0,-.20*b,z-.02*b]
  if(id==='reef')return [0,-.106*b,z]
  if(id==='harrier')return [0,-.62*r,z-.21*b]
  if(id==='pelican')return [0,-.41*r,z]
  if(build==='duck')return [0,-.26*r,z]
  return [0,-r*.136-.025*b,z]
}

export function torso(m:Sculpture,s:Rig){
  const {f,body,c,id}=s,{axis:L,width:W,depth:D,angle}=f
  const round=s.duck||id==='pelican'||id==='coot'
  const slope=Math.sin(angle)
  const taper=s.shore?.8:round?1.34:1
  const raw=[
    [-1.18,-.037,.004,.01],[-1.00,.002,.28*taper,.23*taper],
    [-.78,-.012,.52*taper,.48*taper],[-.5,-.014,.80+(taper-1)*.23,.75+(taper-1)*.36],
    [-.20,0,.969,.949],[.095,0,1,1],[.36,0,.947,.963],[.61,.04,.82,.84],
    [.83,.087,.57,.637],[.97,.146,.32,.381],[1.03,.21,.003,.004]
  ]
  const profile:Knot[]=raw.map(([z,y,rx,ry])=>[z*L,L*z*slope+D*y,W*rx,D*ry])
  m.loft([profile],(p,u,a)=>bodyPaint(id,c,p[2]/L,(p[1]-f.height)/D,a,s.female),m.detailed?42:25,m.detailed?42:23,{place:body})
  if(m.detailed)down(m,s,profile)
}

// Scatter short tapered feather tips along the breast. Every root sits
// inside the body loft. All tips follow the torso in a stoop or glide.
function down(m:Sculpture,s:Rig,path:Knot[]) {
  const {id,c,f,body}=s
  const seed=random(371+Math.round(f.height))
  const count=s.shore?99:151
  for(let j=0;j<count;j++){
    const angle=TAU*(.482+seed()*.525)
    const u0=.25+seed()*.68
    const length=.067+seed()*.12
    const width=.048+seed()*.099
    const tone=.942+seed()*.137
    m.grid(4,2,(u,v)=>{
      const q=v*2-1,a=angle+width*q*(1-u*u*.9)
      const [z,y,rx,ry]=curve(path,u0-u*length)
      const lift=f.depth*(-.048+u*.092-.017*q*q)
      const h=(ry+lift)*Math.sin(a)+y
      const p:V=[(rx+lift)*Math.cos(a),h,z]
      const col=bodyPaint(id,c,z/f.axis,h/f.depth,a,s.female)
      return {xyz:pose(k=>body(p,k)),c:mul(col,tone*(.99-.114*q*q))}
    },true)
  }
}

function line(s:Rig,k:number){
  const {id,f,root,skull,heron,short,bittern,shore,duck}=s
  const {depth:D,throat:r,axis:L,build}=f
  const from=root[k],to=skull[k]
  const rings:Knot[]=[]
  function ring(u:number,bend:number,height:number,rx:number,ry=rx){
    rings.push([mix(from[2],to[2],u)+bend*L,mix(from[1],to[1],u)+height*D,rx,ry])
  }
  ring(0,0,0,D*.241,D*.258)
  if(k===0 && (heron||bittern)){
    const stretch=bittern?.41:id==='littleHeron'?.41:short?.64:1
    const thin=id==='purpleHeron'||id==='greatEgret'
    ring(.12,.21,.02,D*.626,D*.706)
    ring(.233,.28,.082,D*.526,D*.568)
    ring(.384,.195*stretch,0,r*(short?1.49:1.32),r*(bittern?1.42:1.31))
    ring(.52,-.035*stretch,.023,r*1.18,r*1.22)
    ring(.659,-.236*stretch,.024,r,r*1.05)
    ring(.802,-.259*stretch,.024,r*.973,r)
    ring(.92,-.169*stretch,.04,r,r)
    ring(.978,-.054*stretch,.01,r*.986,r*.97)
    if(thin)rings[4][0]-=.052*L
  }else if(k===0){
    // Horizontal sections through the crop keep the lower part of the
    // neck inside the breast. In short-necked birds a tangent-following
    // sweep would turn inside out at the bend just above the chest.
    rings.length=0
    const baseY=f.height+.744*L*Math.sin(f.angle)
    const hook=id==='pelican'?.241:build==='ibis'?.158:duck?.061:shore?.084:.099
    const top=to[1]-baseY
    const junction=Math.min(D*.79,top*.527)
    const bulk=f.build==='raptor'?.862:1
    rings.push([L*.52,baseY-.146*D,D*.362,D*.39],
      [L*.643,baseY+.135*D,D*.598,L*.34*bulk],
      [L*.688,baseY+.58*junction,D*.574,L*.333*bulk],
      [L*.682,baseY+junction,Math.max(r*1.14,D*.474),Math.max(r*1.27,L*.272)*bulk])
    const upper=top-junction
    const axis=to[2]-.682*L
    for(const [t,b,wr,dr] of [[.27,.031,1.125,1.216],[.512,.027,1,1.076],[.715,.011,.977,1.034],[.884,0,.967,.995],[1,0,.785,.79]]){
      const shift=.682*L+axis*t+L*b-Math.sin(t*Math.PI)*L*hook
      rings.push([shift,baseY+junction+upper*t,r*wr,r*dr])
    }
    return rings
  }else if(k===2&&s.drawnIn){
    ring(.22,.09,-.145,D*.64,D*.6)
    ring(.47,.117,-.26,D*.468,D*.494)
    ring(.64,.14,-.23,r*1.32)
    ring(.676,.032,.08,r)
    ring(.714,-.132,.19,r)
    ring(.828,-.12,.172,r)
    ring(.946,-.065,.065,r)
  }else{
    const feed=k===1, arch=feed?.29:.055
    ring(.163,.064,.023,D*.557,D*.59)
    ring(.32,.048,arch*.224,D*.464,D*.469)
    ring(.52,.04,arch*.59,r*1.224,r*1.184)
    ring(.74,.023,arch*.81,r,r)
    ring(.91,.009,arch*.52,r*.974)
  }
  ring(1,0,0,r*.82,r*.77)
  return rings
}
export const paths=(s:Rig)=>[line(s,0),line(s,1),line(s,2)]
