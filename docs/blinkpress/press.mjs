// Finite art choices are the only thing a finished print can encode.
export const plates = [
  { name: 'Sky',     options: ['Sun', 'Crescent', 'Sunburst'],    icons: ['sun', 'crescent', 'rays'] },
  { name: 'Shore',   options: ['Beacon', 'Windmill', 'Pines'],    icons: ['beacon', 'mill', 'pines'] },
  { name: 'Water',   options: ['Sailboat', 'Whale', 'Trawler'],  icons: ['sail', 'whale', 'boat'] },
  { name: 'Air',     options: ['Gulls', 'Kite', 'Balloon'],      icons: ['gulls', 'kite', 'balloon'] }
];

export const palettes = [
  { name: 'Ember', paper: '#fff0cd', sky: '#f9d7a1', sun: '#eb4b27', warm: '#ff9150', fog: '#a8c2ab',
    far: '#6faba1', teal: '#2c928c', sea: '#177680', deep: '#0c5060', ink: '#092f3b', foam: '#b8dcc5' },
  { name: 'Indigo', paper: '#fff3cf', sky: '#a6b9de', sun: '#ffcb57', warm: '#efa05b', fog: '#919bcb',
    far: '#727ab3', teal: '#5686ac', sea: '#395d93', deep: '#1f3d77', ink: '#182448', foam: '#abd6dd' },
  { name: 'Plum', paper: '#fff2d8', sky: '#f4b6a2', sun: '#cc3449', warm: '#ea7153', fog: '#d6999c',
    far: '#b17891', teal: '#9c6489', sea: '#73466b', deep: '#4b385b', ink: '#2d203e', foam: '#e5c5bd' }
];

export const scanIntervals = [2500, 4000, 6500, 10000];
export const fresh = () => ({ choices: [0, 0, 0, 0], plate: 0, ink: 0 });
export const done = state => state.plate === plates.length;
export const choiceLabel = (state, i = state.plate) => plates[i]?.options[state.choices[i]];
export function titleFor(state) {
  const light = [
    ['Morning', 'Moonlight', 'Sunrise'],
    ['Evening', 'Midnight', 'First light'],
    ['Dusk', 'Twilight', 'Daybreak']
  ];
  const places = ['Lantern Point', 'Windward Bay', 'Pine Inlet'];
  return light[state.ink][state.choices[0]] + ' at ' + places[state.choices[1]];
}

export function describe(state) {
  const [sky, shore, water, air] = state.choices;
  return [
    palettes[state.ink].name + ' ink.',
    ['A low sun', 'A crescent', 'A fan of sunbeams'][sky],
    'above ' + ['a striped lighthouse', 'a hilltop windmill', 'a grove of pines'][shore] + '.',
    ['A sailboat', 'A whale', 'A small trawler'][water] + ' rides the waves.',
    ['Gulls glide overhead.', 'A kite trails a ribbon.', 'A balloon drifts above.'][air]
  ].join(' ');
}

// No clock, source, signal or permission state is retained in the art model.
export function updatePress(state, action, index) {
  if (action === 'reset') return fresh();
  if (action === 'undo') return state.plate ? { ...state, plate: state.plate - 1 } : state;
  if (action === 'palette') {
    return Number.isInteger(index) && palettes[index] ? { ...state, ink: index } : state;
  }
  if (done(state)) return state;
  if (action === 'stamp') return { ...state, plate: state.plate + 1 };
  const count = plates[state.plate].options.length;
  const choices = [...state.choices];
  if (action === 'next' || action === 'prev') {
    choices[state.plate] = (choices[state.plate] + (action === 'next' ? 1 : -1) + count) % count;
  } else if (action === 'select' && Number.isInteger(index) && index >= 0 && index < count) {
    choices[state.plate] = index;
  } else return state;
  return { ...state, choices };
}
