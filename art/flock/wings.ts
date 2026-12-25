import { color, curve, lerp, mul, type Sculpture, type V } from '../birds/sculpt'
import { clamp, mix, random, smooth } from '../../src/sim/math'
import { coal, paper, buff, umber, lane } from './plumage'
import type { Rig } from './frame'

// Positions as fractions of semi-span. Tip offsets separate the long fingers
// on thermal soarers. Pointed wings close up around the leading primaries.
type Pair=[number,number]
const plan={
  broad:[[.124,-.191,.008],[.135,-.307,.043],[.154,-.352,.077],[.211,-.352,.082],
    [.222,-.313,.061],[.188,-.268,.02],[.101,-.178,-.047],[.012,-.097,-.085]],
  fingers:[[.873,.166],[.941,.115],[.984,.051],[.998,-.026],[.964,-.121],[.919,-.198],
    [.844,-.269],[.791,-.31],[.715,-.329],[.649,-.334]],
  pointed:[[.117,-.134,.005],[.18,-.227,.037],[.206,-.246,.069],[.232,-.26,.077],
    [.173,-.24,.071],[.114,-.213,.055],[.017,-.173,.011],[-.09,-.146,-.036]],
  tips:[[.976,-.075],[1,-.126],[.979,-.154],[.942,-.184],[.909,-.202],
    [.866,-.217],[.811,-.233],[.747,-.251],[.681,-.253],[.617,-.282]],
  paddle:[[.164,-.219,-.001],[.181,-.299,.037],[.182,-.307,.071],[.192,-.306,.066],
    [.191,-.287,.037],[.164,-.252,-.012],[.099,-.191,-.063],[-.052,-.136,-.072]],
  rounded:[[.90,.061],[.972,.022],[.999,-.038],[.99,-.085],[.954,-.133],[.898,-.18],
    [.836,-.217],[.751,-.25],[.692,-.277],[.624,-.283]]
}

const pink=color('ec8eaa'),rose=color('e94f79'), green=color('235249'),bronze=color('845835')
type Row='primary'|'secondary'|'tertial'|'greater'|'median'|'lesser'|'mantle'

