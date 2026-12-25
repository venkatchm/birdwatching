import { clamp, smooth } from '../../src/sim/math'
import type { Additional } from '../../src/sim/fauna'
import type { Dimorphic } from '../../src/sim/plumage'
import { color, lerp, mul, type V } from '../birds/sculpt'

// Winter plumage studies. The named regions below are the ground colours
// under the mantle, face pattern, bars, coverts and individually tipped
// feathers. The flights and tail are painted separately from the back.
const regions=['back','breast','belly','neck','head','wing','flight','tail','bill','leg','iris'] as const
type Zone=typeof regions[number]
export type Palette=Record<Zone,V>
function paints(values:string){
  const c=values.split(' ')
  if(c.length!==regions.length)throw Error('Incomplete plumage ground')
  return Object.fromEntries(regions.map((name,i)=>[name,color(c[i])])) as Palette
}
export const plumage:Record<Additional,Palette>={
  // Back | breast | abdomen | neck | face | upper wing | remiges | rectrices | bill | legs | iris
  roller:paints('91785a c18a6f 6cb7cd ad785f 3e8895 2699b1 24468b 4da9c8 392f29 b08a69 8c471b'),
  myna:paints('604e40 675343 59483d 2d2a26 28272a 655447 28282c 26262a e8ae20 d79124 844c23'),
  kingfisher:paints('088aa3 f9efdc 662f1a 77381f 552a19 11899e 20272e 0a8196 b43220 a42f1a 422618'),
  beeEater:paints('688634 94b94c 72a343 53b591 999341 708635 986633 699646 251f20 534330 ac3725'),
  stilt:paints('20252c fffff7 fffdf4 fffffb fffff8 1c2229 19181e edede7 171619 e16e86 a73825'),
  woodSand:paints('695649 c0b597 fcfcf4 c9bca2 b8a98b 695a47 524a43 6d6052 383330 a89b48 32281f'),
  commonSand:paints('7a684d b6a586 fcfcf4 bfac8b b1a386 827056 4e453e 665543 3e382d 8f905e 3c2e24'),
  marshSand:paints('817c76 e8e4da fffff8 f4eee3 eee8df 86817a 42403e ded9d1 222123 979346 36271f'),
  waterhen:paints('373c42 fffff7 f1ede5 f9f8ec fdfcf2 343940 252729 242323 b4c63c d49a3e 922e21'),
  swamphen:paints('275756 354882 393066 405b82 959599 294e61 202d50 22304c dc301d c9665f ba311e'),
  moorhen:paints('51463a 383941 464548 34343b 27292e 493e34 382e28 27252a dd3729 b3ba43 9b2925'),
  watercock:paints('69513c af8552 e7ce96 b69057 b79064 886645 735639 684a2d b6a855 9f9b3d 882d1d'),
  littleHeron:paints('34494c 999487 c7c5b6 847761 898c82 385054 30383f 374745 28292b b4a340 e5a22b'),
  reef:paints('52575b 575a61 6a7177 505762 505760 555b63 393d42 42484d ad8847 524c3c e9bb48'),
  coot:paints('2d2f33 393c40 393d41 252528 141619 303236 222328 27282b f6ebdb 898658 ad2d25'),
  bronzeWing:paints('704d2d 252527 292429 222626 201d20 827044 4f453e 8f452b dfbd69 696653 332320'),
  pheasant:paints('795c3b f9f5e8 fffaf0 fff9ec fff8ed 846844 342e2c 2f2823 739090 607663 312220'),
  greyHeron:paints('84909c f0efe8 e0e1df e4e2db f6f5f0 8e96a0 343943 707984 e9a242 938152 f2cb47'),
  purpleHeron:paints('50555d 85452e 543a31 c37c4c aa643c 565969 373842 434755 d09740 988149 e4c445'),
  pondHeron:paints('705443 f0eada fffff9 c7b38c d2bd97 876b50 fdfdf9 f8f6ef c1b069 a4a45c f3d33f'),
  nightHeron:paints('222b30 eee9de e7e4de e2e0da f5f0df 9b9fa7 767d8c 898e97 242225 d2ae4e c03523'),
  greatEgret:paints('f7f7f4 fffffc f1efe7 fffef8 fffff8 fcfaf6 eae9e6 f3f1ed f1b02d 2b2b2c ebc743'),
  intermediate:paints('f5f4f0 fffffa f0eee4 fffef5 fffef3 f8f5ed eae7e2 f4f2e9 e5ac2e 33322e e6c844'),
  cattle:paints('faf9f4 fffff7 f4f1ec fffdf5 fff9ec f9f7ef ecebe8 fffff6 f3ac24 6e6955 efc53c'),
  blackBittern:paints('303137 655748 473f36 393531 36343a 343338 25252c 302c2e 833f38 66523e d99f4c'),
  cinnamon:paints('a44e2b c7824b d29d63 ad552f b65b32 bc643b 964827 853e29 cea549 9c8c4d e0ac3a'),
  yellowBittern:paints('ae8656 e2bf81 f0dbac d5a965 d9af75 d5ab6b 2b2826 2b2423 dca63c a6a053 e1b344'),
  stork:paints('fffdf5 fffff9 f5f2ec fbf8ee e87b36 fbf6ee 21262c f7f3ef efb025 b97867 51332a'),
  ibis:paints('f2f0e8 fbf9f3 f3f0e5 252629 1e2024 f3f3eb f0eee6 fbfaf6 252326 303036 4c3730'),
  glossy:paints('3c3f3c 4e3432 472c28 4b3734 473635 394545 2b343d 39333a 695d50 554440 4a3027'),
  pelican:paints('d7d6d1 e8dfd7 f7eee6 dad4cd e7e0da d6d4d1 46444b 7e7672 d19b88 755c57 d4b883'),
  pintail:paints('898682 fdfdf9 e7e3dc 60453a 53382c 908c83 494643 302b29 5a7585 646c73 34241f'),
  shoveler:paints('3e4445 fffff8 a34924 263c36 203933 778b92 403a3a 2c2d2f 26262a d77423 eaca42'),
  garganey:paints('674f3c 86634b d9cfc1 674332 724931 859999 4c4b4b 51443b 413d3e 776e57 4a3023'),
  spotDuck:paints('68503c a68a69 957e60 d2b78f d6c29c 6f5a42 4e4235 42372a 2b2a28 d87032 33231e'),
  whistling:paints('694330 9a5733 aa5c32 b88458 b88b61 78482e 3a312b 302721 454146 575555 422d24'),
  harrier:paints('4c362a 59392b 462f25 624431 d4ad6c 563e30 342d2b 504438 313131 e2ac2e ba8e44')
}
export const femalePlumage:Record<Dimorphic,Palette>={
  stilt:paints('55433b fffff8 fffefe fefefd fffff8 4a3730 1d181a eceae4 191719 de697b 93382a'),
  pintail:paints('594331 b19675 e8dabb bda385 cfaf85 67513b 4a4139 65543e 656a6b 636870 312018'),
  shoveler:paints('563c2b b28961 d1ad80 a4805d b89366 674f3e 423a35 614a33 de8439 d68138 4c3320'),
  garganey:paints('503c29 ab8159 e6d1ac b89476 967251 5d483b 473b31 56422e 515052 716c56 39231a')
}
export const paper=color('fffdf3'),coal=color('1a1b20'),buff=color('e9d7b0'),umber=color('5d4832')
export function lane(value:number,at:number,width:number,edge=.08) {
  return 1-smooth(width,width+edge,Math.abs(value-at))
}
const cream=color('e8c994'), copper=color('9e522e')
const dark=color('343132'),lead=color('666461')
export function bodyPaint(name:Additional,c:Palette,z:number,y:number,a:number,female=false) {
  const down=Math.sin(a),across=Math.abs(Math.cos(a))
  let col=lerp(lerp(c.belly,c.breast,smooth(.12,.51,z)),c.back,smooth(-.12,.32,down))
  if(female&&name!=='stilt'){
    const ring=8.42*z+down*.52
    const flank=4.73*a+Math.floor(ring)*.47
    const speck=(ring-Math.floor(ring)-.5)**2+.72*(flank-Math.floor(flank)-.5)**2
    const patch=1-smooth(.037,.182,speck)
    const dark=lerp(c.back,umber,.431+.35*Math.cos(a*7.18+z*17.1))
    return lerp(col,dark,patch*smooth(-.97,-.4,down)*.96)
  }
  if(name==='stilt')col=lerp(paper,c.back,smooth(.49,.76,down)*(1-smooth(.45,.77,z)))
  if(name==='commonSand'||name==='woodSand'||name==='marshSand'){
    col=lerp(paper,c.back,smooth(-.07,.26,down))
    const bib=smooth(.51,.79,z)
    col=lerp(col,c.breast,bib)
    if(name==='commonSand')col=lerp(col,paper,lane(z-.36*down,.44,.109,.055)*smooth(-.41,.03,down))
    if(name==='woodSand')col=lerp(col,umber,streaks(z*2.31,across,.6)*bib)
  }
  if(name==='waterhen'||name==='swamphen'||name==='moorhen'){
    col=lerp(col,name==='waterhen'?copper:paper,(1-smooth(-.75,-.45,z))*(1-smooth(-.23,.1,down)))
    if(name==='waterhen')col=lerp(col,c.back,smooth(-.6,.04,down)*(1-smooth(.29,.76,z)))
  }
  if(name==='swamphen')col=lerp(col,color('197993'),smooth(.55,.95,z)*.67)
  if(name==='moorhen')col=lerp(col,paper,lane(down,-.42+.152*z,.062,.03)*smooth(.63,.86,across)*(1-smooth(.36,.52,z)))
  if(name==='watercock'){
    const bars=smooth(.31,.85,Math.sin(42*z-5*down+1.65*Math.sin(a*4.36)))
    col=lerp(col,umber,bars*smooth(.46,.82,across)*(1-smooth(.46,.71,z))*.92)
  }
  if(name==='bronzeWing')col=lerp(col,c.tail,1-smooth(-.85,-.52,z))
  if(name==='pheasant')col=lerp(col,coal,lane(z+.37*down,.43,.061,.065))
  if(name==='greyHeron')col=lerp(col,dark,smooth(.15,.37,across)*smooth(.27,.58,z)*(1-smooth(.73,.82,z)))
  if(name==='stork')col=lerp(col,coal,lane(z+.29*down,.26,.104,.064))
  if(name==='glossy')col=lerp(col,c.neck,smooth(.59,.87,z))
  if(name==='shoveler')col=lerp(col,paper,smooth(.15,.26,z)*(1-smooth(.18,.52,down)))
  if(name==='pelican')col=lerp(col,color('e8b197'),.5*(1-smooth(-.94,-.42,z)))
  if(name==='spotDuck'||name==='garganey'||name==='whistling'){
    const rows=11, row=Math.floor(z*rows),column=a*4.6+row*.5
    const cell=(z*rows-row-.5)**2+(.5+Math.floor(column)-column)**2
    const mark=(1-smooth(.034,.214,cell))*(name==='garganey'?smooth(.04,.52,z):1)
    col=lerp(col,umber,mark*(name==='whistling'?.23:.75))
  }
  return mul(col,.95+.035*down+.02*y)
}

