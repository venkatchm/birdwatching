// 24-unit optics, field bag and navigation engravings.
const lines={
  play:'<path fill="currentColor" stroke="none" d="M6 3.8Q6 2 7.6 3L21 11q1.5 1 0 2L7.6 21q-1.6 1-1.6-.8Z"/>',
  pause:'<path stroke-width="3.7" d="M8 5v14M16 5v14"/>',
  binoculars:'<path d="M2 15.5 5.4 6a1.4 1.4 0 0 1 1.3-.9h2a1.5 1.5 0 0 1 1.5 1.35l.3 10M22 15.5 18.6 6a1.4 1.4 0 0 0-1.3-.9h-2a1.5 1.5 0 0 0-1.5 1.35l-.3 10M10.2 9h3.6M10.3 14h3.4M7 5V3.4h2V5m6 0V3.4h2V5"/><circle cx="6.1" cy="16.6" r="4.3"/><circle cx="17.9" cy="16.6" r="4.3"/><path d="M4.35 16.8a2 2 0 0 1 1.6-1.9m10.1 1.9a2 2 0 0 1 1.6-1.9"/>',
  camera:'<path d="M3.7 7h3l1.6-2.55h7.4L17.3 7h3A1.7 1.7 0 0 1 22 8.7v9.4a1.7 1.7 0 0 1-1.7 1.7H3.7A1.7 1.7 0 0 1 2 18.1V8.7A1.7 1.7 0 0 1 3.7 7Z"/><circle cx="12" cy="13" r="4.1"/><path d="M18.6 9.7h.3"/>',
  book:'<path d="M2.3 5.2C5.75 4 8.8 4.1 12 6.15 15.2 4.1 18.25 4 21.7 5.2v14.05c-3.7-1.35-6.6-1.15-9.7.65-3.1-1.8-6-2-9.7-.65ZM12 6.5v13M5.7 8.6c1.08-.12 1.95 0 3.04.41m-3.04 3.12c1.08-.12 1.95 0 3.04.41"/>',
  sun:'<path d="M1.7 15.9h20.6m-17 3.35h13.4M6.9 15.6a5.1 5.1 0 1 1 10.2 0M12 3v3.4M4.95 6.35l2 2m12.1-2-2 2M2 11.7l1.75.53m18.25-.53-1.75.53"/>',
  map:'<path d="m2 5.2 6.4-2.1 7.2 2.1L22 3.1v15.7l-6.4 2.1-7.2-2.1L2 20.9zM8.4 3.1v15.7m7.2-13.6v15.7"/>',
  settings:'<path d="M9.75 2h4.5l.63 2.54 1.93.8L19.1 4l3.1 3.16-1.34 2.23.78 1.92L23 12v1.25l-2.32.72-.79 2.01 1.33 2.17-3.17 3.15-2.13-1.32-1.98.78L13.28 23H9l-.7-2.38-1.87-.81-2.16 1.32-3.12-3.18 1.32-2.11-.78-1.98L.25 13.2v-2l2.08-.67.75-1.9L1.8 6.42l3.16-3.15 2.18 1.31 1.89-.76z" transform="translate(1.56 0.75) scale(.885)"/><circle cx="12" cy="12" r="3.6"/>',
  sliders:'<path d="M3 6h4m4 0h10M3 12h11m4 0h3M3 18h2m4 0h12"/><circle cx="9" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="7" cy="18" r="2"/>',
  close:'<path d="M5.7 5.7l12.6 12.6M18.3 5.7 5.7 18.3"/>',
  right:'<path d="m9 5 7 7-7 7"/>',
  left:'<path d="m15 5-7 7 7 7"/>',
  back:'<path d="m10 5-7 7 7 7M3.5 12h17"/>',
  arrow:'<path d="m14 5 7 7-7 7M20.5 12h-17"/>',
  mouse:'<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 2.5v7M5 10h14"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  lock:'<rect x="5.25" y="10" width="13.5" height="11" rx="2"/><path d="M8.2 10V7a3.8 3.8 0 0 1 7.6 0v3M12 14.4V17"/>',
  minus:'<path d="M5 12h14"/>',plus:'<path d="M5 12h14M12 5v14"/>',
  focus:'<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/><circle cx="12" cy="12" r="4.2"/>',
  download:'<path d="M12 2v13m-5-5 5 5 5-5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4"/>',
  rotate:'<path d="M5 7.3C1 9 1.1 13 5 15.2c4.1 2.32 10.05 2.35 14-.02 4.1-2.43 3.75-6 0-8M6.2 12l3.6 5L5 20"/><path d="M8 5.5c2.65-.63 5.35-.63 8 0"/>',
  leaf:'<path d="M5 18C.5 6.8 11.6 7 21 2c-1.3 11.55-3.9 19.6-14.9 16.65M2 22l13.6-13"/>',
  pin:'<path d="M19 9.6c0 5.5-7 12-7 12s-7-6.5-7-12a7 7 0 1 1 14 0Z"/><circle cx="12" cy="9.5" r="2.35"/>',
  clock:'<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/>',
  expand:'<path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/>',
  volume:'<path d="M3 9h4l5-5v16l-5-5H3zM15.5 8a6 6 0 0 1 0 8m3-11.2a10 10 0 0 1 0 14.4"/>',
  muted:'<path d="M3 9h4l5-5v16l-5-5H3zM16.2 9.4l5.2 5.2m0-5.2-5.2 5.2"/>',
  help:'<circle cx="12" cy="12" r="9.6"/><path d="M9.1 9a2.95 2.95 0 1 1 4.9 2.4c-1.8 1.33-2 1.38-2 3m0 3v.25"/>'
}
export type Icon=keyof typeof lines
export function icon(name:Icon,size=22){
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6">${lines[name]}</svg>`
}
export const emblem=`<svg class="emblem" viewBox="0 0 60 60" fill="none" aria-hidden="true">
  <circle cx="30" cy="30" r="28.6" stroke="currentColor" stroke-width="1.3"/>
  <path d="M12 35.8a18 18 0 0 1 35.6-6.6" stroke="currentColor" stroke-width="1.3" opacity=".7"/>
  <path fill="currentColor" d="M49 19.8 41 18.1C40 14.3 37.2 13 34 13c-7.7.3-8.1 7.3-4.6 11.2 3.1 3.2 6.8 4.9 6.3 9.1-2.4-4.7-6.3-6-10.6-4.8-4.6 1.2-6.3 6.2-11.8 9.6 5.9.8 11.9.2 16.3-2-1.7 1.9-4.6 2.7-7.9 3.5 9 2.7 16.7-.2 17-6.8.1-5-4-7.3-6.4-10.1-2.7-3.4.1-6.7 3-4.5 1.3.8 2.1 1.6 3.6 1.5z"/>
  <path d="M28 39.7 26.6 46m4.7-6.9 1.3 6.9M14 46h31m-22 3h13" stroke="currentColor" stroke-width="1.55" stroke-linecap="round"/>
</svg>`
