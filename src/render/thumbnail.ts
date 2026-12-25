// A cover image anchored at (u, v) crops equal *fractions* from each
// side of that anchor. Find the range of card ratios that keeps the
// entire visible subject, with a little space around the silhouette.
export function thumbnailLimits(mask:Uint8Array,width:number,height:number,token:number,
  {u,v}:{u:number,v:number},aspect:number):[number,number]|undefined {
  let left=width,right=-1,top=height,bottom=-1
  for(let i=0;i<mask.length;i+=4){
    if(mask[i]!==token||mask[i+2]!==0)continue
    const pixel=i>>2,x=pixel%width
    // WebGL reads rows upwards. A photograph starts at the top.
    const y=height-1-Math.floor(pixel/width)
    left=Math.min(left,x);right=Math.max(right,x)
    top=Math.min(top,y);bottom=Math.max(bottom,y)
  }
  if(right<0)return
  function keep(start:number,end:number,size:number,anchor:number){
    const gap=(end-start+1)*.06+1
    return Math.min(1,Math.max(
      (anchor-(start-gap)/size)/anchor,
      ((end+1+gap)/size-anchor)/(1-anchor),
    ))
  }
  return [aspect*keep(left,right,width,u),aspect/keep(top,bottom,height,v)]
}