function tint(s:Rig,row:Row,i:number,t:number,v:number){
  const {id,c,duck}=s
  const primary=row==='primary',secondary=row==='secondary',large=primary||secondary,tertial=row==='tertial'
  const top=row==='mantle',high=top||row==='lesser'
  const edge=smooth(.729,.997,Math.abs(v))
  const tip=smooth(.776,.993,t)
  const shaft=1-smooth(.004,.13,Math.abs(v))
  let pigment=large?c.flight:top?c.back:c.wing
  if(id==='roller'){
    if(primary){
      const cyan=smooth(.43,.58,t)*(1-smooth(.873,1,t))
      pigment=lerp(color('202f72'),color('60c7da'),cyan)
    }else if(secondary||tertial)pigment=lerp(color('243779'),color('222951'),tip)
    else if(top)pigment=lerp(c.back,c.wing,smooth(.286,.641,i))
    else pigment=lerp(c.wing,color('65c9d2'),(row==='greater'?.43:.18)*t+.27*edge)
  }else if(id==='myna'){
    if(primary)pigment=lerp(c.flight,paper,smooth(.16,.302,t)*(1-smooth(.608,.694,t)))
    if(secondary||tertial)pigment=lerp(c.flight,c.wing,.22*edge+.18*shaft)
    if(!large)pigment=mul(c.wing,.92+.18*shaft-.13*edge)
  }else if(id==='kingfisher'){
    if(primary)pigment=lerp(c.flight,paper,smooth(.167,.305,t)*(1-smooth(.621,.714,t)))
    else if(secondary||tertial)pigment=lerp(c.wing,c.flight,smooth(.68,.997,t))
    else if(high)pigment=i>.52&&row==='lesser'?color('67311b'):c.back
    else pigment=row==='median'&&i>.387?color('171a21'):lerp(c.wing,color('34b5b8'),t*.49)
  }else if(id==='beeEater'){
    pigment=large?lerp(color('98603b'),c.wing,clamp(.86-i+.23*edge)):lerp(c.back,color('86a956'),tip*.71)
    if(large)pigment=lerp(pigment,coal,tip*.76)
  }else if(id==='stork'){
    if(tertial||row==='greater'&&i<.47)pigment=lerp(pink,rose,.84*t)
    else if(large)pigment=lerp(c.flight,green,.17)
    else if(!top)pigment=lerp(coal,paper,clamp(smooth(.38,.94,Math.abs(v))*.83+tip*.85+(high?.11:0)))
  }else if(id==='ibis'){
    if(tertial||secondary&&i<.61)pigment=lerp(paper,coal,smooth(.2,1,t)*.806)
    if(primary)pigment=lerp(c.flight,coal,tip*.32)
  }else if(id==='glossy'||id==='bronzeWing'){
    pigment=lerp(pigment,id==='glossy'?green:bronze,.39+.28*Math.cos(11*t+9*i+v))
  }else if(id==='harrier'){
    if(!large)pigment=lerp(c.wing,buff,clamp(.46*edge+tip*.24+(top?.32:0)))
    else pigment=lerp(pigment,c.wing,.72*(1-t))
  }else if(id==='greyHeron'){
    if(!large)pigment=lerp(c.wing,coal,(1-smooth(.56,.811,i))*(high?.23:0)+.197*edge)
    if(row==='lesser'&&i>.74)pigment=coal
  }else if(id==='littleHeron'){
    if(!large){
      pigment=lerp(pigment,green,.316*(1-v*v))
      pigment=lerp(pigment,buff,clamp(.51*edge+.82*tip))
    }
  }else if(id==='watercock'){
    pigment=lerp(lerp(c.wing,umber,.83*(1-edge)),buff,.69*edge+.28*tip)
  }else if(id==='moorhen'&&row==='greater'){
    pigment=lerp(c.wing,paper,smooth(.53,.83,i)*smooth(.74,.95,t))
  }else if(id==='reef'){
    pigment=lerp(pigment,c.belly,edge*.254+tip*.137)
  }else if(id==='purpleHeron'){
    if((top||row==='lesser')&&i<.318)pigment=color('9c573c')
    if(!large)pigment=lerp(pigment,c.neck,edge*.288)
  }else if(id==='pondHeron'){
    if(tertial||!large&&i<.78)pigment=lerp(c.wing,buff,edge*.49+.077*tip)
    else pigment=paper
  }else if(id==='pelican'){
    if(row==='greater')pigment=lerp(c.wing,c.flight,.326)
    if(!large)pigment=lerp(pigment,paper,.38*tip)
  }else if(id==='woodSand'){
    const spot=1-smooth(.012,.138,(t-.719)**2*4+(Math.abs(v)-.61)**2)
    if(!primary)pigment=lerp(c.wing,paper,clamp(edge*.23+tip*.119+spot*.96))
  }else if(id==='marshSand'){
    if(!large)pigment=lerp(c.wing,paper,clamp(edge*.5+tip*.33))
  }else if(id==='commonSand'){
    if(secondary||primary)pigment=lerp(c.flight,paper,lane(t,.43,.12))
    else pigment=lerp(pigment,buff,clamp(.341*edge+.42*tip))
  }else if(id==='pheasant'){
    if(secondary||row==='greater')pigment=lerp(paper,coal,tip*.7)
    if(tertial||top)pigment=lerp(c.back,buff,edge*.68)
  }else if(id==='swamphen'){
    pigment=lerp(pigment,color('25708b'),(1-t)*.417)
  }else if(duck){
    if(id==='whistling')pigment=lerp(pigment,color('bd7941'),clamp(.411*edge+tip*.22))
    else{
      if(secondary){
        pigment=id==='pintail'?color('4e4837'):id==='garganey'?color('45776c'):green
        pigment=lerp(pigment,paper,smooth(.871,.942,t))
      }
      if(row==='greater')pigment=lerp(pigment,id==='pintail'?buff:paper,smooth(.76,.884,t))
      if(s.female&&!large){
        const fringe=smooth(.59,.968,Math.abs(v))+.79*smooth(.846,.98,t)
        const centre=lerp(c.back,c.wing,.38+.33*Math.cos(39*i))
        const warm=id==='pintail'?buff:color('d8b47b')
        const blue=id==='shoveler'&&row==='median'
        pigment=lerp(blue?color('71767a'):centre,warm,clamp(.634*fringe+.136*shaft))
        if(row==='greater')pigment=lerp(pigment,paper,tip*.72)
      }
      if(id==='spotDuck'&&!large)pigment=lerp(pigment,buff,clamp(edge*.542+tip*.377))
      if(tertial&&!s.female){
        pigment=lerp(coal,id==='pintail'||id==='spotDuck'?paper:buff,smooth(.25,.85,v))
        if(id==='garganey'||id==='shoveler')pigment=lerp(pigment,paper,lane(v,-.645,.128)*.81)
      }
    }
  }else if(id==='stilt'){
    pigment=s.female&&!large?lerp(c.wing,buff,.086*edge+.068*tip):lerp(c.flight,green,.145*(1-v*v))
  }else if(s.bittern)pigment=lerp(pigment,buff,edge*.46)
  return mul(pigment,(.989-.146*v*v+.068*shaft)*(.947+.057*t))
}

