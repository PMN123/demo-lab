import { $, button, icon, esc, frame, notify, sheet } from './ui.mjs'
import { illustration } from './artwork.mjs'
import { current, listings, removeListing } from './session.mjs'
import { rack, byId, blankDims } from './catalog.mjs'
import { axes, sample, analyze, interval, format, span, parseMeasure, sellerNote, statusLabel, rowLabel, verdict } from './measure.mjs'

const submitButton = label => `<button class="primary" type="submit">${label}</button>`
const backButton = () => button('close','Cancel','secondary')
const formField = (name, val, label, unit, required, hint='—') =>
  `<label class="field"><span class="sr">${label} in ${unit}</span>
    <input name="${name}" type="text" inputmode="decimal" maxlength="8" autocapitalize="off" autocomplete="off" placeholder="${hint}" value="${val==null?'':format(val,unit)}" ${required?'required':''}></label>`

function measureForm(s, mode, targetAxis) {
  const own = mode==='reference', add = mode==='new'
  const item = current(s), dims = own ? s.reference : add ? blankDims() : item.dims
  const custom = add || (!own && item.custom)
  const missing = axes.find(x=>!dims[x.id])?.id
  const unit = s.unit
  const jacketData = custom ? `<fieldset class="custom-data">
     <legend class="sr">Listing details</legend>
     <label>Listing name
       <input type="text" name="name" id="listing-name" maxlength="45" value="${add?'':esc(item.name)}" placeholder="e.g. Olive field jacket" autocomplete="off" required></label>
     <label>Price <span>(USD)</span>
       <input type="text" inputmode="decimal" name="price" maxlength="8" value="${add?'':item.price??''}" placeholder="Optional" autocomplete="off"></label>
     </fieldset>
     <fieldset class="swatches"><legend>Closest illustration <span>· A style reference only</span></legend>
     <div>${rack.map((it,i)=>`<label>
       <input type="radio" name="style" value="${it.id}" ${(add?!i:item.style===it.id)?'checked':''}>
       <span class="style-tile">${illustration({kind:it.kind,view:'flat'})}<span>${it.kind==='quilt'?'Liner':it.kind[0].toUpperCase()+it.kind.slice(1)}</span></span></label>`).join('')}</div>
     </fieldset>` : ''
  const heading = own ? 'Your reference jacket' : add ? 'Add a listing' : item.custom?'Edit your listing':'Add seller measurements'
  const hint = own ? 'Use a jacket you like. Lay it flat and fasten it. Set the extra room you accept in either direction for each measurement.' :
    'Enter flat measurements. Leave unknowns blank. If the seller reports a range, enter its midpoint and the amount on either side.'
  const rows = axes.map(a=>`<div class="input-row" data-field="${a.id}">
    <span>${a.label}</span>
    ${formField(a.id,dims[a.id]?.value,a.label,unit,own)}
    <span class="sign">±</span>
    ${formField(a.id+'Margin',dims[a.id]?.margin,a.label+(own?' allowance':' uncertainty'),unit,own,'0')}
    </div>`).join('')
  const foot = own ? button('use-example','Use example','minor') : !custom && s.edits[item.id] ?
    button('restore','Restore sample','minor') : custom && !add ? button('remove',icon('trash',15)+'Remove listing','minor danger') : ''
  frame(own ? `Measurements in ${unit}` : add ? 'Your rack' : esc(item.name), heading,`
    <form id="measure-form" data-mode="${mode}" novalidate>
      ${jacketData}
      <p class="lead">${hint}</p>
      <div class="entry-grid">
        <div class="input-row legends"><span>Flat dimensions</span><span>Value (${unit})</span><span></span><span>${own?'Allowance':'Uncertainty'}</span></div>
        ${rows}
      </div>
      <p class="hint">${own ? 'Set ± to zero for an exact match. This changes every jacket comparison.' :
        unit==='cm' ? 'For 53–55 cm, enter 54 ± 1. Use zero for a single reading.' : 'For 20–21 in, enter 20.5 ± 0.5. Use zero for a single reading.'}</p>
      <output class="outcome" id="outcome" aria-live="polite"></output>
      <p id="form-error" role="alert" hidden></p>
      <div class="actions">${backButton()} ${submitButton(own?'Save my jacket':add?'Add to rack':'Update check')}</div>
      ${foot ? '<div class="under-actions">'+foot+'</div>':''}
    </form>`,'editing')
  predict(s)
  if (!own && !add && (targetAxis || missing)) {
    const el = $('#measure-form').elements.namedItem(targetAxis || missing)
    el.focus({preventScroll:true})
    el.select()
  }
}

