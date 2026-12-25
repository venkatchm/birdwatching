import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Marsh} from '../src/sim/marsh'
import {trailX} from '../src/sim/land'
import {distance,type Point} from '../src/sim/math'
import {Batch} from '../src/render/geometry'
import {canopy} from '../src/render/canopy'
import {grove} from '../src/render/grove'
import type {Palette} from '../src/render/materials'

// Collect actual batched tree vertices before upload, including wind-blown
// crown cards. This samples clearance independently of the flight planner.
// It is a regression guard, not a full wing/triangle collision simulation.
test('western birds have open take-off runs, crossings and landing lanes',t=>{
  const grid=new Map<number,(Point & {name:string})[]>()
  function key(i:number,j:number,k:number){return (i*100+j)*400+k}
  t.mock.method(Batch.prototype,'mesh',function(this:Batch,_scene:unknown,name:string){
    if(!/^(?:Branches|Twig sprays|Arch |Park branches|Forked limbs|Fresh leaves|Raised islands)/.test(name))return
    for(let i=0;i<this.positions.length;i+=3){
      const x=this.positions[i],y=this.positions[i+1],z=this.positions[i+2]
      if(x< -104||x> -37||z< -106||z>43)continue
      const n=key(Math.floor(x),Math.floor(y),Math.floor(z))
      if(!grid.has(n))grid.set(n,[])
      grid.get(n)!.push({x,y,z,name})
    }
  })
  grove({} as Palette)
  canopy({} as Palette)
  assert.ok(grid.size>3000)
  const failures:string[]=[]
  for(const [z,species,count] of [[-48,'spotDuck',11],[21,'pintail',9],[-84,'garganey',8]] as const){
    const m=new Marsh()
    m.act({type:'view',x:trailX(z),z,yaw:-1.57,pitch:0})
    const flock=m.birds.filter(b=>b.habitat==='backwater'&&b.species===species)
    assert.equal(flock.length,count)
    let closest=Infinity,where='',between=Infinity,aloft=0
    for(let tick=0;tick<28*30;tick++){
      m.advance(1)
      aloft=Math.max(aloft,flock.filter(b=>b.y>3.6).length)
      for(const [index,b] of flock.entries()){
        const x=Math.floor(b.x),y=Math.floor(b.y+.16),z=Math.floor(b.z)
        for(let j=0;j<index;j++)if(b.y>.51)between=Math.min(between,distance(b,flock[j]))
        for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++)for(let k=z-1;k<=z+1;k++){
          const nearby=grid.get(key(i,j,k))
          if(!nearby)continue
          for(const p of nearby){
            const d=(b.x-p.x)**2+(b.y+.16-p.y)**2+(b.z-p.z)**2
            if(d<closest){
              closest=d
              where=b.id+' at tick '+m.tick+' by '+p.name+' near '+[p.x,p.y,p.z].map(n=>n.toFixed(1))
            }
          }
        }
      }
    }
    if(closest<.59**2)failures.push(where+' gap '+Math.sqrt(closest))
    assert.ok(between>1.03,'separation '+between+' for '+species)
    assert.equal(aloft,count)
    assert.ok(flock.every(b=>b.state==='swim'))
  }
  assert.deepEqual(failures,[])
})
