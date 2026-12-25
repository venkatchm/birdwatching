// One minute of cuts from the full recording. Preserve actual gameplay speed,
// framing and game sound. Each shot is specified relative to a recorded cue.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import ffmpeg from '@ffmpeg-installer/ffmpeg'

const info=JSON.parse(readFileSync('evidence/timeline.json','utf8'))
const cue=name=>info.timeline.find(t=>t.name===name).seconds
const shots=[
  [0,6],
  [cue('Study · egret')+4.5,5],
  [cue('Photograph · timber')-5.1,5],
  [cue('Study · cormorant')+9.4,6],
  [cue('A swimmer in open water')+2.4,5],
  [cue('Takeoff')-.45,5],
  [cue('Walking to Mudflat bend')+.35,6],
  [cue('Photograph · mudflat')-5.1,5],
  [cue('Study · wagtail')+4.65,5],
  [cue('Three species recorded')+.65,4],
  [cue('Sunrise over the channel')+3.15,5],
  [info.videoSeconds-3.04,3]
]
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
execFileSync(ffmpeg.path,['-hide_banner','-loglevel','error','-y','-i','evidence/first-light.mp4',
  '-filter_complex',parts.join(';'),'-map','[screen]','-map','[audio]',
  '-c:v','libx264','-preset','fast','-threads','6','-crf','20','-pix_fmt','yuv420p','-colorspace','bt709',
  '-r','30','-c:a','aac','-b:a','160k','-movflags','+faststart','evidence/highlights.mp4'],{stdio:'inherit'})
console.log('Saved one minute from the recorded walk.')