function readDims(form, s) {
  const own = form.dataset.mode==='reference', dims = {}
  for (const a of axes) {
    const val = form.elements.namedItem(a.id), margin=form.elements.namedItem(a.id+'Margin')
    let place = val
    try {
      if (!val.value.trim()) {
        if (own) throw Error('A reference value is required.')
        if (margin.value.trim() && parseMeasure(margin.value,s.unit,true)!==0)
          throw Error('Enter the measurement or clear its uncertainty.')
        dims[a.id]=null
        continue
      }
      const v = parseMeasure(val.value,s.unit)
      place = margin
      const m = parseMeasure(own ? margin.value : margin.value.trim() || '0', s.unit, true)
      interval(v,m)
      dims[a.id]={ value:v, margin:m }
    } catch (err) {
      err.field=place
      err.message=a.label+' · '+err.message
      throw err
    }
  }
  return dims
}
function predict(s) {
  const form=$('#measure-form'), out=$('#outcome')
  if (!form||!out) return
  const own = form.dataset.mode==='reference'
  try {
    const dims=readDims(form,s)
    const a=own?analyze(dims,current(s).dims):analyze(s.reference,dims)
    out.className='outcome '+a.kind
    out.innerHTML=`<strong>${a.count}/3 in range · ${statusLabel[a.kind]}</strong>
       <span>${own?'For '+esc(current(s).name)+'. ':''}${verdict(a,s.unit).title}.</span>`
  } catch {
    out.className='outcome'
    out.textContent='Check the values to see the updated comparison.'
  }
}

function axisSheet(s, axis) {
  const item=current(s)
  const r=analyze(s.reference,item.dims).rows.find(row=>row.id===axis)
  const unit=s.unit
  const width=Math.max(30, r.margin, Math.abs((r.lo??r.value)-r.value), Math.abs((r.hi??r.value)-r.value))*1.25
  const left = v => (v-r.value)/width*50 + 50
  const advice = {
    unknown:'There is no seller value yet. Ask for a measurement before you rely on this listing.',
    in:'The entire reported interval is within the reference band, including its edges.',
    out:'Even the nearest reported value is '+format(Math.abs(r.gap||0),unit)+' '+unit+' outside the band.',
    overlap:'The seller’s range straddles a limit. A more precise measurement would settle this check.'
  }[r.state]
  frame(esc(item.name),r.label,`<div class="axis-overview">
      <div class="guide-art">${illustration({tape:r.id})}</div>
      <div><h3>${r.id==='width'?'Fasten and lay flat':'Turn the jacket over'}</h3><p class="lead">Measure ${r.method}.</p></div>
    </div>
    <div class="range-vis">
      <div><span>${s.example?'Example':'My jacket'}</span><strong>${format(r.value,unit)} ± ${format(r.margin,unit)} ${unit}</strong></div>
      <div class="line-track" aria-hidden="true">
       <span class="ref-band" style="left:${left(r.min)}%;width:${left(r.max)-left(r.min)}%"></span>
       <span class="center-line"></span>
       ${r.lo==null?'':`<span class="seller-band" style="left:${left(r.lo)}%;width:${left(r.hi)-left(r.lo)}%"></span>`}
      </div>
      <div class="keys"><span><i></i>Allowed <b>${span(r.min,r.max,unit)} ${unit}</b></span>
      <span><i></i>Listed <b>${r.lo==null?'Unknown':span(r.lo,r.hi,unit)+' '+unit}</b></span></div>
    </div>
    <h3>${rowLabel[r.state]}</h3><p class="lead">${advice}</p>
    <div class="actions">${button('reference','My jacket','secondary')+button('edit','Edit listing values','primary',`data-axis="${axis}"`)}</div>`)
}

