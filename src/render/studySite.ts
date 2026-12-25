import { type Bird } from '../sim/birds'
import { smooth,TAU } from '../sim/math'
import { Batch, rgb, up, type Vec } from './geometry'
import type { Palette } from './materials'

// Small physical supports travel with explicitly staged test encounters.
// Ordinary field birds instead use the fixed pool beds and timber.
export function studySite(p:Palette,b:Bird){
  if(!b.staged||b.species==='egret')return
  const q=new Batch(),{x,y,z}=b.home
  if(b.species==='cormorant'){
    const at=(u:number,v:number,w:number):Vec=>[x+u,y+v,z+w]
    q.tube([at(-.26,-1.32,.49),at(-.16,-.57,.46),at(-.05,-.16,.416),at(-.038,-.095,.27),at(0,-.077,0),at(.032,-.1,-.26),at(.041,-.19,-.49)],
      [.175,.141,.112,.093,.081,.053,.015],rgb(0x927f6b),12,0,1.52)
    q.tube([at(.032,-.1,-.26),at(.049,-.064,-.328),at(.063,.061,-.39)],
      [.043,.022,.005],rgb(0x836d54),7,0,1.42)
    return q.mesh(p.scene,'Study perch',p.wood)
  }
  for(let j=0;j<=6;j++){
    for(let i=0;i<=36;i++){
      const a=TAU*i/36,r=j/6*(1.55+.15*Math.cos(a*3)+.127*Math.cos(a*5))
      const h=y-.32*smooth(.43,1,r)
      const k=q.vert([x+r*Math.sin(a),h,z+1.57*r*Math.cos(a)],up,up,6,0)
      if(j&&i)q.bridge(k-38,k-1)
    }
  }
  return q.mesh(p.scene,'Study mudflat',p.earth)
}
