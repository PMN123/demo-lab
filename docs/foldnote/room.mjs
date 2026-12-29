import { icon, esc, button, tool, frame } from './ui.mjs'
import { illustration } from './artwork.mjs'
import { listings, current } from './session.mjs'
import { analyze, statusLabel, verdict, rowLabel, format, span } from './measure.mjs'

const active = b => `aria-pressed="${b}"`
const number = i => String(i+1).padStart(2,'0')
const cash = it => it.price == null ? '' : '$' + it.price.toLocaleString('en-US',{ maximumFractionDigits:2 })
const thumb = kind => illustration({ kind,view:'flat' })
const bgClass = item => 'paper ' + item.kind
const styledCaption = (model, item) => `Illustration of an adult with ${model ? 'a dark bob' : 'a curly updo and sunglasses'} wearing the ${esc(item.name)} over a cream top and dark trousers.${item.custom ? ' The jacket is a style reference.' : ''}`
export function topbar(s) {
  const room = s.page === 'room'
  return `<header class="mast"><div class="wrap mast-wrap">
    ${button('room', '<img width="36" height="36" alt="" src="./mark.svg">Foldnote','brand','aria-label="Foldnote fitting room"')}
    <nav aria-label="Studio">
      ${button('room','Fitting room','nav-item',room ? 'aria-current="page"':'')}
      ${button('compare','Compare <span class="badge">'+s.pins.length+'</span>','nav-item',room ? '':'aria-current="page"')}
    </nav>
    <div class="mast-tools">
      ${button('reference',icon('ruler')+'My jacket','ref-button')}
      ${tool('help','help','How Foldnote works','help')}
    </div>
  </div></header>`
}
export function footer(saved) {
  return `<footer class="wrap baseline">
    <span>${icon('lock',14)} ${saved ? 'Measurements and picks stay in this tab' : 'Storage off. Reloading clears your edits.'}</span>
    ${button('reset',icon('reset',14)+'Reset studio','minor')}
  </footer>`
}
function gallery(s, item, items, index) {
  const flat = s.view === 'flat'
  return `<section class="gallery" aria-label="Jacket previews">
    <div class="rail" aria-label="Jacket rack" role="group">
      <div class="thumbs" id="thumbs">
      ${items.map((it,i) => button('select',
        thumb(it.kind) + (s.pins.includes(it.id)?'<span class="mini-pin">'+icon('bookmark',13,true)+'</span>':'') +
        (it.custom ? '<span class="custom-index">'+ (i-4) +'</span>' : ''),
        'thumb',`data-id="${it.id}" aria-label="${esc(it.name)}" title="${esc(it.name)}" ${active(it.id===item.id)}`)).join('')}
      ${s.custom.length<5 ? button('new',icon('plus',22)+'<span>Add</span>','thumb add','aria-label="Add a listing" title="Add a listing"') : ''}
      </div>
    </div>
    <div class="stage-wrap">
      <div class="stage ${bgClass(item)} ${s.view}">
        <div class="stage-tools"><span class="edition">${item.custom?'Style reference':'Illustration'}</span>
          ${tool('expand','expand','Enlarge and compare illustration','surface')}</div>
        <div class="portrait" role="img" aria-label="${flat?'Flat illustration of the '+esc(item.name)+'.':styledCaption(s.model,item)}">
          ${illustration({kind:item.kind, view:s.view, model:s.model})}
        </div>
        <div class="stage-bottom">
          <div class="segments view-tabs" role="group" aria-label="Illustration view">
             ${button('styled',icon('person',16)+'Styled','',active(!flat))}
             ${button('flat',icon('shirt',17)+'Flat lay','',active(flat))}
          </div>
          ${flat ? '' : button('model',illustration({view:'face',model:1-s.model}) + icon('swap',15),'muse surface','aria-label="Switch illustrated model" title="Switch illustrated model"')}
        </div>
      </div>
      <div class="caption">
        <span>${item.custom?'Example cut only. Your item may look different.':'For styling only. Check the measurements for size.'}</span>
        <span class="flip">${tool('prev','prev','Previous jacket')}<span>${number(index)} / ${number(items.length-1)}</span>${tool('next','next','Next jacket')}</span>
      </div>
    </div>
  </section>`
}
export function unitButtons(s) {
  return `<div class="segments units" role="group" aria-label="Measurement unit">
    ${['cm','in'].map(u=>button('unit',u,'',`data-value="${u}" aria-label="${u==='cm'?'Centimetres':'Inches'}" ${active(u===s.unit)}`)).join('')}
  </div>`
}
function rowText(row, unit) {
  if (row.state === 'unknown') return 'Missing'
  if (row.state === 'overlap') return 'Check'
  if (row.lo !== row.hi) return row.state === 'in' ? 'In range' : 'Outside'
  if (row.delta === 0) return 'Same'
  return (row.delta > 0 ? '+' : '−') + format(Math.abs(row.delta),unit)
}
export function listingValue(row, unit) {
  return row.lo == null ? '<span class="missing">—<span class="sr">Not listed</span></span>' : span(row.lo,row.hi,unit)
}
export function status(row, unit) {
  const glyph = { in:'check',out:'caution',unknown:'help',overlap:'help' }[row.state]
  return `<span class="result ${row.state}">${icon(glyph,15)}${rowText(row,unit)}<span class="sr">. ${rowLabel[row.state]}</span></span>`
}
function table(s, report) {
  const unit = s.unit
  return `<div class="check-head">
      <h2>Measurement check</h2>${unitButtons(s)}
    </div>
    <div class="source-line">
      ${button('reference',s.example?'Using an example jacket '+icon('edit',14):'Using my jacket '+icon('edit',14),'text-link','aria-label="Edit reference jacket"')}
      <span>·</span> ${button('guide','How to measure','text-link')}
    </div>
    <table class="measurements">
      <caption class="sr">Flat jacket dimensions in ${unit}. Select a measurement to see its accepted range.</caption>
      <thead><tr><th scope="col">Measured flat</th><th scope="col">${s.example?'Example':'Mine'}</th><th scope="col">Listing</th><th scope="col">Difference</th></tr></thead>
      <tbody>${report.rows.map(r=>`<tr>
        <th scope="row">${button('axis',r.label+icon('next',13),'measure-key',`data-axis="${r.id}" aria-label="Check ${r.label.toLowerCase()} range"`)}</th>
        <td>${format(r.value, unit)}</td><td>${listingValue(r,unit)}</td><td>${status(r,unit)}</td></tr>`).join('')}</tbody>
    </table>`
}
function ring(a) {
  return `<figure aria-label="${a.count} of 3 measurements in range" class="dial"><svg viewBox="0 0 56 56" aria-hidden="true">
   <circle cx="28" cy="28" r="24" fill="none" stroke="currentColor" stroke-width="3.2" opacity=".16"/>
   <circle cx="28" cy="28" r="24" transform="rotate(-90 28 28)" fill="none" stroke="currentColor" stroke-width="3.2" pathLength="3" stroke-dasharray="${a.count} 3" stroke-linecap="round"/>
   </svg><span>${a.count}<small>/3</small></span></figure>`
}
export function room(s, config) {
  const items = listings(s), item = current(s), index = items.findIndex(t=>t.id===s.active)
  const pinned = s.pins.includes(item.id), report = analyze(s.reference, item.dims)
  const callout = verdict(report, s.unit)
  const privateLabel = item.custom ? 'My listing' : 'Sample listing'
  const previewState = config.live ? 'Live mode' : 'Local demo'
  return `<main class="wrap workspace" id="workspace" tabindex="-1">
    ${gallery(s,item,items,index)}
    <section class="details" aria-labelledby="item-title">
      <div class="top-line"><p class="eyebrow"><span class="brick"></span>${privateLabel} <span class="fine-slash">/</span> ${number(index)}</p>
      ${button('pin',icon('bookmark',18,pinned)+(pinned?'Saved':'Save to compare'),'save',`data-id="${item.id}" ${active(pinned)}`)}</div>
      <div class="item-name"><h1 id="item-title">${esc(item.name)}</h1><span class="price">${cash(item)}</span></div>
      <p class="attributes">${item.custom?'Personal listing <b>·</b> '+esc(item.kind)+' illustration':item.colour+' <b>·</b> '+item.fabric+' <b>·</b> '+item.condition+' condition'}</p>
      <div class="measurement-block">
       ${table(s,report)}
       <div class="callout ${report.kind}">${ring(report)}
        <div><h3>${callout.title}</h3><p>${callout.copy}</p></div>
       </div>
       <div class="actions">
          ${button('note',icon('note',18)+'Draft seller note','primary')}
          ${button('edit',icon('edit',17)+(item.custom?'Edit listing':s.edits[item.id]?'Edit details':'Add seller reply'),'secondary')}
       </div>
      </div>
    </section></main>`
}

