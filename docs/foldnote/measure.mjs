// All comparisons use integer millimetres. Convert display values only at the edges.
export const axes = [
  { id: 'width', label: 'Chest width', short: 'chest', method: 'across the front from pit to pit', low: 'narrower', high: 'wider' },
  { id: 'shoulder', label: 'Shoulders', short: 'shoulder', method: 'straight across the back from shoulder seam to shoulder seam', low: 'narrower', high: 'wider' },
  { id: 'length', label: 'Back length', short: 'length', method: 'down the back from the base of the collar to the hem', low: 'shorter', high: 'longer' }
]

export const sample = {
  width: { value: 530, margin: 20 },
  shoulder: { value: 450, margin: 15 },
  length: { value: 680, margin: 30 }
}
export const factor = unit => unit === 'in' ? 25.4 : 10
const round = n => Math.floor(n + .500000001)
export function parseMeasure(input, unit = 'cm', isMargin = false) {
  const raw = String(input ?? '').trim().replace(',', '.')
  if (!/^\d{1,3}(?:\.\d{1,3})?$/.test(raw)) throw new RangeError('Enter a positive measurement with up to three decimal places.')
  const mm = round(Number(raw) * factor(unit))
  const [min, max] = isMargin ? [0, 200] : [100, 1600]
  if (mm < min || mm > max)
    throw new RangeError('Use ' + format(min, unit) + ' to ' + format(max, unit) + ' ' + unit + '.')
  return mm
}
export function format(mm, unit = 'cm') {
  if (!Number.isFinite(mm)) throw new TypeError('A measurement is required')
  return String(Number((mm / factor(unit)).toFixed(unit === 'in' ? 2 : 1)))
}
export function span(lo, hi, unit) {
  return lo === hi ? format(lo, unit) : format(lo, unit) + '–' + format(hi, unit)
}
export function interval(value, margin = 0) {
  if (!Number.isInteger(value) || value < 100 || value > 1600 ||
    !Number.isInteger(margin) || margin < 0 || margin > 200 || value <= margin)
    throw new RangeError('Check the measurement and its allowance.')
  return [value - margin, value + margin]
}
export function analyze(reference, listing) {
  const rows = axes.map(axis => {
    const { value, margin } = reference[axis.id]
    const [min, max] = interval(value, margin)
    const base = { ...axis, value, margin, min, max }
    const stated = listing[axis.id]
    if (!stated) return { ...base, state: 'unknown', gap: null }
    const [lo, hi] = interval(stated.value, stated.margin)
    const outside = hi < min || lo > max
    const inside = lo >= min && hi <= max
    const state = outside ? 'out' : inside ? 'in' : 'overlap'
    // Signed gap to the nearest *allowed edge*, distinct from the nominal difference.
    const gap = hi < min ? hi - min : lo > max ? lo - max : 0
    return { ...base, state, lo, hi, gap, delta: stated.value - value }
  })
  const missing = rows.filter(r => r.state === 'unknown')
  const uncertain = rows.filter(r => r.state === 'overlap')
  const conflicts = rows.filter(r => r.state === 'out').sort((a,b) => Math.abs(b.gap) - Math.abs(a.gap))
  const count = rows.filter(r => r.state === 'in').length
  const primary = conflicts[0] || missing[0] || uncertain[0] || null
  const kind = conflicts.length ? 'outside' : missing.length || uncertain.length ? 'ask' : 'within'
  return { rows, count, missing, uncertain, conflicts, primary, kind }
}
export const statusLabel = { within: 'Within range', outside: 'Outside range', ask: 'Needs a check' }
export const rowLabel = { in: 'Within range', out: 'Outside range', unknown: 'Missing', overlap: 'Partial overlap' }
export function verdict(a, unit = 'cm') {
  if (!a.primary) return {
    title: 'All three are in range',
    copy: 'The listed measurements meet your limits. Fabric, lining and cut can still change how it feels.'
  }
  const p = a.primary, range = span(p.min, p.max, unit) + ' ' + unit
  const name = { width: 'chest width', length: 'back length', shoulder: 'shoulder width' }[p.id]
  if (p.state === 'out') return {
    title: 'Check the ' + name,
    copy: 'Even the closest value is ' + format(Math.abs(p.gap), unit) + ' ' + unit + ' ' +
      (p.gap < 0 ? 'below' : 'above') + ' your ' + range + ' range. ' +
      (a.conflicts.length > 1 ? 'Other measurements are outside, too.' : 'Recheck it before committing.')
  }
  if (p.state === 'overlap') return {
    title: 'Confirm the ' + name,
    copy: 'Only part of the listed range falls inside ' + range + '. Ask for a more precise measurement.'
  }
  return {
    title: 'Ask for the ' + name,
    copy: (a.count === 2 ? 'The other two measurements line up. ' : 'This measurement is missing. ') +
      'Look for ' + range + ' ' + ({width:'from pit to pit', shoulder:'from seam to seam', length:'from collar to hem'})[p.id] + '.'
  }
}
export function sellerNote(item, a, unit = 'cm') {
  const greeting = 'Hi! I’m interested in the ' + item.name + '. '
  // Do not anchor a seller to the buyer’s preferred numbers or disclose the reference.
  if (a.kind === 'within')
    return greeting + 'Could you confirm it was measured fastened and flat, without stretching, and mention any alterations or repairs? Thank you!'
  const questions = [...a.conflicts, ...a.missing, ...a.uncertain]
  const lines = questions.map(r => '• ' + (r.state === 'out' ? 'Recheck ' : r.state === 'overlap' ? 'An exact reading ' : 'Measure ') + r.method + '.')
  return greeting + 'Could you lay it flat and fasten it without stretching, then share the following in ' + (unit === 'in' ? 'inches' : 'centimetres') + '?\n\n' + lines.join('\n') +
    '\n\nA photo of the tape on the jacket would help. Thanks!'
}
export function summary(item, reference, unit = 'cm') {
  const a = analyze(reference, item.dims)
  return [
    item.name + (item.price != null ? ' · $' + item.price : ''),
    statusLabel[a.kind] + ' · ' + a.count + '/3 within range',
    ...a.rows.map(r => r.label + ': ' + (r.lo == null ? 'not listed' : span(r.lo, r.hi, unit) + ' ' + unit) +
      ' | target ' + span(r.min, r.max, unit) + ' ' + unit + ' | ' + rowLabel[r.state]),
    verdict(a,unit).copy, '', sellerNote(item,a,unit)
  ].join('\n')
}
