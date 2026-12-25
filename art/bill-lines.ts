import { readFileSync,writeFileSync } from 'node:fs'
import { species } from '../src/sim/optics'
import { pairs,study } from '../src/sim/plumage'

// Export just the feeding landmarks. The simulation stays independent
// of Babylon, network requests and model loading order.
const lines:string[]=[]
for(const id of [...species,...pairs.map(s=>study(s,true))]){
  const bytes=readFileSync('art/models/'+id+'.glb')
  const header=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)))
  const line=header.meshes[0].extras.billLine
  if(line?.length!==11)throw Error('Missing bill profile for '+id)
  lines.push('  '+JSON.stringify(id)+':'+JSON.stringify(line))
}
writeFileSync('src/sim/bill-lines.json','{\n'+lines.join(',\n')+'\n}\n')
