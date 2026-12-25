import { Sculpture } from './birds/sculpt'
import { bodyColor, cormorant, egret, placeBody, wagtail } from './birds/profiles'
import { head } from './birds/head'
import { legs,tail } from './birds/limbs'
import { wings } from './birds/wings'

for(const study of [egret,cormorant,wagtail]) {
  if(process.argv.length>2&&!process.argv.slice(2).includes(study.name))continue
  for(const detail of [true,false]){
    const m=new Sculpture(detail)
    m.loft([study.body],(p,u,a)=>bodyColor(study,p,u,a),33,40,{place:placeBody(study)})
    head(m,study)
    legs(m,study)
    tail(m,study)
    wings(m,study)
    await m.save(study.name)
  }
}
