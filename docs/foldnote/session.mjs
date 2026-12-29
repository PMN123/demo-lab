import { sample, axes, interval } from './measure.mjs'
import { rack, byId } from './catalog.mjs'

const storeKey = 'foldnote.rack.v1'
export const defaults = () => ({
  active: 'ember', view: 'styled', model: 0, unit: 'cm', page: 'room', reference: structuredClone(sample),
  example: true, pins: [], edits: {}, custom: [], sort: 'pinned'
})

export function validDimensions(dims, required = false) {
  if (!dims || !axes.every(({id}) => Object.hasOwn(dims, id))) return false
  return axes.every(({id}) => {
    const d = dims[id]
    if (!d) return d === null && !required
    if (!Number.isInteger(d.margin)) return false
    try { interval(d.value,d.margin); return true } catch { return false }
  })
}
export function recover(raw) {
  const s = JSON.parse(raw)
  if (!s || !['styled','flat'].includes(s.view) || ![0,1].includes(s.model) ||
    !['cm','in'].includes(s.unit) || !['room','compare'].includes(s.page) ||
    !['pinned','price','range'].includes(s.sort) || typeof s.example !== 'boolean' ||
    !validDimensions(s.reference, true) || !Array.isArray(s.custom) || s.custom.length > 5 ||
    !Array.isArray(s.pins) || s.pins.length > 3 || new Set(s.pins).size !== s.pins.length ||
    !s.edits || Array.isArray(s.edits) || typeof s.edits !== 'object') return defaults()
  const known = new Set(rack.map(x=>x.id))
  for (const x of s.custom) {
    if (!x || typeof x.id !== 'string' || !/^custom-[0-9a-f-]{36}$/.test(x.id) || known.has(x.id) ||
       !byId(x.style) || typeof x.name !== 'string' || !x.name.trim() || x.name.length > 45 ||
       !(x.price === null || (Number.isFinite(x.price) && x.price >= 0 && x.price <= 99999)) ||
       !validDimensions(x.dims)) return defaults()
    known.add(x.id)
  }
  if (!known.has(s.active) || !s.pins.every(id => known.has(id)) ||
    Object.entries(s.edits).some(([key,val])=> !byId(key) || !validDimensions(val))) return defaults()
  return s
}
export function loadSession() {
  try { return recover(sessionStorage.getItem(storeKey)) }
  catch { return defaults() }
}
export function persist(state) {
  try { sessionStorage.setItem(storeKey, JSON.stringify(state)); return true }
  catch { return false }
}
export function listings(s) {
  return [...rack.map(item => ({...item,dims:s.edits[item.id] || item.dims})),
    ...s.custom.map(x => ({
      id:x.id, name:x.name, price:x.price, dims:x.dims,
      kind:byId(x.style).kind, style:x.style, custom:true
    }))]
}
export const current = s => listings(s).find(x=>x.id===s.active)
export function removeListing(s, id) {
  s.pins = s.pins.filter(x=> x !== id)
  s.custom = s.custom.filter(x=>x.id !== id)
  if (id === s.active) s.active = 'ember'
}
