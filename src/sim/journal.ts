import type { Species } from './optics'
import type { Food } from './feeding'

export type Photograph = {
  key:string, subject:Species, taken:number, seconds:number, at:string, image:string,
  power:number, range:number, behavior:string, female?:boolean, food?:Food,
  framing?:{u:number,v:number,group?:number,thumbnail?:[number,number]}
}
export type RecordEntry = Photograph & { identified:boolean, note?:string }
export type Decision = {kind:'mismatch'} | {kind:'duplicate'} | {kind:'saved',record:RecordEntry}

export function decide(shot:Photograph,guess:Species|null,previous?:RecordEntry):Decision {
  if(guess && guess!==shot.subject)return {kind:'mismatch'}
  if(previous && (previous.identified || !guess))return {kind:'duplicate'}
  return {kind:'saved',record:{...shot,identified:!!guess,note:previous?.note}}
}