export function streaks(u:number,q:number,strength=1){
  const axis=9.1*q+.139*Math.sin(16*u+q*22)
  const tap=.52+.48*Math.sin(17*u+Math.floor(axis)*15.27)
  return strength*(1-smooth(.09,.31,Math.abs(axis-Math.floor(axis)-.5)))*(.36+.64*tap)
}
// front = +1 at the leading edge and -1 at the nape.
export function neckPaint(name:Additional,c:Palette,u:number,a:number,female=false){
  const front=-Math.sin(a),side=Math.cos(a)
  let col=lerp(c.breast,c.neck,smooth(.04,.32,u))
  if(female){
    if(name==='stilt')return lerp(paper,color('827875'),smooth(.58,.92,-front)*smooth(.59,.94,u))
    col=lerp(col,buff,smooth(.58,.93,front)*.49)
    return lerp(col,umber,streaks(u*1.62,side,name==='pintail'?.31:.77))
  }
  switch(name){
    case 'greyHeron':
      col=lerp(c.neck,paper,smooth(.38,.9,front))
      col=lerp(col,coal,lane(front,.816,.059)*smooth(.3,.4,u)*(1-smooth(.48,.88,u))*(.6+.4*Math.sin(u*86)))
      return lerp(col,dark,streaks(u*2.61,side,.86)*smooth(.6,.87,front))
    case 'purpleHeron':
      col=lerp(c.neck,cream,smooth(.62,.86,front))
      col=lerp(col,coal,Math.max(lane(front,.38,.15),lane(front,.93,.06),lane(front,-.98,.1)))
      return lerp(col,c.breast,1-smooth(.08,.26,u))
    case 'reef':return lerp(c.neck,paper,smooth(.71,.84,front)*smooth(.57,.79,u))
    case 'littleHeron':
      col=lerp(c.neck,c.head,smooth(.19,.81,-front))
      col=lerp(col,paper,smooth(.61,.87,front))
      return lerp(col,umber,Math.max(streaks(u*1.25,side,.83)*smooth(.4,.73,front),lane(front,.38,.096)*.75))
    case 'watercock':return lerp(c.neck,umber,streaks(u,side,.55))
    case 'nightHeron':return lerp(c.neck,c.back,smooth(.5,.86,-front))
    case 'pondHeron':return lerp(lerp(cream,paper,smooth(.24,.82,front)),umber,Math.max(streaks(u,side),smooth(.06,.88,-front)*.73))
    case 'cinnamon':return lerp(lerp(c.neck,cream,smooth(.35,.72,front)),umber,lane(side,0,.09)*smooth(.7,.98,front))
    case 'blackBittern':
      col=lerp(c.neck,buff,smooth(.58,.85,front)*(1-streaks(u,side)))
      return lerp(col,color('e4ae4a'),lane(front,.13,.16)*smooth(.33,.63,u))
    case 'yellowBittern':
      col=lerp(c.neck,buff,smooth(.02,.56,front))
      return lerp(col,copper,streaks(u*.71,side,.46)*smooth(.22,.83,front))
    case 'ibis':return lerp(c.breast,c.neck,smooth(.284,.352,u))
    case 'glossy':return lerp(col,lead,streaks(u,side,.64))
    case 'pelican':return lerp(col,lead,streaks(u,side,.67)*smooth(.14,.69,u)*smooth(.07,.44,-front))
    case 'waterhen':return lerp(paper,c.back,smooth(-.19,.1,-front))
    case 'swamphen':return lerp(lerp(c.breast,color('257b9b'),smooth(.05,.41,u)),c.head,smooth(.62,.91,u))
    case 'pheasant':return lerp(paper,lerp(coal,color('dfaf3d'),smooth(.3,.5,-front)),smooth(.06,.21,-front))
    case 'bronzeWing':return lerp(c.neck,color('294b46'),smooth(.13,.49,-front))
    case 'woodSand': case 'commonSand': case 'marshSand':
      col=lerp(c.breast,c.back,smooth(.45,.86,-front))
      col=lerp(col,paper,smooth(.27,.73,front)*smooth(.27,.89,u))
      return lerp(col,umber,streaks(u*.9,side,name==='woodSand'?.74:name==='commonSand'?.29:.19))
    case 'pintail':return lerp(c.neck,paper,Math.max(1-smooth(.219,.324,u-.104*front),
      lane(front,-.575+.27*u,.098+.18*(1-u),.109)*smooth(.44,.58,front+1.12)))
    case 'shoveler':return lerp(paper,c.neck,smooth(.28,.37,u))
    case 'spotDuck':return lerp(c.neck,umber,Math.max(streaks(u*.7,side,.43),smooth(.61,.88,-front)))
    case 'whistling':return lerp(c.neck,c.back,smooth(.5,.89,-front))
    case 'garganey':return lerp(c.neck,cream,streaks(u*1.2,side,.46))
    case 'harrier':return lerp(col,cream,smooth(.12,.73,front)*smooth(.41,.75,u)*(1-streaks(u,side,.44)))
    default:return col
  }
}

