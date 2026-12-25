// Finalise the independent uncut camera walk, keeping the source credits
// in the MP4 metadata and preserving both H.264 and AAC streams verbatim.
import {readFileSync,copyFileSync,renameSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import ffmpeg from '@ffmpeg-installer/ffmpeg'

const dir='.work/reed-'+(process.argv[2]??'print')+'/'
const take=JSON.parse(readFileSync(dir+'timeline.json','utf8'))
assert.ok(take.success&&take.videoSeconds>56&&take.videoSeconds<68)
const credits=JSON.parse(readFileSync('public/assets/sound/recordings.json','utf8'))
const text=['First Light / The Rising. Reed walk. Real-time browser gameplay.',
  'Sources in the sound library. Excerpted, filtered, levelled and placed in stereo. Ambience loops.',
  ...Object.values(credits).map(s=>'© '+s.author+' · '+s.where+' · '+s.page+' · '+s.license)].join('\n')
execFileSync(ffmpeg.path,['-hide_banner','-loglevel','error','-y','-i',dir+'reed-watch.mp4',
  '-map','0','-c','copy','-metadata','title=Reed Walk · Pallikaranai Marsh','-metadata','comment='+text,
  '-movflags','+faststart',dir+'credit.mp4'],{stdio:'inherit'})
renameSync(dir+'credit.mp4','evidence/rising-reeds.mp4')
for(const [name,save] of [['bird','bittern'],['first','gap'],['study','bittern-study']]){
  copyFileSync(dir+name+'.png','evidence/rising-'+save+'.png')
}
writeFileSync('evidence/rising-reeds-timeline.json',JSON.stringify(take,null,2)+'\n')
console.log('Saved '+take.videoSeconds+' seconds of continuous gameplay.')
