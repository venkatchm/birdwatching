import { fauna, type Additional, type Fit } from './fauna'
import type { Species } from './optics'

// Sex-filtered AVONET raw means. See docs/research/winter-plumages.md.
// Keep the anatomy, model identity and photographed plumage together.
// Plumage never changes a species or creates another guide unlock.
export const females={
  stilt:{...fauna.stilt,bill:65.3,bw:4.31,bd:4.64,leg:108.01,chord:221.25,tail:73.12,span:711},
  pintail:{...fauna.pintail,bill:42.33,bw:14.07,bd:13.97,leg:35.2,chord:244.6,tail:86.67,span:834,
    axis:149,crown:296,reach:144,head:30,throat:22.4,depth:66,width:56},
  shoveler:{...fauna.shoveler,bill:68.05,bw:19.07,bd:19,leg:32.98,chord:219.75,tail:71,span:763,
    axis:132,crown:235,reach:135,depth:65,width:55,head:29},
  garganey:{...fauna.garganey,bill:38.8,bw:13.13,bd:11.8,leg:25.93,chord:181.33,tail:66.33,span:629,
    axis:109,crown:197,reach:103,depth:49,width:45,head:23.1}
} satisfies Partial<Record<Additional,Fit>>
export type Dimorphic=keyof typeof females
export type StudyID=Species|`${Dimorphic}-female`
export const pairs=Object.keys(females) as Dimorphic[]
export function paired(s:Species):s is Dimorphic{return Object.hasOwn(females,s)}
export function study(s:Species,female=false):StudyID{return female&&paired(s)?`${s}-female`:s}
export function form(s:Additional,female=false):Fit{return female&&paired(s)?females[s]:fauna[s]}