export function enlarged(s) {
  const item = current(s)
  frame('Illustration only',esc(item.name),`
    <div class="large-stage ${bgClass(item)}" style="--split:43%">
      <div role="img" aria-label="${styledCaption(s.model,item)}">${illustration({kind:item.kind,model:s.model})}</div>
      <div class="before" aria-hidden="true">${illustration({kind:item.kind,view:'base',model:s.model})}</div>
      <div class="split-line">${icon('drag',26)}</div>
      <input aria-label="Reveal base layer" type="range" name="reveal" min="0" max="100" value="43" aria-valuetext="43 percent base layer">
      <span class="edition base-label">Base</span><span class="edition with-label">Styled</span>
    </div><p class="hint">Drag the divider or use the arrow keys to compare the layers. These drawings do not model fit.</p>`,'enlarge')
}


export function shortlist(s) {
  const items = listings(s)
  const choices = s.pins.map(id=>{
    const item = items.find(t=>t.id===id)
    return {item, report:analyze(s.reference,item.dims)}
  })
  if (s.sort === 'price') choices.sort((a,b)=>(a.item.price??Infinity)-(b.item.price??Infinity))
  if (s.sort === 'range') {
    const rank = {within:0, ask:1, outside:2}
    choices.sort((a,b)=>rank[a.report.kind]-rank[b.report.kind] || b.report.count-a.report.count)
  }
  return choices
}
export function compare(s) {
  const cards = shortlist(s)
  const card = ({item,report}) => `<article class="compare-card">
    <div class="compare-art ${bgClass(item)}">
      ${button('open',thumb(item.kind),'flat-link',`data-id="${item.id}" aria-label="View ${esc(item.name)} in fitting room"`)}
      ${tool('pin','close','Remove '+item.name+' from compare','surface',`data-id="${item.id}"`)}
    </div>
    <div class="compare-body">
      <div class="item-name"><h2>${esc(item.name)}</h2><span class="price">${cash(item)}</span></div>
      <div class="verdict ${report.kind}">${icon(report.kind==='within'?'check':report.kind==='ask'?'help':'caution',17)}
        ${statusLabel[report.kind]} <span>·</span> ${report.count}/3 in range</div>
      <table class="compare-values"><caption class="sr">${esc(item.name)} values in ${s.unit} and difference from reference</caption>
      <tbody>${report.rows.map(r=>`<tr><th scope="row">${r.label}</th><td>${listingValue(r,s.unit)}</td><td>${status(r,s.unit)}</td></tr>`).join('')}</tbody></table>
      <p class="hint">${verdict(report,s.unit).copy}</p>
      <div class="actions">
      ${button('card-note','Seller note','secondary',`data-id="${item.id}"`)}
      ${button('open','View '+icon('arrow'),'primary',`data-id="${item.id}"`)}</div>
    </div>
    </article>`
  return `<main class="wrap shortlist" id="workspace" tabindex="-1">
    <div class="collection-head"><div>
      <p class="eyebrow"><span class="brick"></span>${cards.length} of 3 saved</p>
      <h1>Compare jackets</h1></div>
      <div class="filters">
        ${cards.length>1?`<label class="sort">Sort
          <select id="sort">${[['pinned','As saved'],['price','Lowest price'],['range','In range first']].map(([v,n])=>
            `<option value="${v}" ${s.sort===v?'selected':''}>${n}</option>`).join('')}</select></label>`:''}
        ${cards.length?button('export',icon('download')+'Export notes','secondary'):''}
      </div>
    </div>
    <div class="target-summary">
      <span>${icon('ruler')}${button('reference',s.example?'Example ranges':'My ranges','text-link')}</span>
      <ul>${analyze(s.reference, current(s).dims).rows.map(r=>`<li>${r.label} <strong>${span(r.min,r.max,s.unit)}</strong></li>`).join('')}</ul>
      ${unitButtons(s)}
    </div>
    ${!cards.length?`<div class="empty-state">
      <div class="empty-art">${thumb('denim')+thumb('chore')}</div>
      <h2>Which one is worth a closer look?</h2>
      <p>Save up to three jackets in the fitting room, then compare their listed measurements and prices here.</p>
      <div class="actions">${button('room','Browse the rack','primary') + button('examples','Compare two samples','secondary')}</div>
    </div>`:`<div class="card-grid">${cards.map(card).join('')}
      ${cards.length<3 ? button('browse',icon('plus',24)+'Choose another jacket','more') : ''}
    </div>
    <p class="hint compare-foot">Only measurements fully inside the reference ranges count. The illustration and price never affect these checks.</p>`}
  </main>`
}
