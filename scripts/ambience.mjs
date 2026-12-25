// Licensed recordings only. The manifest binds each edit to reviewed source
// bytes. Never infer the sound licence from a text or observation licence.
import {createHash} from 'node:crypto'
import {execFileSync,spawnSync} from 'node:child_process'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import tracks from './field-sources.json' with { type:'json' }

const path='public/assets/sound/'
const hash=f=>createHash('sha256').update(readFileSync(f)).digest('hex')
mkdirSync(path,{recursive:true})
const catalog={}
for(const [id,rec] of Object.entries(tracks)){
  const file='.work/recordings/'+rec.input
  if(hash(file)!==rec.sha256)throw Error('Unreviewed source for '+id)
  const graph=[]
  const clips=rec.windows
  if(clips.length>1)graph.push('[0:a]asplit='+clips.length+clips.map((_,i)=>'[src'+i+']').join(''))
  for(const [i,[a,b]] of clips.entries()){
    const src=clips.length===1?'[0:a]':'[src'+i+']'
    graph.push(src+'atrim='+a+':'+b+',asetpts=PTS-STARTPTS[clip'+i+']')
  }
  const fade=rec.join
  let last='[clip0]'
  const join='acrossfade=d='+fade+':c1=qsin:c2=qsin'
  for(let i=1;i<clips.length;i++){
    const name='[join'+i+']'
    graph.push(last+'[clip'+i+']'+join+name)
    last=name
  }
  if(fade){
    // Start after the intro and finish with an equal-power overlap into it.
    graph.push(last+'asplit=2[a][b]','[a]atrim=0:'+fade+',asetpts=PTS-STARTPTS[intro]',
      '[b]atrim=start='+fade+',asetpts=PTS-STARTPTS[rest]','[rest][intro]'+join+'[loop]')
    last='[loop]'
  }else{
    const end=(clips[0][1]-clips[0][0]-.13).toFixed(4)
    graph.push(last+'afade=t=in:d=0.09,afade=t=out:st='+end+':d=0.13[tail]')
    last='[tail]'
  }
  const filters='aformat=sample_fmts=fltp:channel_layouts=mono,highpass=f='+rec.highpass+',lowpass=f=13800,aresample=32000'
  const base=['-hide_banner','-nostdin','-i',file,'-filter_complex']
  const chain=[...graph,last+filters].join(';')
  const measured=spawnSync(ffmpeg.path,[...base,chain+',volumedetect','-f','null','-'],{encoding:'utf8'})
  if(measured.status!==0)throw Error(measured.stderr)
  const value=name=>Number(measured.stderr.match(new RegExp(name+'_volume: ([-0-9.]+) dB'))[1])
  const peak=value('max'),mean=value('mean')
  const db=Math.round(Math.min(-4.5-peak,(fade?-24:-18)-mean)*10)/10
  const output=path+id+'.mp3'
  execFileSync(ffmpeg.path,[...base,chain+',volume='+db+'dB','-loglevel','error','-y','-map_metadata','-1',
    '-metadata','artist='+rec.author,'-metadata','copyright='+rec.license,'-metadata','comment=Excerpt of '+rec.page,
    '-c:a','libmp3lame','-b:a','96k',output])
  console.log(id,peak,mean,'gain',db,'dB')
  catalog[id]={...rec,gainDB:db,outputHash:hash(output)}
}
writeFileSync(path+'recordings.json',JSON.stringify(catalog,null,2)+'\n')
