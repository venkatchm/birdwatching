import { emblem, icon } from './icons'

export const shell=`
<main id="field">
  <canvas id="scene" tabindex="0" aria-label="Pallikaranai Marsh. Drag to look. Use W A S D to walk, B for binoculars, Space to photograph and J to open the journal."></canvas>
  <div id="wash"></div>
  <section class="hud" aria-label="Field controls">
    <header id="top">
      <div class="place">${emblem}<div>
        <h1>Pallikaranai Marsh</h1>
        <div class="subplace">${icon('sun',17)}<time id="hour">06:42 AM</time><i></i>Chennai, India</div>
      </div></div>
      <div id="compass" aria-label="Compass"><div id="scale"></div><div class="pointer"></div></div>
      <div class="toolset">
        <button class="glass journal-button" id="open-journal" aria-label="Field journal" title="Field journal (J)">
          ${icon('book',22)}<span>Field journal</span><kbd>J</kbd>
        </button>
        <button class="glass round" id="settings" title="Settings & controls (H)" aria-label="Settings and controls">${icon('settings',22)}</button>
      </div>
    </header>
    <div id="vignette" hidden></div>
    <div class="lensMarks" hidden aria-hidden="true">
      <div class="reticle"><i></i><i></i><i></i><i></i></div>
      <div class="lens-top"><span id="mag">6.0×</span><span class="tick"></span><span id="vfov">8.9°</span></div>
    </div>
    <div class="controls-help"><div><span class="keyset"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span> Walk</div>
      <i></i><div>${icon('mouse',19)} Drag to look</div>
    </div>
    <div id="stick" role="group" aria-label="Drag to walk"><div></div></div>
    <div class="field-actions">
      <button class="glass action" id="optics" aria-label="Binoculars" aria-pressed="false" title="Binoculars (B)">${icon('binoculars',25)}<span>Binoculars</span><kbd>B</kbd></button>
      <button class="glass action" id="shoot" aria-label="Photograph" title="Photograph (Space)">${icon('camera',24)}<span>Photograph</span><kbd>Space</kbd></button>
    </div>
    <button id="trail" title="Trail notes (M)" aria-label="Trail notes"><span id="zone">The shallows</span><span class="glass round">${icon('map',22)}</span></button>
    <div id="optical-tools" hidden>
      <button aria-label="Zoom out" id="zoom-out">${icon('minus',19)}</button>
      <input aria-label="Zoom" type="range" id="zoom" min="3" max="12" step=".1" value="6">
      <button aria-label="Zoom in" id="zoom-in">${icon('plus',19)}</button>
      <i></i>
      <button id="autofocus" aria-label="Automatic focus" aria-pressed="true" title="Switch between autofocus and manual focus">${icon('focus',20)} <span id="fmode">AF</span></button>
      <div id="focus-range" hidden><input aria-label="Focus distance" type="range" id="focus" min="0" max="100" step=".1" value="51"><output id="focus-value"></output></div>
    </div>
    <aside role="status" aria-live="polite" id="toast" hidden></aside>
  </section>
  <div id="flash"></div>
</main>
<dialog id="paper" aria-labelledby="dialog-title"></dialog>
<div id="loading">
  ${emblem}<div>First Light</div><p>Pallikaranai Marsh</p><i></i>
</div>`
