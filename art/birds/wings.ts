import { clamp, mix, random, smooth } from '../../src/sim/math'
import { color, curve, lerp, mul, type V, type Sculpture } from './sculpt'
import { ash, ink, ivory, midnight, placeBody, type Study } from './profiles'

// Folded contour rings. Each row gives z, top, bottom and lateral offset.
const outline = {
  egret:[[77,274,272,34],[58,300,244,45],[24,311,224,54],[-19,309,215,55],
    [-61,300,212,47],[-106,282,215,35],[-146,263,224,20],[-176,244,242,7]],
  wagtail:[[24,55,54,12],[17,63,47,14],[6,64,42,16],[-7,60,37,15.3],
    [-21,53.2,32.2,12.65],[-37,43,28.6,8.5],[-49,34,24.6,5],[-63,23.8,22.9,2.9]],
  cormorant:[[62,175,173,37],[47,198,145,48],[22,202,121,55],[-9,194,98,55],
    [-44,178,74,49],[-81,143,50,39],[-117,98,36,25],[-143,42,40,12]]
}

// Positions are fractions of the semi-span in the open-wing pose. Unlike
// the folded view each primary has a distinct heading and an exposed tip.
// Each station gives the leading edge, trailing edge and vertical offset.
const plans={
  egret:{
    stations:[[.135,-.209,.0],[.125,-.322,.013],[.171,-.364,.037],[.242,-.35,.053],
      [.23,-.307,.054],[.187,-.27,.042],[.132,-.214,.017],[.036,-.112,-.025]],
    fingers:[[.885,.135],[.959,.086],[.995,.018],[.987,-.056],[.953,-.123],
      [.912,-.188],[.872,-.253],[.796,-.292],[.714,-.31],[.64,-.321]]
  },
  cormorant:{
    stations:[[.117,-.178,.0],[.083,-.252,.013],[.076,-.303,.022],[.167,-.292,.043],
      [.181,-.27,.039],[.145,-.214,.014],[.079,-.164,-.003],[.008,-.083,-.052]],
    fingers:[[.927,.073],[.988,.02],[.998,-.042],[.971,-.096],[.939,-.143],
      [.89,-.179],[.834,-.214],[.767,-.223],[.695,-.244],[.627,-.25]]
  },
  wagtail:{
    stations:[[.124,-.171,0],[.12,-.223,.032],[.118,-.271,.071],[.197,-.278,.088],
      [.183,-.242,.064],[.127,-.205,.04],[.038,-.15,.012],[-.076,-.124,-.012]],
    fingers:[[.916,-.012],[.988,-.048],[.997,-.09],[.968,-.125],[.938,-.163],
      [.879,-.188],[.818,-.211],[.756,-.228],[.693,-.238],[.637,-.244]]
  }
}

