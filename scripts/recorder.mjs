import { spawn,execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { mkdirSync,writeFileSync } from 'node:fs'
import ffmpeg from '@ffmpeg-installer/ffmpeg'

// CDP captures Chrome's real composited frames. Resample to a conventional
// presentation rate by timestamp, including the still parts of the journal.
// Only the game audio mix goes to the recorder. No microphone, desktop
// capture, other tabs, synthetic audio or replacement soundtrack.
function recordGameMix(){
  const connect=AudioNode.prototype.connect
  AudioNode.prototype.connect=function(...args){
    const result=connect.apply(this,args)
    if(args[0]!==this.context.destination || window.endAudioCapture)return result
    const bus=this.context.createMediaStreamDestination()
    connect.call(this,bus)
    const chunks=[]
    const rec=new MediaRecorder(bus.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:128000})
    rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
    const start=Date.now()/1000
    rec.start(1000)
    window.endAudioCapture=()=>new Promise((resolve,reject)=>{
      rec.onstop=()=>{
        const file=new FileReader()
        file.onload=()=>resolve({start,data:file.result.split(',')[1]})
        file.onerror=reject
        file.readAsDataURL(new Blob(chunks,{type:rec.mimeType}))
      }
      rec.stop()
    })
    return result
  }
}
export async function recorder(page,folder){
  mkdirSync(folder,{recursive:true})
  await page.addInitScript(recordGameMix)
  const session=await page.context().newCDPSession(page)
  const fps=30
  const {width,height}=page.viewportSize()
  // Chrome's outer window can be smaller than Playwright's emulated
  // content area. Fit the actual compositor surface, including the HUD.
  const {windowId}=await session.send('Browser.getWindowForTarget')
  await session.send('Browser.setContentsSize',{windowId,width,height})
  const raw=folder+'/view.mp4',sound=folder+'/mix.webm'
  let start=0,count=0,received=0,last,running=false,encoder,exit,error
  function extend(until){
    const max=Math.round((until-start)*fps)
    if(max-count>fps*36){error=Error('Capture interrupted by host sleep');running=false;return}
    while(count<max){
      encoder.stdin.write(last)
      count++
    }
  }
  session.on('Page.screencastFrame',({data,metadata,sessionId})=>{
    void session.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
    if(!running)return
    const clock=metadata.timestamp
    if(!start)start=clock
    if(last)extend(clock)
    last=Buffer.from(data,'base64')
    if(!received){
      writeFileSync(folder+'/opening.jpg',last)
      console.log('Compositor',metadata.deviceWidth,metadata.deviceHeight)
    }
    received++
  })
  return {
    elapsed:()=>start?Date.now()/1000-start:0,
    async start(){
      encoder=spawn(ffmpeg.path,['-loglevel','error','-y','-f','mjpeg','-framerate',String(fps),'-i','pipe:0',
        '-c:v','libx264','-preset','fast','-pix_fmt','yuv420p','-threads','6',
        '-colorspace','bt709','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709',
        '-crf','21','-maxrate','7200k','-bufsize','12000k','-movflags','+faststart',raw],{stdio:['pipe','ignore','inherit']})
      encoder.stdin.on('error',e=>error=e)
      exit=once(encoder,'exit')
      running=true
      await session.send('Page.startScreencast',{format:'jpeg',quality:92,maxWidth:width,maxHeight:height,everyNthFrame:1})
    },
    async finish(file){
      const end=Date.now()/1000
      running=false
      const audio=page.evaluate(()=>window.endAudioCapture?.())
      await session.send('Page.stopScreencast')
      if(last&&!error)extend(end)
      encoder.stdin.end()
      const [mix,[exitCode]]=await Promise.all([audio,exit])
      if(error)throw error
      if(!start || exitCode!==0)throw Error('Capture failed')
      if(!mix?.data)throw Error('No game sound captured')
      writeFileSync(sound,Buffer.from(mix.data,'base64'))
      const length=(count/fps).toFixed(3)
      const offset=(mix.start-start).toFixed(3)
      // Start the ambience at the instant the first gesture opened Web Audio.
      execFileSync(ffmpeg.path,['-loglevel','error','-y','-i',raw,'-itsoffset',offset,'-i',sound,
        '-map','0:v:0','-map','1:a:0','-c:v','copy','-af','volume=6dB','-c:a','aac','-b:a','160k','-t',length,
        '-movflags','+faststart',file],{stdio:'inherit'})
      const out={width,height,fps,frames:count,sourceFrames:received,videoSeconds:Number(length),audioOffset:Number(offset)}
      console.log('Recorded',file,out)
      return out
    }
  }
}
