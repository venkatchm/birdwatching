import type { Bird } from './birds'
import type { Marsh } from './marsh'
import type { Species } from './optics'
import { distance } from './math'

// The five research-grade observations whose CC BY sound files are in
// scripts/field-sources.json. Other species have no individual voice.
export const voices={
  stilt:'Pallikaranai, Chennai',
  waterhen:'Udupi, Karnataka',
  commonSand:'Choolissery, Kerala',
  nightHeron:'Thrissur, Kerala',
  whistling:'Kerala'
}
export type Voice=keyof typeof voices
export const hasVoice=(s:Species):s is Voice=>Object.hasOwn(voices,s)
const ids=Object.keys(voices) as Voice[]

// Directing the sound of a group is a creative choice. Neither the
// recordist nor the observation claims the stilt is giving an alarm call.
export class FieldVoices{
  private last=new Map<Voice,number>()
  private near=new Map<Voice,number>()
  private next=0
  private visit?:Marsh['rising']
  private circuit=-1
  constructor(private m:Marsh){}
  sample():{id:Voice,bird:Bird}|undefined{
    const {birds,player,rising,tick}=this.m
    if(this.visit!==rising){
      this.visit=rising
      this.circuit=-1
      this.next=0
      this.near.clear()
      this.last.clear()
    }
    const t=tick/30
    const closest=new Map<Voice,Bird>()
    for(const bird of birds){
      const s=bird.species
      if(!hasVoice(s)||bird.submerged||bird.staged||bird.state==='fly')continue
      const range=distance(player,bird)
      if(range>(s==='stilt'?23:16))continue
      const other=closest.get(s)
      if(!other||range<distance(player,other))closest.set(s,bird)
    }
    for(const id of ids){
      const bird=closest.get(id)
      if(!bird){this.near.delete(id);continue}
      if(!this.near.has(id))this.near.set(id,t)
    }
    if(t<this.next)return
    for(const id of ids){
      const bird=closest.get(id)
      if(!bird)continue
      if(id==='stilt'){
        if(rising.age<3.2||rising.age>12.8||this.circuit===rising.circuits)continue
        this.circuit=rising.circuits
      }else{
        const here=t-this.near.get(id)!
        const since=t-(this.last.get(id)??-Infinity)
        if(here<1.6||since<(id==='waterhen'?45:31))continue
      }
      this.last.set(id,t)
      this.next=t+(id==='waterhen'?9:id==='stilt'?8:3)
      return {id,bird}
    }
  }
}