export function face(name:Additional,c:Palette,z:number,y:number,a:number,female=false){
  // Coordinates in skull radii. A continuous stripe can pass in front
  // of the eye, above it and then down the nape on the same surface.
  const black=coal
  let col=c.head
  if(female){
    if(name==='stilt')return lerp(paper,color('757071'),smooth(.21,.41,y-.49*z)*(1-smooth(.201,.691,z)))
    const mask=y+.062*z*z-.097*z
    const flecks=streaks(z*.71,y,.29)
    col=lerp(c.head,umber,smooth(.43,.76,mask)*.82+flecks*.392)
    if(name==='pintail')return lerp(col,buff,1-smooth(-.85,-.56,mask))
    if(name==='garganey'){
      col=lerp(col,buff,lane(mask,.346,.103)*.983)
      col=lerp(col,cream,lane(mask,-.093,.092)*.77)
      col=lerp(col,dark,Math.max(lane(mask,.085,.087),lane(mask,-.32,.113)*.7))
      return lerp(col,paper,Math.max(1-smooth(-.65,-.412,mask),smooth(.56,.83,z)*lane(mask,.148,.146)))
    }
    col=lerp(col,umber,lane(mask,.12,.127)*.67)
    return lerp(col,cream,lane(mask,.364,.091)*.66)
  }
  switch(name){
    case 'stilt':
      return lerp(paper,black,smooth(.41,.62,y-z*.44)*(1-smooth(.18,.6,z))*.94)
    case 'reef':return lerp(c.head,paper,1-smooth(-.67,-.45,y-.17*z))
    case 'littleHeron':
      col=lerp(c.head,paper,1-smooth(-.8,-.55,y-.24*z))
      col=lerp(col,color('1d302d'),smooth(.29,.469,y-.14*z))
      return lerp(col,coal,Math.max(lane(y,.09+.09*z,.063),lane(y,-.49+.042*z,.074))*(1-smooth(.1,.52,z)))
    case 'watercock':
      col=lerp(col,umber,smooth(.53,.72,y))
      return lerp(col,cream,lane(y,.302+.14*z,.063)*.67)
    case 'greyHeron':
      return lerp(paper,black,lane(y-.188*z,.15,.17,.074)*(1-smooth(.27,.45,z))*smooth(.26,.56,Math.abs(Math.cos(a))))
    case 'purpleHeron':
      col=lerp(col,buff,1-smooth(-.64,-.37,y))
      return lerp(col,black,Math.max(smooth(.45,.68,y-.32*z),lane(y-.09*z,.174,.047)*(1-smooth(.29,.47,z)),lane(y-.1*z,-.46,.085)))
    case 'nightHeron':
      return lerp(paper,c.back,smooth(.34,.51,y-.21*z)*(1-smooth(.48,.61,z)))
    case 'pondHeron':
      col=lerp(col,buff,smooth(.1,.46,y))
      return lerp(col,umber,clamp(lane(y,.09,.041)*.7+lane(y,-.33,.036)*.5+lane(y,.78,.045)*.74))
    case 'yellowBittern':return lerp(c.head,black,smooth(.46,.64,y-.16*z))
    case 'blackBittern':return lerp(c.head,color('edb747'),lane(y,-.45,.12)*(1-smooth(-.7,.16,z)))
    case 'cinnamon':return lerp(c.head,cream,1-smooth(-.77,-.5,y))
    case 'waterhen':return lerp(col,c.back,1-smooth(-.58,-.32,z+.59*y))
    case 'swamphen':return lerp(c.head,color('3d4c62'),smooth(.55,.96,y-.21*z))
    case 'bronzeWing':return lerp(c.head,paper,lane(y-.15*z,.39,.139)*(1-smooth(.63,.92,z)))
    case 'pheasant':
      col=lerp(paper,color('ecbc4b'),1-smooth(-1.14,-.43,z))
      return lerp(col,black,Math.max(smooth(.56,.73,y-.24*z),lane(y-.18*z,.02,.104)))
    case 'glossy':return lerp(col,lead,lane(y-.038*z,.3,.044)*.8)
    case 'stork':
      col=lerp(col,paper,smooth(.33,.45,y-.52*z))
      return lerp(col,c.bill,smooth(.56,1,z)*.82)
    case 'pelican':return lerp(col,lead,smooth(.45,.87,y-.28*z)*(.56+.36*Math.cos(12*y+z*7)))
    case 'woodSand':case 'commonSand':case 'marshSand':
      col=lerp(c.head,c.back,smooth(.18,.68,y-.17*z))
      col=lerp(col,paper,Math.max(1-smooth(-.79,-.27,y),lane(y-.144*z,.374,.086,.079)))
      return lerp(col,name==='marshSand'?lead:dark,lane(y-z*.16,.078,.084,.053)*smooth(-1.15,-.59,z))
    case 'pintail':return lerp(c.head,paper,lane(y-.38*z,-.25,.094)*(1-smooth(-.83,-.54,z)))
    case 'shoveler':return lerp(c.head,color('244a4d'),smooth(-.1,.83,y-.2*z))
    case 'garganey':
      col=lerp(col,cream,lane(y,.01+.07*Math.cos(13*z),.03)*.25)
      return lerp(col,paper,lane(y,.418+.12*z-.335*z*z,.133+.047*clamp(-z),.057)*(1-smooth(.28,.76,z)))
    case 'spotDuck':
      return lerp(col,dark,Math.max(smooth(.5,.73,y-.21*z),lane(y-.21*z,.03,.127),lane(y-.083*z,-.29,.032)*.64))
    case 'whistling':return lerp(col,umber,smooth(.33,.66,y-.3*z))
    case 'harrier':
      col=lerp(c.head,buff,smooth(.19,.64,y-.09*z))
      return lerp(col,c.back,Math.max(lane(y-.26*z,.047,.196)*smooth(-1.15,-.67,z),lane(z+.3*y,.43,.084)*smooth(.08,.55,-y)))
    default:return col
  }
}
