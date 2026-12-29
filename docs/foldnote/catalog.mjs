// Fictional secondhand listings. Values are millimetres, never body measurements.
const dim = (value, margin = 0) => ({ value, margin })
export const rack = [
  { id: 'ember', name: 'Ember chore coat', price: 64, fabric: 'Cotton twill', condition: 'Excellent', kind: 'chore', colour: 'Paprika',
    detail: 'A boxy work jacket with low patch pockets, copper snaps and a soft, broken-in collar.',
    dims: { width: dim(540), shoulder: null, length: dim(670) } },
  { id: 'tide', name: 'Tide denim jacket', price: 48, fabric: 'Washed denim', condition: 'Good', kind: 'denim', colour: 'Mid blue',
    detail: 'A straight trucker cut with pointed pocket flaps, a paneled back and a slightly faded finish.',
    dims: { width: dim(525, 5), shoulder: dim(455), length: dim(655) } },
  { id: 'grove', name: 'Grove quilted liner', price: 56, fabric: 'Cotton poplin', condition: 'Very good', kind: 'quilt', colour: 'Moss',
    detail: 'A round-neck liner with diamond quilting, bound edges and generous room through the chest.',
    dims: { width: dim(585, 5), shoulder: dim(470), length: dim(710) } },
  { id: 'ink', name: 'Ink wool blazer', price: 82, fabric: 'Wool blend', condition: 'Excellent', kind: 'blazer', colour: 'Midnight',
    detail: 'A single-breasted blazer with a longer hem, notched lapels and a fine chalk pinstripe.',
    dims: { width: dim(535), shoulder: dim(440, 10), length: dim(705, 5) } },
  { id: 'sun', name: 'Daybreak shell', price: 38, fabric: 'Ripstop nylon', condition: 'Good', kind: 'shell', colour: 'Marigold',
    detail: 'A high collar, zip front and gathered cuffs give this lightweight shell its rounded shape.',
    dims: { width: null, shoulder: dim(460), length: null } }
]
export const byId = id => rack.find(x => x.id === id)
export const cuts = Object.fromEntries(rack.map(x => [x.kind, x.name]))
export const blankDims = () => ({ width: null, shoulder: null, length: null })
