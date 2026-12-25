import {writeFileSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {NodeIO} from '@gltf-transform/core'
import {guide} from '../src/fieldGuide'
import {species} from '../src/sim/optics'
import {paired} from '../src/sim/plumage'
import {Marsh} from '../src/sim/marsh'
import {voices,hasVoice} from '../src/sim/sounds'
const io=new NodeIO()
const walk=new Marsh(2481)
const lines=[
  '# Bird models in The Rising','',
  'This inventory counts the original GLBs on disk and individuals in the default game seed. Numbers describe this interpretation. They do not estimate abundance on site. The measurements below come from the spread-wing shape key, in centimetres from wingtip to wingtip. Each link opens the corresponding uncompressed Blender-compatible GLB. The number on the link is its triangle count.','',
  'Use the [source notes](ASSETS.md) for the build and [recording credits](../public/credits.html) for the edited audio files. A dash means that species has no attributed recording in the game. The models and Tamil names await local review.','',
  '| Study | Tamil | Scientific name | Birds | Detailed | Reduced | Span | Recording locality |',
  '| --- | --- | --- | ---: | ---: | ---: | ---: | --- |'
]
let total=0
const files:string[]=[]
for(const id of species){
  const entry=guide[id]
  for(const female of paired(id)?[false,true]:[false]){
    const count=walk.birds.filter(b=>b.species===id&&!!b.female===female).length
    total+=count
    const key=id+(female?'-female':'')
    const links=[]
    let span=0
    for(const detail of ['','-low']){
      const path='art/models/'+key+detail+'.glb'
      files.push(path.split('/').at(-1)!)
      const mesh=(await io.read(path)).getRoot().listMeshes()[0]
      const p=mesh.listPrimitives()[0]
      const rest=p.getAttribute('POSITION')!.getArray()!
      const tags=p.getAttribute('_MOTION')!.getArray()!
      const delta=p.listTargets()[1].getAttribute('POSITION')!.getArray()!
      let lo=Infinity,hi=-Infinity
      for(let i=0;i<rest.length;i+=3){
        if(Math.abs(tags[i/3*2])!==4)continue
        const x=rest[i]+delta[i]
        lo=Math.min(lo,x)
        hi=Math.max(hi,x)
      }
      if(detail==='')span=+(100*(hi-lo)).toFixed(1)
      links.push('['+(p.getIndices()!.getCount()/3).toLocaleString('en-US')+'](../'+path+')')
    }
    const variant=paired(id)?female?' · female':' · male':''
    lines.push('| '+[entry.name+variant,entry.tamil,'*'+entry.latin+'*',count,...links,span,hasVoice(id)?voices[id]:'—'].join(' | ')+' |')
  }
}
assert.deepEqual(files.sort(),readdirSync('art/models').filter(f=>f.endsWith('.glb')).sort())
assert.equal(total,walk.birds.length)
lines.push('','**'+species.length+' species · '+files.length/2+' studies · '+files.length+' GLBs · '+total+' individuals**','')
writeFileSync('docs/MODELS.md',lines.join('\n'))
console.log(lines.at(-2))