function guide() {
  frame('Measure garments, not bodies','Start with a jacket you love',`
    <p class="lead">Fasten it and lay it on a table. Smooth any creases without stretching the fabric. Use a jacket with the same kind of shoulder seams.</p>
    <ol class="guide-list">${axes.map((a,i)=>`<li><div class="guide-art">${illustration({tape:a.id})}</div>
      <div><h3>${i+1}. ${a.label}</h3><p>Measure ${a.method}. ${i===0?'Keep the flat width as is. Don’t double it.':''}</p></div></li>`).join('')}</ol>
    <p class="hint">Raglan sleeves and dropped shoulders may not be comparable. Leave a seller measurement blank if the endpoints differ.</p>
    <div class="actions">${button('reference','Set my jacket '+icon('arrow'),'primary')}</div>`)
}
function draft(s,id) {
  const item=listings(s).find(it=>it.id===(id||s.active))
  const a=analyze(s.reference,item.dims)
  frame(esc(item.name),'Note to the seller',`<p class="lead">${a.kind==='within'?
    'The measurements line up. Confirm how they were taken and check the condition.' : 'Ask for only the details that could change your decision. Your reference measurements stay private.'}</p>
    <label class="sr" for="draft">Edit seller note</label>
    <textarea id="draft" rows="9" spellcheck="true">${esc(sellerNote(item,a,s.unit))}</textarea>
    <p class="hint" id="copy-status" role="status">Edit or copy the text. Foldnote never sends messages.</p>
    <div class="actions">${button('close','Done','secondary') + button('copy',icon('copy')+'Copy note','primary')}</div>`)
}
async function copyNote(el) {
  const draft=$('#draft')
  const text=draft.value
  try {
    if (!text.trim()) return
    await navigator.clipboard.writeText(text)
    if (!draft.isConnected) return
    el.innerHTML=icon('check')+'Copied'
    $('#copy-status').textContent='Copied to the clipboard. No message was sent.'
  } catch {
    if (!draft.isConnected) return
    draft.select()
    $('#copy-status').textContent='Text selected. Use the copy command on your device.'
  }
}
function help() {
  frame('Secondhand fitting room','How Foldnote works',`
    <div class="help-list">
    <section><h3>01 · Pick a reference</h3><p>Use the example or measure a jacket you already wear. Choose how much difference you’ll accept in each direction.</p></section>
    <section><h3>02 · Browse the rack</h3><p>The five samples and their prices are fictional. Use Add for your own listing. Styled and Flat lay are drawings. Enlarge a look to reveal its base layer.</p></section>
    <section><h3>03 · Check the evidence</h3><p>Save up to three finds. A range only counts when it falls entirely inside your limits. Tap any row for the math. A photo can help with styling, but cannot verify dimensions.</p></section>
    <section><h3>04 · Ask before buying</h3><p>Copy a seller note, then record the reply to update your check. The app has no marketplace connection and sends no messages.</p></section>
    </div><p class="hint">The rack stays in this tab when browser storage is available. Reset clears the local rack. This edition compares measurements and illustrations only.</p>
    <div class="actions">${button('guide','Measurement guide','secondary')+button('close','Got it','primary')}</div>`)
}
export function openEditor(act,s,{axis,id}={}) {
  switch(act) {
    case 'reference':case 'edit':case 'new':return measureForm(s,act,axis)
    case 'guide':return guide()
    case 'axis':return axisSheet(s,axis)
    case 'note':case 'card-note':return draft(s,id)
    case 'help':return help()
    case 'full':return frame('Compare','Three jackets saved',`<p class="lead">Remove a jacket from your comparison to make room for a new one.</p><div class="actions">${button('close','Keep browsing','secondary')+button('go-compare','Manage saved','primary')}</div>`)
    case 'reset':return frame('This tab only','Reset the studio?',`<p class="lead">This removes your listings, seller replies, reference and saved comparisons. The five original samples will return.</p><div class="actions">${backButton()+button('clear','Reset studio','primary')}</div>`)
    case 'remove':return frame('Remove listing','Remove '+esc(current(s).name)+'?',`<p class="lead">This will remove the jacket and its measurements from the rack and your comparison.</p><div class="actions">${backButton()+button('confirm-remove','Remove listing','primary')}</div>`)
  }
}
export function handleEditor(el,s,render) {
  const act=el.dataset.act
  if (act==='copy') return copyNote(el)
  let notice
  if (act==='use-example') {
    s.reference=structuredClone(sample)
    s.example=true
    notice='Example jacket restored'
  } else if (act==='restore') {
    delete s.edits[s.active]
    notice='Sample restored'
  } else if (act==='confirm-remove') {
    removeListing(s,s.active)
    notice='Listing removed'
  } else return openEditor(act,s,el.dataset)
  sheet.close()
  render()
  notify(notice)
}
export function syncEditor(e,s) {
  if (e.target.id==='draft') {
    const copy=$('[data-act="copy"]')
    copy.disabled=!e.target.value.trim()
    copy.innerHTML=icon('copy')+'Copy note'
    $('#copy-status').textContent='Edit or copy the text. Foldnote never sends messages.'
  } else if (e.target.closest('#measure-form')) {
    $('#form-error').hidden=true
    for(const bad of sheet.querySelectorAll('[aria-invalid]')) bad.removeAttribute('aria-invalid')
    predict(s)
  }
}
export function submitEditor(form, s, render) {
  const mode=form.dataset.mode
  try {
    const data=new FormData(form)
    let listing={}
    if (data.has('style')) {
      const name=data.get('name').trim()
      const price=data.get('price').trim().replace(',','.')
      if (!name||name.length>45) throw Object.assign(Error('Enter a listing name of 1 to 45 characters.'),{field:form.elements.namedItem('name')})
      if (price && (!/^\d{1,5}(\.\d{1,2})?$/.test(price)||Number(price)>99999))
        throw Object.assign(Error('Use a price between 0 and 99,999 or leave it blank.'),{field:form.elements.namedItem('price')})
      listing={name,price:price?Number(price):null,style:byId(data.get('style')).id}
    }
    const dims=readDims(form,s)
    if (mode==='reference') {
      s.reference=dims
      s.example=false
    } else if(mode==='new') {
      if(s.custom.length>=5) throw Error('Remove a personal listing first.')
      const id='custom-'+crypto.randomUUID()
      s.custom.push({...listing,id,dims})
      s.active=id
    } else if (current(s).custom) s.custom=s.custom.map(x=>x.id===s.active?{...x,...listing,dims}:x)
    else s.edits[s.active]=dims
    sheet.close()
    const changed=analyze(s.reference,current(s).dims)
    const label=mode==='reference'?'Reference saved':mode==='new'?'Listing added':'Measurements updated'
    render({focus:mode==='new'?'[data-act="select"][aria-pressed="true"]':null})
    notify(label+' · '+changed.count+'/3 in range')
  } catch (err) {
    const el=$('#form-error')
    el.hidden=false
    el.textContent=err.message
    if (err.field) {
      err.field.setAttribute('aria-invalid','true')
      err.field.setAttribute('aria-describedby','form-error')
      err.field.focus()
    }
  }
}
