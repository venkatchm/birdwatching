// Produce a small, portable record of the last full Playwright run. Keep
// the original reference walk separate. Do not store absolute paths.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { platform, release, arch } from 'node:os'

const raw=JSON.parse(readFileSync('.work/playwright.json','utf8'))
const report={
  command:'node scripts/qa.mjs release test',
  browser:'Google Chrome, headless',
  baseURL:raw.config.metadata.baseURL,
  playwright:raw.config.version,
  platform:[platform(),release(),arch()].join(' '),
  workers:raw.config.workers,
  stats:raw.stats,tests:[]
}
let trace
function suite(data,prefix=[]){
  const group=data.title?[...prefix,data.title]:prefix
  for(const spec of data.specs||[]){
    for(const test of spec.tests){
      const run=test.results.at(-1)
      report.tests.push({
        group:group.join(' / '),name:spec.title,status:run.status,
        durationMs:run.duration,attempts:test.results.length
      })
      const file=run.attachments.find(a=>a.name==='walk.json')
      if(file)trace=JSON.parse(file.body?Buffer.from(file.body,'base64').toString():readFileSync(file.path,'utf8'))
    }
  }
  for(const sub of data.suites||[])suite(sub,group)
}
suite(raw)
assert.equal(raw.config.webServer,null,'Use the production preview for this report')
assert.equal(report.baseURL,'http://127.0.0.1:4173/')
assert.equal(raw.stats.skipped+raw.stats.unexpected+raw.stats.flaky+raw.errors.length,0)
assert.ok(report.tests.length>=52 && report.tests.every(t=>t.status==='passed'&&t.attempts===1))
assert.equal(report.tests.length,raw.stats.expected)
assert.ok(trace,'Missing Playwright field walk')
assert.deepEqual(trace.events.filter(e=>e.type==='photo').map(e=>e.detail),['shallows','timber','mudflat'])
mkdirSync('evidence',{recursive:true})
for(const [file,content] of [['browser-tests',report],['production-trace',trace]]){
  writeFileSync('evidence/rising-'+file+'.json',JSON.stringify(content,null,2)+'\n')
}
console.log('Preserved '+report.tests.length+' browser tests and the live '+trace.ticks+' tick walk.')
