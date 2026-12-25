// Package the completed continuous five-minute walk. No new frames, cuts,
// speed adjustments, overlays or second source of audio are introduced.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {copyFileSync,readFileSync,writeFileSync} from 'node:fs'
import ffmpeg from '@ffmpeg-installer/ffmpeg'

const root='.work/morning-film/rising'
const json=f=>JSON.parse(readFileSync(f,'utf8'))
const trace=json(root+'-trace.json')
const timeline=json(root+'-timeline.json')
assert.equal(trace.version,5)
assert.equal(trace.seed,2481)
assert.equal(trace.events.filter(e=>e.type==='photo').length,8)
assert.equal(trace.actions.filter(a=>['clock','stage','weather'].includes(a.action.type)).length,0)
for(const id of ['shallows','kingfisher-branch-11']){
  const photo=trace.events.find(e=>e.type==='photo'&&e.detail===id)
  assert.ok(photo)
  assert.ok(trace.events.some(e=>e.type==='catch'&&e.detail===id&&e.food==='fish'&&e.tick<=photo.tick&&photo.tick-e.tick<120))
}
assert.ok(Math.abs(timeline.videoSeconds-300)<3)
assert.equal(timeline.frames,Math.round(timeline.fps*timeline.videoSeconds))
const cue=name=>timeline.timeline.find(t=>t.name===name).seconds
const morning=[
  [0,'Breakfast at the shallows'],
  [cue('West pool')-.25,'Over the trees'],
  [cue('Tree line'),'Indian Roller'],
  [cue('Photograph · myna-branch-2')-5.5,'Myna and bee-eaters'],
  [+(cue('Walking to Mudflat bend')-1.4).toFixed(2),'The walk to Mudflat bend'],
  [cue('The rising'),'The harrier'],
  [cue('First lift')-1,'Long Pool takes flight'],
  [cue('Photograph · woodSand-5')-8,'A closer look'],
  [cue('Quiet bank')-.35,'The kingfisher dives'],
  [cue('Reviewing the photographs'),'Eight sightings']
]
for(let i=1;i<morning.length;i++)assert.ok(morning[i][0]>morning[i-1][0]&&morning[i][0]<296)
const credits=['First Light · Pallikaranai Marsh / A morning walk. Continuous gameplay in Chrome using scripted keyboard and mouse inputs.',
  'Field recordings trimmed, filtered, levelled, spatialised and encoded in the game. Ambience loops.',
  ...Object.values(json('public/assets/sound/recordings.json')).map(s=>'© '+s.author+' · '+s.where+' · '+s.page+' · '+s.license)].join('\n')
execFileSync(ffmpeg.path,['-loglevel','error','-y','-i',root+'.mp4','-map','0','-c','copy',
  '-metadata','title=First Light · A morning walk at Pallikaranai Marsh','-metadata','comment='+credits,'-movflags','+faststart','evidence/morning.mp4'])
for(const name of ['sunrise','overhead','journal','catch','roller','myna','fish']){
  copyFileSync(root+'-'+name+'.png','evidence/morning-'+name+'.png')
}
copyFileSync(root+'-study.png','evidence/morning-inspector.png')
for(const suffix of ['-trace.json','-story.jpg','-timeline.json'])copyFileSync(root+suffix,'evidence/morning'+suffix)
const path='evidence/watch-chapters.js'
const chapters=JSON.parse(readFileSync(path,'utf8').split(' = ')[1])
writeFileSync(path,'window.walkChapters = '+JSON.stringify({...chapters,morning},null,2)+'\n')
console.log('Saved morning.mp4',timeline.videoSeconds,'seconds',morning)
