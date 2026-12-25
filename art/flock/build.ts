import { readFileSync,writeFileSync,existsSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { additions,isTreeBird } from '../../src/sim/fauna'
import { perchFrame,trunk,claws } from '../perches/frame'
import { face } from '../perches/heads'
import { pairs,paired,study } from '../../src/sim/plumage'
import { Sculpture } from '../birds/sculpt'
import { rig,torso } from './frame'
import { head } from './heads'
import { feet,tail } from './limbs'
import { wings } from './wings'

for(const id of additions)for(const female of (paired(id)?[false,true]:[false])){
  if(process.argv.length>2&&!process.argv.slice(2).includes(id))continue
  const perched=isTreeBird(id)?perchFrame(id):undefined
  const s=perched??rig(id,female)
  for(const high of [true,false]){
    const m=new Sculpture(high)
    if(perched){
      trunk(m,perched)
      face(m,perched)
      claws(m,perched)
    }else{
      torso(m,s)
      head(m,s)
      feet(m,s)
      tail(m,s)
    }
    wings(m,s)
    await m.save(study(id,female),{width:.39*s.f.head,box:Math.max(s.f.crown*1.36,s.f.span*.91,2.612*s.f.chord)})
  }
}
// One request for the small models. Each GLB contains its own byte length.
// High-resolution assets are individual files requested as they come close.
for(const [pack,forms] of [['flock',additions],['plumages',pairs.map(id=>study(id,true))]] as const){
  const low=forms.map(id=>'art/models/'+id+'-low.glb')
  if(low.every(v=>existsSync(v))){
    const data=Buffer.concat(low.map(file=>readFileSync(file)))
    writeFileSync('public/assets/birds/'+pack+'.pack',gzipSync(data,{level:8}))
  }
}
