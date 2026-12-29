import { $, sheet, notify, announce, download } from './ui.mjs'
import { defaults, loadSession, persist, listings, current } from './session.mjs'
import { analyze, statusLabel, summary } from './measure.mjs'
import { topbar, footer, room, compare, enlarged, shortlist } from './room.mjs'
import { openEditor, handleEditor, submitEditor, syncEditor } from './editors.mjs'

let s = loadSession()
let config = { live:false, remaining:0 }
const focusKey = el => el?.dataset.act ? ['act','id','value','axis'].filter(k=>el.dataset[k]).map(k=>
  '[data-'+k+'="'+CSS.escape(el.dataset[k])+'"]').join('') : null
function render({focus, page = false, message} = {}) {
  const target = focus || focusKey(document.activeElement)
  const saved = persist(s)
  const studio = $('#studio')
  const prevOffset = $('#thumbs')?.scrollTop || 0
  const prevLeft = $('#thumbs')?.scrollLeft || 0
  studio.innerHTML = topbar(s) + (s.page==='room'?room(s,config):compare(s)) + footer(saved)
  if ($('#thumbs')) {
    const box = $('#thumbs'), pick = box.querySelector('[aria-pressed=true]')
    box.scrollTop = prevOffset
    box.scrollLeft = prevLeft
    const rect=pick.getBoundingClientRect(), outer=box.getBoundingClientRect()
    if (rect.top < outer.top || rect.bottom > outer.bottom) box.scrollTop += rect.top-outer.top-4
    if (rect.left < outer.left || rect.right > outer.right) box.scrollLeft += rect.left-outer.left-4
  }
  const h = s.page==='compare'?'Compare jackets':current(s).name
  document.title = h+' · Foldnote'
  if (page) {
    $('#workspace').focus({preventScroll:true})
    window.scrollTo(0,0)
  } else if (target) {
    const el = $(target) || $('[data-act="room"]')
    el.focus({preventScroll:true})
  }
  if (message) announce(message)
}
function changePage(name) { s.page = name; render({page:true,message:name==='room'?'Fitting room':'Compare jackets'}) }
function select(id, page = false) {
  s.active = id
  s.page = 'room'
  const item = current(s)
  render({page,message:item.name + '. ' + statusLabel[analyze(s.reference,item.dims).kind]})
}
function pin(id) {
  const had = s.pins.includes(id)
  if (had) s.pins = s.pins.filter(x=> x!==id)
  else if (s.pins.length === 3) return openEditor('full', s)
  else s.pins.push(id)
  render({focus:s.page==='compare'?'[data-act="compare"]':null})
  notify(had?'Removed from compare':`Saved to compare · ${s.pins.length} of 3`)
}
function exportNotes() {
  const note = ['Foldnote | Secondhand jacket comparison',
    'Compared with ' + (s.example?'an example jacket':'my reference jacket') + '. Flat dimensions in '+s.unit+'.',
    'Sample listings are fictional. Dimensions and previews cannot guarantee fit.', '',
    ...shortlist(s).map(({item})=>(item.custom?'My listing':'Sample listing')+(s.edits[item.id]?' (edited)':'')+'\n'+summary(item,s.reference,s.unit)+'\n')
  ].join('\n')
  download(note)
}
function act(button) {
  const {act,id,value,axis} = button.dataset
  const items = listings(s)
  const index = items.findIndex(t=>t.id===s.active)
  if (sheet.open) {
    if (act==='close') return sheet.close()
    if (act==='clear') {
      sheet.close()
      s = defaults()
      render({page:true})
      return notify('Studio reset to samples')
    }
    if (act==='go-compare') { sheet.close(); return changePage('compare') }
    return handleEditor(button,s,render)
  }
  switch(act) {
    case 'room':case 'compare':return changePage(act)
    case 'examples':s.pins=['ember','tide'];return render({page:true,message:'Two samples added'})
    case 'browse':return select(items.find(it=>!s.pins.includes(it.id)).id,true)
    case 'select':return select(id)
    case 'open':return select(id,true)
    case 'next':case 'prev':return select(items[(index+(act==='next'?1:-1)+items.length)%items.length].id)
    case 'model':s.model=1-s.model;return render({message:'Illustrated model changed'})
    case 'flat':case 'styled':s.view=act;return render({message:act==='flat'?'Flat lay':'Styled illustration'})
    case 'pin':return pin(id)
    case 'expand':return enlarged(s)
    case 'unit':s.unit=value;return render({message:'Measurements in '+(value==='in'?'inches':'centimetres')})
    case 'export':return exportNotes()
    default:return openEditor(act,s,{id,axis})
  }
}
document.addEventListener('click',e=>{
  const button = e.target.closest('button[data-act]')
  if (button && !button.disabled) act(button)
})
document.addEventListener('input', e=>{
  if (e.target.name==='reveal') {
    const amount = e.target.value
    e.target.parentElement.style.setProperty('--split',amount+'%')
    e.target.setAttribute('aria-valuetext',amount+' percent base layer')
  }
  else if (sheet.open) syncEditor(e,s)
})
document.addEventListener('change',e=>{
  if (e.target.id==='sort') { s.sort=e.target.value; render({focus:'#sort'}) }
})
document.addEventListener('submit',e=>{
  e.preventDefault()
  submitEditor(e.target,s,render)
})
// Leave native Escape, focus trapping, and return focus to the browser.
sheet.addEventListener('close',()=>{
  if (!sheet.open) sheet.replaceChildren()
})
let fromBackdrop = false
sheet.addEventListener('pointerdown',e=>{fromBackdrop=e.target===sheet})
sheet.addEventListener('click',e=>{
  if (fromBackdrop&&e.target===sheet&&!$('#measure-form')&&!$('#photo-form')&&!$('#draft')) sheet.close()
})
render()
