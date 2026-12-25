/** Read the CC BY 4.0 WorldCover COG locally. See docs/GEOGRAPHY.md. */
import {fromFile} from 'geotiff'
import {writeFileSync} from 'node:fs'

const t=await fromFile('.work/worldcover.tif')
try {
  const image=await t.getImage()
  if(image.getWidth()!==36000 || image.getBoundingBox().join()!=='78,12,81,15') throw Error('Expected the N12E078 v200 map')
  const crop=[26648,24626,26670,24659]
  const data=await image.readRasters({window:crop,interleave:true})
  const rows=Array.from({length:33},(_,row)=> Array.from(data.slice(row*22,row*22+22)))
  const out={
    source:'© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium',
    license:'CC BY 4.0', doi:'https://doi.org/10.5281/zenodo.7254221', tile:'N12E078', crop,
    bounds:[78+crop[0]/12000,15-crop[3]/12000,78+crop[2]/12000,15-crop[1]/12000],
    rows
  }
  writeFileSync('src/sim/cover.json',JSON.stringify(out,null,2).replace(/\[\s+([\d,\s]+)\s+\]/g,(_,s)=>'['+s.replace(/\s/g,'')+']')+'\n')
  console.log(out.bounds,Array.from(new Set(data)).map(code=>[code,data.filter(v=>v===code).length]))
} finally { await t.close() }