export function wings(m:Sculpture,s:Rig){
  const {f,id,shore,body,duck}=s
  const {axis:L,width:W,depth:D,chord,angle}=f
  const randomShade=random(57),semi=f.span*.5
  const soarer=f.build==='raptor'||id==='pelican'||id==='stork'
  const pointed=duck||shore||id==='beeEater'||id==='kingfisher'
  const perched=f.build==='perching'
  const broad=soarer||s.heron||f.build==='ibis'
  const stations=pointed?plan.pointed:broad?plan.broad:plan.paddle
  const fingers=pointed?plan.tips:broad?plan.fingers:plan.rounded
  const wrist=.682*L
  const length=Math.min(chord,2.93*L)
  const end=wrist-length*(perched?(id==='roller'?.838:id==='myna'?.841:.859):Math.cos(angle))
  const outline=[[wrist,.44,.432,.714],[L*.48,.92,-.12,.893],[L*.147,1.039,-.33,1],
    [-L*.186,.975,-.52,.976],[-L*.53,.874,-.566,.847],
    [mix(-.58*L,end,.32),.628,-.481,.673],[mix(-.58*L,end,.677),.252,-.389,.389],[end,-.164,-.192,.128]]
  for(const sign of [-1,1]){
    const part=4*sign
    function openAt(x:number,fraction:number):Pair{
      const [front,back]=curve(stations,x)
      return [x,mix(front,back,fraction)]
    }
    function patch(u:number,v:number,lift:number,open:Pair,c:V,retract=false){
      const [z,top,lower,width]=curve(outline,u)
      const f=Math.max(0,Math.sin(v*Math.PI))
      const side=smooth(.006,.38,v)
      const cross=width*mix(Math.sqrt(f)-.088,.551+.473*Math.pow(f,.65),side)+.031*side
      const height=mix(top,lower,v)+lift*(.57-v)-.08*(1-smooth(.003,.117,v))
      const p:V=[sign*W*(cross+lift*smooth(.01,.162,v)),D*height+(perched?0:Math.sin(angle)*z),z]
      const [x,forward]=open
      const [front,back,up]=curve(stations,x)
      const camber=Math.sin(Math.PI*clamp((front-forward)/(front-back)))
      const swept=id==='harrier'?.046*x:id==='stilt'?-.08*x:.0
      const flight:V=retract
        ?[x*sign*.9*W,s.f.height+.779*D+W*lift,(forward+swept)*L]
        :[x*semi*sign,s.f.height+.38*D+semi*(up+.02*camber)+W*lift,(forward+swept)*semi]
      return {xyz:[body(p,0),body(p,1),flight] as [V,V,V],c,part,weight:clamp(x)}
    }
    m.grid(19,12,(u,v)=>{
      const x=.05+.731*u,f=smooth(.574,.806,x)
      const underside=id==='pondHeron'?paper:id==='pheasant'?lerp(paper,coal,smooth(.6,.79,u)):lerp(s.c.wing,s.c.flight,smooth(.23,.77,u))
      return patch(.003+.957*u,.009+.968*v,-.008,openAt(x,.007+f*.25+v*(.738-.52*f)),underside)
    },sign<0)
    function feather(row:Row,i:number,start:Pair,end:Pair,half:number,base:Pair,tip:Pair,limit:number,lift:number){
      const reach=row==='primary'||row==='secondary',large=reach||row==='tertial'
      const length=Math.hypot(tip[0]-base[0],tip[1]-base[1])
      const dx=(tip[0]-base[0])/length,dz=(tip[1]-base[1])/length
      const gain=.94+.118*randomShade()
      // The buff scapulars stay by the back when the white wing opens.
      // Use one attachment for the entire feather, even at a pale fringe.
      const mantle=id==='pondHeron'?(row==='tertial'||!reach&&i<.78)
        :id==='pheasant'&&!reach&&row!=='greater'
      m.grid(large?11:8,large?7:6,(t,v)=>{
        const q=v*2-1
        const u=t*(1-(large?.071:.131)*q*q)
        const taper=Math.sqrt(.19+.81*Math.sin(Math.pow(t,.887)*2.718))
        const finger=row==='primary'?1-smooth(.5,.96,t)*(soarer?.647:broad?.496:pointed?.241:.32):1
        const offset=taper*q*limit*finger
        const open:Pair=[mix(base[0],tip[0],u)-dz*offset,
          mix(base[1],tip[1],u)+dx*offset+.011*Math.sin(Math.PI*t)]
        const a=clamp(mix(start[0],end[0],u)),b=clamp(mix(start[1],end[1],u)+q*half*taper,.004,.992)
        const pad=lift+(1-q*q)*.017+Math.sin(Math.PI*t)*.009
        return patch(a,b,pad,open,mul(tint(s,row,i,t,q),gain),mantle)
      },sign<0)
    }
    const primaries=m.detailed?10:6
    for(let j=0;j<primaries;j++){
      const i=j/(primaries-1)
      const [x,z]=curve(fingers,i)
      const v=.08+i*.881
      feather('primary',i,[.18+.17*i,v*.928],[1-.146*i*i,v*.89+.055],.92/primaries,
        openAt(.529+.124*(1-i),.089+.468*i),[x,z],(soarer?.644:.53)/primaries,.004+i*.009)
    }
    const secondaries=m.detailed?13:6
    for(let j=0;j<secondaries;j++){
      const i=(j+.5)/secondaries,x=.074+i*.507
      feather('secondary',i,[.12+.067*i,.059+i*.795],[.757+.117*i,.086+i*.83],1/secondaries,
        openAt(x,.223),openAt(x+.018+.045*i,.992+.015*randomShade()),.476/secondaries,.018+i*.005)
    }
    const high=m.detailed?4:2
    for(let j=0;j<high;j++){
      const i=j/(high-1)
      const v=.168+.637*i
      feather('tertial',i,[.169,v*.86],[.749+.083*i,v],.158*(4/high),openAt(.086+.049*i,.14),
        openAt(.153+.156*i,.992),.057*(4/high),.033+.003*i)
    }
    const rows:Row[]=m.detailed?['greater','median','lesser','mantle']:['greater','mantle']
    for(let j=0;j<rows.length;j++){
      const t=j/(rows.length-1),count=m.detailed?12-j:5
      for(let k=0;k<count;k++){
        const i=(k+.5)/count,x=.065+i*(.625-t*.098)
        const v=.039+i*.862
        const scatter=s.female&&duck?.051*Math.sin(t*43.37+8.814*k)+.081*(.46-i):0
        const end=(id==='stork'?.584:.665)-.363*t-.138*i*i+.031*Math.sin(3.27*i)+.022*randomShade()+scatter
        feather(rows[j],i,[Math.max(.002,end-.263),v*.827],[end,v],1.064/count,
          openAt(x,.24-.239*t),openAt(x+.04+.061*i,.756-.53*t+.015*randomShade()),
          .617/count,.047+j*.014+.003*i)
      }
    }
    // Long contrasting scapulars sweep across the closed male duck wing.
    // They remain on the shoulder in flight, exposing the speculum below.
    if(duck&&!s.female&&['pintail','garganey','shoveler'].includes(id)){
      const teal=id==='garganey'
      const n=teal?8:6
      for(let j=0;j<n;j++){
        const f=j/n
        const start=.061+.027*Math.sin(j*2.68)+.031*f
        const length=(teal?.731:id==='pintail'?.69:.52)-.219*f+.03*Math.sin(2.115*j)
        m.grid(11,6,(t,a)=>{
          const q=2*a-1
          const u=start+length*t*(1-.17*q*q)
          const across=.068+.439*f+.18*t*t+q*.077*(1-.614*t*t)
          const v=clamp(across+.014*Math.cos(t*4.27),.013,.857)
          const black=teal?color('25282b'):color('393533')
          const band=teal?(.493+.297*(j%2)):id==='pintail'?.577:.91
          const rim=smooth(band,.984,Math.abs(q))*(q>0?.981:.44)
          const pigment=lerp(black,paper,clamp(rim+.058*(1.-t)))
          const root:Pair=[.37+f*.53+(a-.5)*.17,.419-1.208*u]
          return patch(u,v,.129+.012*(1-f)+.018*(1-q*q),root,pigment,true)
        },sign<0)
      }
    }
  }
}
