import {test} from 'node:test'
import assert from 'node:assert/strict'
import {stories} from '../src/sim/story'
import type {RecordEntry} from '../src/sim/journal'

function photo(key:string,subject:RecordEntry['subject'],taken=1,identified=true):RecordEntry {
  return {key,subject,taken,identified,seconds:24120,at:'Long pool',power:6,range:17.3,behavior:'rest',image:'data:image/jpeg;base64,'+key}
}

test('the story keeps separate mornings, ignores staged and pending photos and fills only the three story roles',()=>{
  const records=[
    photo('3/watcher','harrier'),photo('2/watcher','harrier'),photo('2/stilt-8','stilt'),
    photo('3/marshSand-2','marshSand'),photo('3/stilt-1','stilt',8,false),photo('2/study-woodSand','woodSand'),
    photo('2/commonSand-0','commonSand'),photo('2/marshSand-1','woodSand'),photo('3/study-stilt','stilt')
  ]
  const before=structuredClone(records)
  const days=stories(records,5)
  assert.deepEqual(days.map(d=>d.count),[0,2,2])
  assert.deepEqual(days.find(d=>d.seed===2)!.frames,[records[1],records[2],undefined])
  assert.deepEqual(days.find(d=>d.seed===3)!.frames,[records[0],undefined,records[3]])
  assert.deepEqual(records,before)
  records[4].identified=true
  const selected=stories(records,3)[0]
  assert.equal(selected.count,3)
  assert.deepEqual(selected.frames,[records[0],records[4],records[3]])
})

test('a later stilt or either flock sandpiper can replace its panel without duplicating a role',()=>{
  const shots=[photo('0/watcher','harrier'),photo('0/stilt-4','stilt',4),photo('0/stilt-1','stilt',3),
    photo('0/woodSand-7','woodSand',5),photo('0/marshSand-5','marshSand',9)]
  const result=stories(shots,0)
  assert.equal(result.length,1)
  assert.equal(result[0].count,3)
  assert.deepEqual(result[0].frames,[shots[0],shots[1],shots[4]])
  assert.equal(stories(shots.slice().reverse(),0)[0].frames[1]?.key,'0/stilt-4')
})
