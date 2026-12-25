import { fieldNotes } from './fieldNotes'
import type { Species } from './sim/optics'

export const guide={
  ...fieldNotes,
  egret:{
    name:'Little Egret',tamil:'சின்னக்கொக்கு',latin:'Egretta garzetta',number:'01',
    season:'Breeding resident',size:'55–65 cm',
    cue:'White plumage, black bill, yellow feet',
    hint:'Look at the bend in the long neck and the colour of the bill.',
    marks:'A slim white heron with a black, dagger-like bill. Look for a yellow iris, grey-blue skin in front of the eye and bright yellow toes at the end of black legs.',
    habitat:'Shallow pools, tidal creeks and the margins of flooded grass.',
    diet:'Small fish, prawns, aquatic insects and tadpoles.',
    watch:'Watch a foot stirring the silt. The bird pauses, then uncoils its neck to strike. In flight the neck folds back and the legs trail behind.',
    conservation:'A shallow margin may look empty. Its small pools give a hunting egret room to wade.'
  },
  cormorant:{
    name:'Little Cormorant',tamil:'சின்ன நீர்க்காகம்',latin:'Microcarbo niger',number:'02',
    season:'Breeding resident',size:'About 51 cm',
    cue:'Dark plumage, short hooked bill',
    hint:'Study the tip of the short bill. Does it curve down over the lower mandible?',
    marks:'Compact and dark with a steep forehead and a short bill that hooks at the tip. Light picks out the edges of the wing feathers. Some birds have a pale chin outside breeding plumage.',
    habitat:'Open pools and sheltered channels, near trees or posts used as resting places.',
    diet:'Mostly small fish, pursued underwater using webbed feet.',
    watch:'It rides low in the water and vanishes for seconds at a time. After fishing it may hold its wings open on a bare branch.',
    conservation:'Dead wood above the water is a resting place. Give birds room to climb out, dry and preen.'
  },
  wagtail:{
    name:'White Wagtail',tamil:'வெள்ளை வாலாட்டி',latin:'Motacilla alba',number:'03',
    season:'Scarce winter visitor',size:'About 18 cm',
    cue:'White cheeks, grey back, long tail',
    hint:'Compare the length of the tail with the body and look for pale wing bars.',
    marks:'This winter visitor has a grey mantle, white face and dark crown. A narrow black bib sits below the pale throat. Two pale bars cross the wings and white edges frame the long tail.',
    habitat:'Bare, damp ground at the waterline and exposed banks with short vegetation.',
    diet:'Flies, insect larvae, small spiders and other invertebrates.',
    watch:'Look for a short run, a stop and a quick peck. The slender tail pumps up and down, especially after a dash.',
    conservation:'A narrow strip of wet mud feeds a small migrant. Staying on the path keeps that feeding space open.'
  }
} satisfies Record<Species,Record<string,string>>

export function clockText(seconds:number){
  const h=Math.floor(seconds/3600)%24
  return String(h%12||12).padStart(2,'0')+':'+String(Math.floor(seconds/60)%60).padStart(2,'0')+(h<12?' AM':' PM')
}