export function wings(m:Sculpture,s:Study){
  const w=s.name==='wagtail',e=s.name==='egret',c=s.name==='cormorant'
  const rand=random(162)
  const scale=s.width/54
  const cover=e?ivory:w?ash:color('424447')
  const base=e?color('e7e3dc'):w?color('383739'):midnight
  const body=placeBody(s)
  const plan=plans[s.name]
  const darkBrown=color('504a44')
  type Pair=[number,number]
  if(e){
    // White lower back and rump meet the upper tail coverts below the
    // mantle. The folded primaries fan apart from it on takeoff.
    m.loft([[[-169,246,.3,.2],[-154,251,9,8],[-136,255,16,14],
      [-111,261,21,21],[-86,266,24,26],[-56,269,23,29],[-31,270,12,24],[2,259,.1,.1]]],
    (_,u,a)=>mul(ivory,.954+.044*Math.sin(a)),21,22,{place:body})
  }

  for(const sign of [-1,1]){
    const part=sign*4
    function chord(x:number,f:number):Pair {
      const [front,back]=curve(plan.stations,x)
      return [x,mix(front,back,f)]
    }
    function surface(u:number,v:number,h:number,tint:V,open:Pair){
      const [z,top,bottom,width]=curve(outline[s.name],u)
      const a=Math.max(0,Math.sin(v*Math.PI))
      // Scapulars curve over the mantle. Tuck the dorsal edge of the
      // far wing down into the back, especially from the raised trail.
      const side=smooth(.0,.38,v)
      const edge=.55+.5*Math.pow(a,.68)
      const lateral=width*mix(Math.sqrt(a)-.083,edge,side)+.024*s.width*side
      const inset=(e?4.2:c?4.8:1.8)*(1-smooth(.0,.085,v))
      const p:V=[sign*(lateral+h*scale*smooth(0,.17,v)),mix(top,bottom,v)+h*scale*(.5-v)-inset,z]
      const [x,forward]=open
      const [front,back,rise]=curve(plan.stations,x)
      const camber=Math.sin(Math.PI*clamp((front-forward)/(front-back)))
      const y=s.body[4][1]+s.width*.43+s.span*(rise+.024*camber)+h*scale
      const fly:V=[sign*x*s.span,y,forward*s.span]
      return {xyz:[p,body(p,1),fly] as [V,V,V],c:tint,part,weight:x}
    }

    // Short leading surface joins the wrist and shoulder. Individual flight
    // feathers below it form the trailing outline all the way to the wingtip.
    m.grid(27,17,(u,v)=>{
      const x=.052+u*.753
      const fade=smooth(.6,.805,x)
      return surface(.004+u*.904,.012+v*.948,-.14,lerp(cover,base,smooth(.12,.82,u)),
        chord(x,.005+fade*.18+v*(.7-fade*.42)))
    },sign<0)

    type Row='primary'|'secondary'|'covert'|'bar'
    function plume(row:Row,root:Pair,tip:Pair,width:number,start:Pair,end:Pair,
      closedWidth:number,lift:number,tint:V,jitter=.04){
      const large=row==='primary'||row==='secondary'
      const [dx,dz]=[tip[0]-root[0],tip[1]-root[1]]
      const length=Math.hypot(dx,dz)
      const shade=1+(rand()-.5)*jitter
      const curveHeight=rand()*.0095
      m.grid(large?13:10,large?8:6,(t,a)=>{
        const f=a*2-1,across=Math.abs(f)
        const endShape=large?.073:w?.078:.159
        const q=t*(1-endShape*f*f)
        const leading=row==='primary' && f<0
        const splay=Math.sqrt(.12+.88*Math.sin(Math.pow(t,.87)*2.79))
        const taper=row==='primary'?1-smooth(.54,.96,t)*(e?.52:w?.21:.32):1
        const off=f*width*splay*taper*(leading?.76:1)
        const x=mix(root[0],tip[0],q)-dz/length*off
        const z=mix(root[1],tip[1],q)+dx/length*off+curveHeight*Math.sin(Math.PI*q)
        const u=clamp(mix(start[0],end[0],q))
        const v=clamp(mix(start[1],end[1],q)+f*closedWidth*splay,.002,.995)
        const hump=1-f*f
        const relief=lift+(large?1.14:.82)*hump+Math.sin(t*Math.PI)*.49+(across<.11?.24:0)
        const edge=smooth(.68,1,across)
        let pigment=tint
        if(w){
          if(row==='bar'){
            const band=smooth(.626,.894,q)*smooth(.059,.172,mix(start[1],end[1],t))
            pigment=lerp(tint,ivory,band*(.993-.117*edge))
          }else if(large){
            // Pale outer webs follow the overlap, leaving a narrow
            // unbroken margin along the trailing edge of each tertial.
            const tertial=lift>1.5
            const edging=smooth(tertial?.28:.45,tertial?.67:.887,across)*(f>.0?1:.32)
            const wear=smooth(.84,.986,t)*.33
            const paleEdge=row==='secondary'?.988:.665
            pigment=lerp(tint,color('f3e9d7'),Math.max(edging,wear)*paleEdge)
          }
        }
        if(c){
          const border=smooth(.81,.961,t)*.79+edge*.39
          pigment=lerp(tint,ink,clamp(border))
          if(large)pigment=lerp(pigment,color('635e51'),smooth(.94,1,t)*.4)
        }
        let tone=(.894+.124*hump+.016*Math.cos(a*12))*(.95+.05*t)
        if(c)tone*=.94+.14*hump+.035*Math.sin(t*13)
        return surface(u,v,relief,mul(pigment,tone*shade),[x,z])
      },sign<0)
    }

    const n=m.detailed?10:7
    for(let i=0;i<n;i++){
      const a=i/(n-1)
      const [x,z]=curve(plan.fingers,a)
      const root=chord(.54+.11*(1-a),.085+.459*a)
      const width=(e?.06:.053)*(10/n)
      const v=.085+.857*a
      plume('primary',root,[x,z],width,[.21+.19*a,v],[.996-.145*a*a,v*.9+.05],1/n,
        .32+.044*i,base)
    }
    const count=m.detailed?(w?9:13):8
    for(let i=0;i<count;i++){
      const a=(i+.5)/count, x=.074+.528*a
      const start=chord(x,.24)
      const tip=chord(x+.023+.025*a,.985+.034*rand())
      const f=.082+.862*a
      const shade=.89+rand()*.12
      plume('secondary',start,tip,.455/count,[.084+.17*a,f*.79],
        [.766+.13*a-.109*a*a,f],.983/count,.97+.22*a,
        mul(e?ivory:w?darkBrown:color('343539'),shade))
    }
    // A few pale-edged tertials sweep back lengthwise under both rows
    // of coverts. Their long cream fringes separate the dark primaries.
    if(w)for(let i=0;i<4;i++){
      const f=i/3
      plume('secondary',chord(.12+.039*i,.22),chord(.203+.046*i,.997),
        .046,[.326,.25+f*.53],[.748+.12*f,.146+.659*f],.129,
        1.88+.126*i,color('4a423e'))
    }
    const rows=m.detailed?4:w?3:2
    for(let j=0;j<rows;j++){
      const t=j/(rows-1)
      const count=m.detailed?(w?10:14)-j:7
      for(let i=0;i<count;i++){
        const f=(i+.51)/count
        const x=.062+f*(.63-.085*t)
        const root=chord(x,.267-.27*t)
        const tip=chord(x+.06+.049*f,.728-.491*t+.019*rand())
        const top=.026+f*.775
        // Give the longer row a little more exposure at mid-wing. The
        // pale band follows the wing crease from the alula to the flank.
        const edge=w?(j===0?.012:j===1?-.044:0)*Math.sin(f*3.14):0
        const end=w?.715-.268*t-.325*f-.052*f*f+.02*Math.sin(f*4.1)+.011*rand()+edge
          :.676-.373*t-.135*f*f+.038*Math.sin(4.38*f)+.009*rand()
        const shade=.95+rand()*.099
        const tint=w?lerp(j<2?color('493f3a'):j===2?color('383636'):ash,ash,1-smooth(.09,.33,f)):cover
        plume(w&&(j===0||j===rows-2)?'bar':'covert',root,tip,.622/count,
          [Math.max(.002,end-.286),top],[end,.034+f*.887],1.12/count,
          (w?2.49:1.96)+j*(w?.78:.89)+.17*f,mul(tint,shade))
      }
    }
  }
}
