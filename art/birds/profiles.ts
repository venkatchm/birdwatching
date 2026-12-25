import { smooth } from '../../src/sim/math'
import { add, color, lerp, mul, sub, tilt, type Knot, type V, type Poses } from './sculpt'
import type { Original } from '../../src/sim/optics'

export const ivory=color('fbf9f3'), down=color('cbc8c0'),ink=color('222125'), ash=color('767779')
export const midnight=color('22252b'), bronze=color('393635'), teal=color('384549')
export type Study={
  name:Original, body:Knot[], neck:Knot[][], head:Knot[], skull:Poses, pitch:[number,number,number],
  eye:V, iris:string, radius:number, shoulder:V, tail:V, leg:V[], width:number, span:number,
  bill:Knot[], billColor:string, legColor:string, footColor:string, mantle:V,
  bodyTilt:number,flightTilt:number
}
// Measurements are artist fits around the ratios in docs/research/birds.md.
// For a loft, +z runs forward and radii measure lateral and vertical extent.
export const egret:Study={
  name:'egret',mantle:ivory,
  body:[[-146,244,.5,1],[-123,247,18,15],[-91,250,31,29],[-53,252,44,47],[-12,253,51,56],[28,255,52,58],[59,257,45,53],[83,262,33,44],[98,268,20,29],[103,274,1,2]],
  bodyTilt:.33,flightTilt:.08,
  neck:[
    [[44,242,36,34],[79,257,37,34],[96,285,30,31],[91,317,23,22],[64,351,18,18],[45,382,16,16],[45,420,15,16],[59,444,16,16],[81,454,17,16]],
    [[37,247,33,32],[74,237,33,32],[109,227,29,28],[133,213,24,23],[153,193,19,19],[176,175,16,16],[204,159,16,16],[225,137,17,16],[236,108,17,16]],
    [[43,247,36,34],[72,254,37,32],[106,251,29,28],[122,266,24,23],[110,281,20,19],[92,294,17,17],[100,310,16,16],[124,315,16,16],[146,311,17,16]]
  ],
  skull:[[87,457,0],[236,108,0],[146,311,0]],pitch:[.085,1.14,.058],
  head:[[-35,-1,1,1],[-28,-1,11,13],[-17,0,17,18],[0,1,18,20],[12,0,16,18.5],[25,-1,12,14],[33,-3,7.4,8],[39,-3,1,1]],
  eye:[14.9,2.3,17.1],radius:4.45,iris:'dfb74f',
  bill:[[15,-4,5,3],[25,-4,8,7.6],[37,-4.9,6.3,6.5],[62,-6.4,4.6,5.1],[97,-8.4,2.8,3.6],[115,-9.9,1.5,2.1],[125,-11.2,.12,.16]],
  billColor:'16171b',legColor:'202127',footColor:'dba42d',
  shoulder:[31,281,62],tail:[0,241,-92],span:460,width:55,
  leg:[[20,222,-5],[21,105,-24],[22,8,2]]
}
export const cormorant:Study={
  name:'cormorant',mantle:midnight,
  body:[[-102,67,1,1],[-91,79,31,29],[-73,98,43,41],[-43,118,51,53],[-10,133,53,60],[26,146,49,62],[56,160,44,55],[79,173,34,42],[92,185,21,24],[97,194,1,1]],
  bodyTilt:.55,flightTilt:.54,
  neck:[
    [[31,151,36,38],[62,180,33,34],[75,205,27,26],[70,227,21,20],[60,252,19,19],[61,273,19,20],[81,288,19,18],[94,289,18,17]],
    [[32,145,36,38],[76,159,32,30],[100,154,25,28],[117,130,21,20],[132,101,19,19],[151,76,19,19],[176,64,19,19],[198,51,16,17]],
    [[41,142,33,36],[56,143,33,32],[87,146,27,28],[110,145,24,23],[136,153,22,21],[156,164,19,19],[173,171,19,20],[192,174,18,17]]
  ],
  skull:[[94,289,0],[198,51,0],[192,174,0]],pitch:[-.07,.99,-.01],
  head:[[-36,0,1,1],[-29,0,14,15],[-20,1,19,20],[0,0,19,21],[13,-1,16,17],[23,-3,9,10],[29,-3,1,1]],
  eye:[16.9,2.1,10],radius:4.1,iris:'576963',
  bill:[[5,-6,4,4],[16,-5,7.5,8],[28,-6,5.7,6],[42,-6.1,4.6,4.87],[50,-6.6,4.1,4.8],[54,-7.4,3.1,4.31],[56.9,-10,2,2.8],[56.2,-13,1.2,2.2],[54.7,-14.8,.18,.19]],
  billColor:'9c8274',legColor:'272326',footColor:'373032',
  shoulder:[31,171,43],tail:[0,90,-77],span:432,width:54,
  leg:[[26,86,-18],[26,37,-28],[27,6,-8]]
}
export const wagtail:Study={
  name:'wagtail',mantle:ash,
  body:[[-54,29,.3,.4],[-41,31,6,5],[-30,34,8.4,8],[-18,38,12.1,12.8],[-5,43,14.8,16.7],[6,47,16.1,18.9],[17,50,14.9,19.5],[26,54,12.3,16.8],[30.7,56.4,8,10.9],[32.1,57.8,.31,.5]],
  bodyTilt:.912,flightTilt:.409,
  neck:[
    [[8,49,12.4,14],[15,53,13.8,16.3],[19,58,13.05,16.4],[22.1,64,11.35,13.2],[23.1,69,10.57,10.1],[26.2,72,8.5,7.8]],
    [[11,35,12,13],[17,31,12,12],[23,28,11,12],[28,23,10,11],[32,23,9.8,10],[35,23.7,8.3,9]],
    [[12,44,12.1,14],[18,46,11.9,12],[25,48,11,11],[31,49,10.6,11],[37,50,9.8,10],[42,49,8.7,9]]
  ],
  skull:[[26.6,72.6,0],[35,23.7,0],[42,49,0]],pitch:[-.012,.87,-.097],
  head:[[-17,-2.7,.3,.3],[-14,-1.42,6.3,7.76],[-9,-.09,10.13,11.21],[-2,.33,11.63,12.16],[4,.18,10.79,11.14],[8.6,.46,9.42,9.08],[12.9,.56,6.21,5.66],[15.2,.03,3.61,3.15],[16.9,-.7,.12,.14]],
  eye:[10.31,-.29,6.02],radius:2.32,iris:'392d24',
  bill:[[9,-1.3,1.52,.4],[12.7,-1.01,3,2.18],[15.8,-.88,2.29,2.03],[19.65,-.56,1.8,1.49],[24,-.38,1.16,.98],[28.65,-.26,.51,.44],[30.25,-.39,.06,.09]],
  billColor:'29282b',legColor:'2c2927',footColor:'393331',
  shoulder:[9,56,19],tail:[0,34,-35],span:125,width:15.8,
  leg:[[5.85,36,-.5],[6,24,-8],[6.45,1.67,1]]
}
export function headAt(s:Study,k:number):V {
  return [0,s.skull[k][1],s.skull[k][0]]
}
export const placeHead=(s:Study)=>(p:V,k:number)=>add(headAt(s,k),tilt(p,s.pitch[k]))
export const placeBody=(s:Study)=>(p:V,k:number)=>{
  const pivot:V=[0,s.body[4][1],0]
  return k===0?p:add(pivot,tilt(sub(p,pivot),k===1?s.bodyTilt:s.flightTilt))
}
// Plumage follows the same boundary on the overlapping upper breast,
// throat, and feather tips. The winter bib stops short of the white chin.
export function throatColour([x,h,z]:V,c:V){
  const border=.31*Math.sin(3.1*x+.24*h)+.137*Math.sin(x*6.1)
  const front=smooth(17.8,26.6,z)
  const chin=smooth(57.57,59.64,h+border)*smooth(18.3,23,z)
  const bib=smooth(48.7,51.27,h-.025*x*x+border)
  return lerp(lerp(c,lerp(ivory,ink,bib),front),ivory,chin)
}
export function bodyColor(s:Study,p:V,u:number,a:number){
  const up=Math.sin(a)
  if(s.name==='egret')return lerp(down,ivory,.38+.61*(up+1)*.5)
  if(s.name==='cormorant')return lerp(color('201f23'),teal,.09+.32*(up+1)*.5)
  const c=lerp(ivory,ash,smooth(-.61,.23,up))
  return throatColour(p,mul(c,.986+.014*u))
}
