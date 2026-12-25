/**
 * All dimensions here are in mm. AVONET means (bill culmen, width, depth,
 * tarsus, wing chord, tail) from Tobias et al., 2022, CC BY 4.0. See
 * docs/research for regional subsets. Swamphen toe and tarsus follow
 * Legge’s Madras specimens. The seated body, head,
 * foot and opened wing dimensions are artistic fits. A chord measures
 * wrist to tip, NOT the distance from shoulder to tip.
 */
type Build='heron'|'bittern'|'rail'|'jacana'|'shore'|'stork'|'ibis'|'duck'|'pelican'|'raptor'|'perching'
function fit(build:Build,
  [bill,bw,bd,leg,chord,tail]:number[],
  [height,axis,width,depth,angle]:number[], // body centre, half length, transverse radii, inclination
  [crown,reach,head,throat]:number[],       // skull centre y,z, half depth, upper neck radius
  [span,toe,pace,hz]:number[],             // total wingspan, longest digit, half-step, wing beats/s
  waterline=0) {
  return {build,bill,bw,bd,leg,chord,tail,height,axis,width,depth,angle,crown,reach,head,throat,span,toe,pace,hz,waterline}
}

export const fauna={
  stilt:fit('shore',[65.72,4.62,4.77,112.88,224.58,75.33],[233,88,34,39,.092],[334,90,17.6,12.6],[724,32,62,4.55]),
  woodSand:fit('shore',[32.5,2.9,3.9,35.1,124,49.2],[86,56,23,27,.16],[134,50,14.8,11.7],[395,23,22,7.9]),
  commonSand:fit('shore',[30.1,3.1,4,22.4,109.9,57.4],[62,54,21,23,.083],[101,51,13.1,11.9],[347,20,17,8.2]),
  marshSand:fit('shore',[42.5,3,3.6,49.9,133.4,56.2],[114,63,24,28,.09],[173,65,14.2,10.6],[431,25,28,7.1]),
  waterhen:fit('rail',[37.1,4.4,8.8,50.8,147,57.6],[116,83,31,44,.044],[205,70,19.9,16.7],[498,56,31,6.4]),
  swamphen:fit('rail',[56.2,9.4,21.3,76,234.9,85.5],[186,132,56,70,.087],[327,102,31,26],[940,80,47,5.2]),
  coot:fit('rail',[37.7,5.6,10.5,57,198.2,53.9],[130,117,54,65,.07],[228,108,28,24],[745,77,33,5.9],116),
  bronzeWing:fit('jacana',[34.3,4.6,7.7,67.8,161.4,47],[129,74,30,37,.095],[223,60,17.8,13.6],[526,94,42,5.3]),
  pheasant:fit('jacana',[32.8,4.2,5.5,52.9,194.4,69.5],[116,77,32,39,.05],[220,70,16,12],[555,83,37,4.9]),
  greyHeron:fit('heron',[138.9,18.7,25.4,137.9,441,169.1],[379,198,81,97,.049],[717,161,36,32],[1800,99,97,2.52]),
  purpleHeron:fit('heron',[125.9,13.6,19.6,117.5,349.7,113.2],[322,171,67,78,.095],[655,131,29.1,23],[1390,105,82,2.76]),
  pondHeron:fit('heron',[72.4,9.3,12.1,57.3,207.4,74],[155,96,43.5,54,.175],[277,72,22.5,21],[805,55,34,3.7]),
  nightHeron:fit('heron',[80.5,12.1,18.6,69.2,285.7,95.8],[204,144,67,79,.154],[351,110,35,34],[1110,66,42,3.28]),
  greatEgret:fit('heron',[126.3,12,18.1,141.6,378.8,140.5],[379,171,71,81,.062],[744,140,27.4,22.7],[1480,91,99,2.55]),
  intermediate:fit('heron',[90.4,10.5,14.1,104.2,303.4,117.8],[276,133,57,66,.118],[511,109,24.4,20.8],[1130,74,72,3.09]),
  cattle:fit('heron',[74.9,8.4,11,81.7,243.8,84.8],[198,106,48,59,.178],[352,89,23.7,22.3],[921,53,46,3.57]),
  blackBittern:fit('bittern',[87.5,9.3,13.1,64.8,201.2,61.5],[181,110,42,51,.31],[390,83,21.7,22.4],[792,76,42,4.12]),
  cinnamon:fit('bittern',[58.7,6.6,10.6,46.9,144.3,40.4],[124,79,30,38,.34],[262,60,16.9,17],[530,55,27,4.6]),
  yellowBittern:fit('bittern',[62.4,6,8.2,42.4,129.4,40.8],[111,68,28,32,.39],[239,47,15.6,13.8],[498,51,24,4.96]),
  stork:fit('stork',[254.2,37.5,46,222.2,474.2,183.5],[519,235,102,127,.031],[805,203,46.2,41.2],[1580,113,127,2.23]),
  ibis:fit('ibis',[158.1,16.6,24.6,103.6,349.9,148.2],[278,164,71,85,.026],[492,166,31.5,25.4],[1280,81,71,3.46]),
  glossy:fit('ibis',[117.2,10.4,13.9,86.4,274.8,102.7],[222,129,55,67,.071],[404,135,25.3,19.5],[942,69,54,3.81]),
  pelican:fit('pelican',[334.2,51.9,45.1,86.9,562.8,173.5],[322,342,153,166,.105],[618,178,56,52],[2460,148,68,1.98],284),
  pintail:fit('duck',[53.87,14.87,15.57,38.53,268.8,162.67],[133,162,59,67,.04],[315,160,31,22.7],[882,59,32,5.4],115),
  shoveler:fit('duck',[69.65,18.18,18.38,34.55,233,79.25],[127,141,59,68,.028],[243,141,31.2,26.5],[796,51,29,5.82],117),
  garganey:fit('duck',[39.6,14.43,13.23,26.1,195,62],[103,116,47,54,.04],[203,108,23.8,20.4],[637,44,24,6.6],94),
  spotDuck:fit('duck',[61.9,21.1,15.6,43.5,272,99.6],[152,167,66,77,.04],[297,155,33,27],[908,64,36,5.55],136),
  whistling:fit('duck',[43.5,15.7,13.1,41.6,193.8,51.2],[128,127,53,63,.065],[286,128,24.4,20.3],[702,53,34,5.96],110),
  harrier:fit('raptor',[37.3,11.9,16.2,79.3,405.7,233.9],[183,145,58,73,.574],[330,119,35.1,31],[1240,60,47,3.69]),
  reef:fit('heron',[91.7,9.8,12.5,95.2,261,91],[245,121,53,64,.019],[432,147,22,19],[1020,71,66,3.27]),
  littleHeron:fit('heron',[72.5,8.5,10.5,44.6,173.8,60.2],[122,89,40.1,48,.082],[191,101,21.2,19.4],[654,48,31,4.37]),
  moorhen:fit('rail',[33.9,4.3,8.1,45.9,165.5,69],[125,94,42,50,.134],[211,87,21.1,17.9],[552,65,29,6.35]),
  watercock:fit('rail',[42.8,5.8,9.5,64.4,185.9,73.2],[147,97,40,54,.186],[278,75,22.5,19],[643,79,37,5.47]),
  roller:fit('perching',[40.59,9.77,14.03,24.43,184.67,124.44],[71,78,36,39,.625],[139,52,24.7,22.7],[610,22,17,5.88]),
  myna:fit('perching',[27.97,6.57,8.27,38.52,139.33,82.58],[77,70,29,31.7,.262],[122,63,20,17.5],[454,24,22,6.65]),
  kingfisher:fit('perching',[59.53,13.43,14.6,15.22,115.83,80.67],[61,64,32,36,.73],[121,49,26,22.9],[430,19,13,8.14]),
  beeEater:fit('perching',[29.8,5.47,4.83,11.3,90.67,69.67],[38,45,18.7,22,.621],[78,33,15.4,13.45],[304,12,11,9.73])
}
export type Additional=keyof typeof fauna
export const treeSpecies=['roller','myna','kingfisher','beeEater'] as const
export type TreeSpecies=typeof treeSpecies[number]
export const isTreeBird=(s:string):s is TreeSpecies=>isNewBird(s)&&fauna[s].build==='perching'
export type Fit=ReturnType<typeof fit>
export const additions=Object.keys(fauna) as Additional[]
export function isNewBird(name:string):name is Additional{return Object.hasOwn(fauna,name)}
export const isSwimmer=(name:string)=>isNewBird(name)&&fauna[name].waterline>0
export function pivot(f:Fit){
  return [f.crown,f.reach,f.height-f.axis*.71*Math.sin(f.angle),-f.axis*.71,
    f.height+f.depth*.38,f.axis*.49,f.pace].map(n=>n*.001)
}
export const extent=(f:Fit)=>Math.max(f.crown+f.head-f.waterline,(f.axis+f.reach+f.bill+f.tail*.78)*.89)*.001
