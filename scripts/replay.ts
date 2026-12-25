// No DOM, renderer, external resources or browser required.
import {readFileSync} from 'node:fs'
import {isDeepStrictEqual} from 'node:util'
import {replay, type Trace} from '../src/sim/marsh'

if(process.argv.length!==3)throw Error('Pass the path to one exported JSON trace.')
const trace:Trace=JSON.parse(readFileSync(process.argv[2],'utf8'))
const m=replay(trace)
const events=m.trace().events
if(!isDeepStrictEqual(trace.events,events)){
  const i=events.findIndex((event,i)=>!isDeepStrictEqual(event,trace.events[i]))
  const at=i<0?events.length:i
  console.error('Divergence at event '+at,{expected:trace.events[at],actual:events[at]})
  process.exitCode=1
}else{
  console.log('Exact replay of '+events.length+' events over '+m.tick+' ticks with seed '+m.seed)
  console.log('Exposures',events.filter(e=>e.type==='photo'))
  console.log('Final position',m.player)
}
