const strokes = {
  ruler: 'M3 15 15 3l6 6L9 21Zm3-3 2 2m1-5 3 3m0-6 2 2m1-5 3 3',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 4 2.83Q12 12.5 12 14m0 3h.01',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  reset: 'M3 4v6h6M3 10a9 9 0 1 1 1.8 7.5',
  check: 'm4 12 5 5L20 6',
  arrow: 'M3 12h17m-7-7 7 7-7 7',
  left: 'M21 12H4m7-7-7 7 7 7',
  next: 'm9 5 7 7-7 7',
  prev: 'm15 5-7 7 7 7',
  down: 'm5 9 7 7 7-7',
  bookmark: 'M6 3h12a1 1 0 0 1 1 1v17l-7-5-7 5V4a1 1 0 0 1 1-1Z',
  close: 'M5 5l14 14M5 19 19 5',
  person: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21v-1a7 6 0 0 1 7-6h2a7 6 0 0 1 7 6v1Z',
  shirt: 'm2 6 7-3a3 3 0 0 0 6 0l7 3-2 6-3-1v10H7V11l-3 1Z',
  swap: 'M4 7h15l-4-4m5 14H5l4 4',
  expand: 'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5',
  edit: 'M4 21l5-1L21 8l-5-5L4 15ZM13 6l5 5M3 21h18',
  copy: 'M9 8h10a2 2 0 0 1 2 2v10a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1ZM4 16H3V4a1 1 0 0 1 1-1h11v1',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6',
  camera: 'M3 6h4l2-3h6l2 3h4a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Zm13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  detail: 'M21 21l-5-5m2-6a8 8 0 1 1-16 0 8 8 0 0 1 16 0M6 10h8m-4-4v8',
  note: 'M21 13a5 5 0 0 1-5 5H9l-6 4V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4ZM7 9h10M7 13h6',
  caution: 'M12 3 2 21h20ZM12 9v5m0 3h.01',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 11v6M12 7h.01',
  drag: 'M8 8l-4 4 4 4m8-8 4 4-4 4',
  sort: 'M7 3v18m-4-4 4 4 4-4M17 21V3m-4 4 4-4 4 4',
  bag: 'M5 7h14l2 14H3ZM9 9V6a3 3 0 0 1 6 0v3',
  lock: 'M6 10h12a1 1 0 0 1 1 1v10H5V11a1 1 0 0 1 1-1ZM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
  rack: 'M2 20L12 12L22 20ZM9 7a3 3 0 1 1 5 2l-2 1v2',
  compare: 'M3 4h7v16H3Zm11 0h7v16h-7Z',
  trash: 'M4 6h16M9 6V3h6v3M6 7l1 14h10l1-14M10 10v7m4-7v7',
  outside: 'M5 19 19 5M6 5h13v13',
  tag: 'M2 3h10l10 10-9 9L2 11Zm7 5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
  shield: 'M12 2 3 6v5q0 8 9 11 9-3 9-11V6ZM8 12l3 3 5-6',
  refresh: 'M4 4v6h6M20 20v-6h-6M4 10a8 8 0 0 1 15-3M20 14a8 8 0 0 1-15 3'
}
export const icon = (name, size=18, filled=false) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${filled?'currentColor':'none'}" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><path d="${strokes[name]}"/></svg>`
const escapes = { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }
export const esc = val => String(val).replace(/[&<>"']/g, char => escapes[char])
export const $ = selector => document.querySelector(selector)
export const sheet = $('#sheet')
let timer
export function notify(message) {
  const box = $('#notice')
  box.textContent = message
  box.classList.add('shown')
  clearTimeout(timer)
  timer = setTimeout(() => box.classList.remove('shown'), 2600)
}
export function announce(message) { $('#announce').textContent = message }
export function button(action, label, cls = '', attrs = '') {
  return `<button type="button" class="${cls}" data-act="${action}" ${attrs}>${label}</button>`
}
export function tool(action, name, label, cls = '', attrs = '') {
  return button(action,icon(name), 'tool '+cls,`aria-label="${esc(label)}" title="${esc(label)}" ${attrs}`)
}
export function download(text) {
  const url = URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}))
  const a = document.createElement('a')
  a.href = url
  a.download = 'foldnote-comparison.txt'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}
export function frame(kicker, title, content, css='') {
  sheet.className = css
  sheet.innerHTML = `<div class="sheet-pad"><header class="sheet-head"><div>
     <p class="eyebrow">${kicker}</p><h2 id="sheet-title" tabindex="-1">${title}</h2></div>
     ${tool('close','close','Close','quiet-icon')}</header>${content}</div>`
  if (!sheet.open) sheet.showModal()
  sheet.scrollTop = 0
  $('#sheet-title').focus({preventScroll:true})
}
