import type { Ambience } from '../ambience'
import { clockText } from '../fieldGuide'
import { viewName } from '../sim/route'
import { trailNotes } from './route'
import { type Marsh } from '../sim/marsh'
import type { World } from '../render/world'
import type { Quality } from '../render/resolution'
import { preference } from '../store'
import { type Paper, el, close } from './paper'
import { icon } from './icons'

export function settings(paper:Paper,world:World,sound:Ambience,quality:Quality,change:(q:Quality)=>void){
  const mobile=matchMedia('(pointer:coarse)').matches
  const help=mobile?[
    ['Walk','Move the stick with your left thumb. Drag anywhere else to look.'],
    ['Aim','Tap to centre a direction. Double tap for binoculars.'],
    ['Optics','Pinch to zoom. Tap AF to adjust the focus distance.'],
    ['Photograph','Tap the shutter. You can identify your photograph later.']
  ]:[
    ['Walk','W A S D to move. Hold Shift to approach slowly.'],
    ['Look','Drag to pan, click to centre, or use the arrow keys.'],
    ['Binoculars','B or right click. Wheel or + / − to zoom.'],
    ['Focus','Shift + wheel or [ ] for manual focus. F restores autofocus.'],
    ['Photograph','Space or P to capture. J opens your journal.'],
    ['Trail notes','M for the map. Esc closes a view.']
  ]
  paper.show('settings',`${close}
    <section class="sheet"><div class="overline">${icon('sliders',18)} First Light</div>
      <h2 id="dialog-title" tabindex="-1">Settings & controls</h2>
      <div class="quality"><strong>Rendering quality</strong>
        <select aria-label="Rendering quality" id="quality">
          ${world.phone?`<option value="auto" ${quality==='auto'?'selected':''}>Automatic</option>`:''}
          ${(['light','balanced','high'] as const).map(q=>`<option value="${q}" ${quality===q?'selected':''}>${q==='light'?'Light':q==='balanced'?'Balanced':'High'}</option>`).join('')}
        </select>
      </div>
      ${world.phone?`<p class="fine"><strong id="last-frame">Last view · ${world.resolution.join(' × ')}${world.recentFPS?' · '+world.recentFPS.toFixed(1)+' fps':''}</strong><br>
        Automatic adjusts detail as you play. Choose High for fine detail or Light to save power.</p>`:''}
      <div class="quality ambience">
        <label for="volume">Marsh sounds</label>
        ${sound.unavailable?'<small>Unavailable on this device</small>':`<input id="volume" type="range" min="0" max="100" value="${Math.round(sound.volume*100)}">
          <output id="level" for="volume">${sound.volume?Math.round(sound.volume*100)+'%':'Off'}</output>`}
      </div>
      <div class="quality">
        <label for="stride">Walking camera</label>
        <select id="stride">
          <option value="on" ${world.sim.strideEnabled?'selected':''}>Natural</option>
          <option value="off" ${world.sim.strideEnabled?'':'selected'}>Steady</option>
        </select>
      </div>
      <dl class="shortcuts">${help.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
      <button class="menu-link" data-act="notes">${icon('map',20)} Trail notes ${icon('right',18)}</button>
      <button class="menu-link" data-act="credits">${icon('leaf',20)} About the marsh & sources ${icon('right',18)}</button>
      <button class="menu-link" data-act="visit">${icon('sun',20)} Start a new morning ${icon('right',18)}</button>
      <p class="fine">A new morning changes encounters. Your journal stays on this device.</p>
    </section>`,id=>{
      if(id==='notes')trailNotes(paper,world.sim)
      if(id==='credits')about(paper,()=>settings(paper,world,sound,quality,change))
      if(id==='visit'){
        preference('visit',String(crypto.getRandomValues(new Uint32Array(1))[0]))
        location.reload()
      }
    })
  const slider=el<HTMLInputElement>('volume')
  el<HTMLSelectElement>('stride').onchange=e=>{
    const value=(e.currentTarget as HTMLSelectElement).value
    preference('stride',value)
    world.sim.act({type:'stride',enabled:value==='on'})
  }
  if(slider)slider.oninput=()=>{
    sound.setVolume(Number(slider.value)/100)
    el('level').textContent=sound.volume?slider.value+'%':'Off'
  }
  el<HTMLSelectElement>('quality').onchange=e=>{
    quality=(e.currentTarget as HTMLSelectElement).value as Quality
    change(quality)
  }
}
function about(paper:Paper,back:()=>void){
  paper.show('about',`${close}<section class="sheet">
    <button class="text-button" data-act="settings">${icon('back',17)} Settings</button>
    <h2 id="dialog-title" tabindex="-1">About the marsh</h2>
    <p>Pallikaranai is a low-lying wetland in south Chennai. It stores floodwater and provides feeding and resting places for residents and winter visitors. Keep a respectful distance from wildlife and avoid playing bird calls.</p>
    <h3>Landscape</h3>
    <p>This walk interprets a 200 × 300 m patch of water and wetland. The path, depth, perches, weather and buildings are artistic reconstructions. The trail sketch is for this game only.</p>
    <p class="fine">© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. <a target="_blank" rel="noreferrer" href="https://doi.org/10.5281/zenodo.7254221">WorldCover v200</a>, cut out and smoothed under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>.</p>
    <h3>Bird studies</h3>
    <p>Original 3D studies based on published field references and measurements. The models, behaviour and Tamil names await local expert review.</p>
    <p class="fine">Proportions informed by Tobias et al., <a href="https://doi.org/10.1111/ele.13898" target="_blank" rel="noreferrer">AVONET</a> (2022), CC BY 4.0. Sky and surface maps from Poly Haven, CC0.</p>
    <h3>Field recordings</h3>
    <p>Ashwin recorded Black-winged Stilts here at Pallikaranai in May 2024. The forest chorus comes from Perungalathur, and the water from Singanallur Lake. Other voices were recorded in Karnataka and Kerala. Listen to the credited excerpts in five unlocked studies.</p>
    <p class="fine">Each bird recording has a community identification on iNaturalist. Background birds and distant city sounds can also be heard. The mix and timing are artistic. Please use headphones and avoid playing calls near wildlife.</p>
    <a class="menu-link" href="./credits.html" target="_blank" rel="noreferrer">Sources and licences ${icon('arrow',18)}</a>
    <p class="fine">Photos and notes are kept in this browser. Download favourites before clearing site data.</p>
  </section>`,back)
}

export function status(m:Marsh){
  return clockText(m.seconds)+' · '+viewName(m.player)
}
