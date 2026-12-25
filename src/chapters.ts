import { firstLight, type Species } from './sim/optics'

// Order is editorial, independent of the recording IDs and build order.
// A locked row gives an observation tip without identifying the bird.
type Chapter={title:string,entries:Partial<Record<Species,string>>}
export const chapters:Chapter[]=[
  {title:'First light',entries:{
    egret:'Scan the shallows for a sudden strike.',
    cormorant:'Watch the fork in the standing timber.',
    wagtail:'Study the exposed mud at the first bend.'
  }},
  {title:'The rising',entries:{
    stilt:'Follow a line of pink legs through Long Pool.',
    woodSand:'Scan the dark wet edge in front of the flock.',
    marshSand:'Search the far side of the group for a finer bill.',
    commonSand:'Pause at a lone patch of mud near the bend.',
    harrier:'Check the bare limb to the left of the flock.'
  }},
  {title:'Among the leaves',entries:{
    waterhen:'Wait by the first clump of rushes past Long Pool.',
    swamphen:'Look for a flash of red in the flooded grove.',
    moorhen:'Study the dark birds at the north end of the lily bed.',
    coot:'Watch the dives just beyond the lily pads.',
    bronzeWing:'Search the floating leaves for a pale eyebrow.',
    pheasant:'Scan the edge of the lily raft for a yellow nape.'
  }},
  {title:'Patient fishers',entries:{
    greyHeron:'Look for a tall outline on the north bank.',
    purpleHeron:'A long, striped neck disappears among dry stems.',
    pondHeron:'Check the mud below the reeds for a small brown shape.',
    littleHeron:'Look under the stems just south of the first duck pool.',
    nightHeron:'Watch the shadows near the far end of the trail.'
  }},
  {title:'Among the egrets',entries:{
    reef:'Look for the one dark wader beyond the southern ibises.',
    greatEgret:'Study the tallest white birds beyond the timber.',
    intermediate:'Compare the yellow bills along the feeding line.',
    cattle:'Search the southern shallows for short necks.'
  }},
  {title:'Between stems',entries:{
    watercock:'Wait in silence at the rushes just past the flooded grove.',
    yellowBittern:'A pale throat catches light in the first tall reed bed.',
    blackBittern:'Wait for dark feathers in the middle of the reed walk.',
    cinnamon:'Look carefully where the reeds turn rusty brown.'
  }},
  {title:'Bills in the water',entries:{
    stork:'Search the far feeding line for a wash of pink.',
    ibis:'Look for curved bills between the tall waders.',
    glossy:'Watch dark feathers catch the sun at the south end.',
    pelican:'Look for a heavy bill on the open pool past the grove.'
  }},
  {title:'Winter rafts',entries:{
    pintail:'A long white streak rises above the southern pool.',
    shoveler:'Watch for a wide bill sweeping from side to side.',
    garganey:'Find a white arc on a small duck in the southern arm.',
    spotDuck:'Search for a yellow bill tip near the big swimmers.',
    whistling:'Follow the path to its north end. Look for warm chestnut.'
  }},
  {title:'Along the branches',entries:{
    roller:'Follow the path left from the first rail. Look for a blue crown above the bend.',
    myna:'Scan the low forks and the leaf litter on the inland side of the trail.',
    kingfisher:'Look for a heavy red bill on a twig just left of the first pool.',
    beeEater:'Watch the slender outer twigs above the western water for a quick return.'
  }}
]
export const members=(chapter:Chapter)=>Object.keys(chapter.entries) as Species[]
export const sectionOf=(s:Species)=>chapters.findIndex(c=>Object.hasOwn(c.entries,s))

// Photographic comparisons show whole sets in a consistent order. The
// position of the photographed bird is never used to sort the choices.
const groups:Species[][]=[
  [...firstLight],
  ['marshSand','stilt','woodSand','commonSand'],
  ['coot','waterhen','swamphen','moorhen'],
  ['waterhen','watercock','cinnamon'],
  ['pheasant','bronzeWing','waterhen'],
  ['purpleHeron','greyHeron','nightHeron','pondHeron'],
  ['pondHeron','littleHeron','nightHeron'],
  ['greyHeron','egret','reef','purpleHeron'],
  ['cattle','egret','intermediate','greatEgret'],
  ['blackBittern','yellowBittern','cinnamon','pondHeron'],
  ['ibis','stork','glossy'],
  ['spotDuck','pintail','shoveler'],
  ['whistling','spotDuck','garganey'],
  ['cormorant','pelican','stork'],
  ['glossy','harrier','cormorant']
]
export function comparisons(id:Species){
  return groups.find(group=>group.includes(id))??members(chapters[sectionOf(id)])
}
