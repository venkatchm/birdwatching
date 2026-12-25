// One minute of cuts from the full recording. Preserve actual gameplay speed,
// framing and game sound. Each shot is specified relative to a recorded cue.
import { execFileSync } from 'node:child_process'
import { readFileSync,writeFileSync,renameSync } from 'node:fs'
import assert from 'node:assert/strict'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import {trees,dive} from './trees-chapters.mjs'

const info=JSON.parse(readFileSync('evidence/rising-timeline.json','utf8'))
const cue=name=>info.timeline.find(t=>t.name===name).seconds

const chapters={
  morning:JSON.parse(readFileSync('evidence/watch-chapters.js','utf8').split(' = ')[1]).morning,
  trees,dive,
  reeds:[[0,'Reed Walk'],[3.1,'The fence opening'],[10.7,'Looking through the stems'],[38.2,'A movement on the left'],[52.42,'The photograph']],
  full:[
    [0,'The shallows'],
    [cue('Walking to Mudflat bend'),'Mudflat bend'],
    [cue('The rising'),'The watcher'],
    [cue('First lift')-.36,'The flock takes off'],
    [cue('Photograph · stilt-4')-4.1,'Stilts and sandpipers'],
    [cue('After the turn'),'Pelicans and ducks'],
    [cue('Reviewing the photographs'),'The field journal'],
    [cue('Among the reeds'),'Reeds and lily beds']
  ],
  trailer:[[0,'The shallows'],[10,'White Wagtail'],[18,'The watcher'],[23,'The flock takes off'],[38,'After landing'],[48,'Open water'],[54,'The field journal']]
}
const shots=[
  [0,6],
  [cue('Walking to Mudflat bend')+3.8,4],
  [cue('Photograph · mudflat')-4.1,4],
  [cue('Study · wagtail')+2.7,4],
  [cue('Long Pool'),5],
  [cue('First lift')-.32,15],
  [cue('Photograph · stilt-4')-3.07,3],
  [cue('A call from Pallikaranai'),4],
  [cue('Photograph · woodSand-5')-3.08,3],
  [cue('Photograph · pelican-0')-3.08,3],
  [cue('Photograph · shoveler-4')-3.09,3],
  [cue('Six sightings')-.19,3],
  [info.videoSeconds-3.04,3]
]
// Keep the field recordists' attribution in both files when copied away
// from the player. The game contains the complete interactive credits.
const sound=JSON.parse(readFileSync('public/assets/sound/recordings.json','utf8'))
const comment=['First Light / The Rising. Browser gameplay capture.',
  'Game sound sources, trimmed, filtered, levelled, placed in stereo and encoded. Ambience loops.',
  ...Object.values(sound).map(s=>'© '+s.author+' · '+s.where+' · '+s.page+' · '+s.license)
].join('\n')
const credits=['-metadata','comment='+comment,'-metadata','title=The Rising · Pallikaranai Marsh']
execFileSync(ffmpeg.path,['-hide_banner','-loglevel','error','-y','-i','evidence/rising.mp4','-map','0','-c','copy','-movflags','+faststart',...credits,'evidence/rising-credited.mp4'],{stdio:'inherit'})
renameSync('evidence/rising-credited.mp4','evidence/rising.mp4')
writeFileSync('evidence/watch-chapters.js','window.walkChapters = '+JSON.stringify(chapters,null,2)+'\n')
writeFileSync('evidence/rising-cuts.json',JSON.stringify(shots.map(([at,duration])=>({sourceFrame:Math.round(at*30),frames:duration*30})),null,2)+'\n')
assert.equal(info.fps,30)
assert.equal(shots.reduce((sec,[,length])=>sec+length,0),60)
const count=shots.length
const lanes=k=>shots.map((s,i)=>'['+k+i+']').join('')
const parts=[
  '[0:v]split='+count+lanes('v'),
  '[0:a]aresample=48000:first_pts=0,asplit='+count+lanes('a')
]
let input=''
for(const [i,[time,length]] of shots.entries()){
  const first=Math.round(time*30),end=first+length*30
  assert.ok(first>=0 && end<=info.frames)
  parts.push('[v'+i+']trim=start_frame='+first+':end_frame='+end+',setpts=PTS-STARTPTS[vx'+i+']')
  parts.push('[a'+i+']atrim=start_sample='+(first*1600)+':end_sample='+(end*1600)+',asetpts=PTS-STARTPTS,afade=t=in:d=0.06,afade=t=out:st='+(length-.08)+':d=0.08[ax'+i+']')
  input+='[vx'+i+'][ax'+i+']'
}
parts.push(input+'concat=n='+count+':v=1:a=1[video][audio]')
parts.push('[video]scale=1152:720:flags=lanczos[screen]')
execFileSync(ffmpeg.path,['-hide_banner','-loglevel','error','-y','-i','evidence/rising.mp4',
  '-filter_complex',parts.join(';'),'-map','[screen]','-map','[audio]',
  '-c:v','libx264','-preset','fast','-threads','6','-crf','20','-pix_fmt','yuv420p','-colorspace','bt709',
  '-r','30','-c:a','aac','-b:a','160k','-movflags','+faststart',...credits,'evidence/rising-edited.mp4'],{stdio:'inherit'})
renameSync('evidence/rising-edited.mp4','evidence/rising-trailer.mp4')
console.log('Saved one minute from the recorded walk.')
