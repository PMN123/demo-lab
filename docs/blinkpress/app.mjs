import { fresh, done, choiceLabel, describe, titleFor, updatePress, palettes, plates, scanIntervals } from './press.mjs';
import { paint, printable } from './art.mjs';

const $ = id => document.getElementById(id);
const buttons = [], chips = [];
let state = fresh();
let cycle = false, exportBusy = false, scanTimer;
let lastPaint = '', lastPlate = -1;
const hasDialog = () => $('info').open;
const pane = (id, visible) => { $(id).hidden = !visible; };

function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(svg.namespaceURI, 'use');
  use.setAttribute('href', '#i-' + name);
  svg.append(use);
  return svg;
}

function note(text, warn = false) {
  $('activity').classList.toggle('warning', warn);
  $('activity').textContent = text;
}

function newStamp(label, target) {
  const stamp = document.createElement('button');
  stamp.setAttribute('type', 'button');
  stamp.setAttribute('aria-label', label);
  $(target).append(stamp);
  return stamp;
}

function prepareButtons() {
  for (let i = 0; i < 3; i++) {
    const button = newStamp(plates[0].options[i], 'options');
    button.addEventListener('click', () => {
      select('select', i);
      // After a pointer pick, Space can stamp without first tabbing to the press.
      if (button.matches(':focus') && !button.matches(':focus-visible') && !$('stamp').disabled) {
        $('stamp').focus({ preventScroll: true });
      }
    });
    buttons.push(button);
  }
  palettes.forEach((p, index) => {
    const chip = newStamp(p.name + ' ink', 'colors');
    const swatch = document.createElement('span');
    swatch.className = 'swatch';
    swatch.style.background = 'linear-gradient(130deg,' + p.sun + ' 0 35%,' + p.teal + ' 35% 66%,' + p.ink + ' 66% 100%)';
    chip.append(swatch, p.name);
    chip.addEventListener('click', () => {
      state = updatePress(state, 'palette', index);
      redraw();
      if (done(state)) $('exportInfo').textContent = p.name + ' ink selected. Save a new copy to keep it.';
    });
    chips.push(chip);
  });
}

// The preview and PNG stay authoritative during a pull. Only an inert copy
// of the previous print is covered; a fast second selection cancels the first.
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let pulls = [];
function clearPull() {
  for (const animation of pulls) animation.cancel();
  pulls = [];
  $('beforeInk').hidden = $('roller').hidden = true;
}
function pullPrint() {
  clearPull();
  const paper = $('beforeInk'), roller = $('roller');
  const animate = lastPaint && !reducedMotion.matches && paper.animate && !document.hidden;
  if (animate) {
    paper.getContext('2d', { alpha:false }).drawImage($('art'), 0, 0);
  }
  paint($('art'), state);
  document.documentElement.dataset.ink = palettes[state.ink].name.toLowerCase();
  // A base-three index gives each of the 243 prints its own catalogue number.
  const edition = state.choices.reduce((n,c)=>3*n+c,state.ink) + 1;
  $('folio').textContent = String(edition).padStart(3, '0');
  if (!animate) return;
  paper.hidden = roller.hidden = false;
  const timing = { duration:425, easing:'cubic-bezier(.34,.14,.24,1)', fill:'both' };
  pulls = [
    paper.animate([{clipPath:'inset(0 0 0 0)'},{clipPath:'inset(100% 0 0 0)'}],timing),
    roller.animate([{transform:'translateY(-2%)'},{transform:'translateY(102%)'}],timing),
  ];
  pulls[1].onfinish = event => { if (pulls[1] === event.target) clearPull(); };
}
function stampProofs() {
  const rack = $('proofs');
  while (rack.childElementCount > state.plate) rack.lastChild.remove();
  while (rack.childElementCount < state.plate) {
    const index = rack.childElementCount;
    const proof = document.createElement('span');
    proof.append(icon(plates[index].icons[state.choices[index]]));
    rack.append(proof);
  }
}
reducedMotion.addEventListener('change',()=>{ clearPull(); progress?.cancel(); });
document.addEventListener('visibilitychange',clearPull);
function redraw() {
  const key = state.ink + '-' + state.choices.join('');
  if (lastPaint !== key) {
    pullPrint();
    $('art').setAttribute('aria-label', describe(state));
    $('printTitle').textContent = titleFor(state);
    chips.forEach((chip, i) => chip.setAttribute('aria-pressed', String(state.ink === i)));
    lastPaint = key;
  }
  stampProofs();
  if (done(state)) return;
  const plate = plates[state.plate];
  const change = lastPlate !== state.plate;
  buttons.forEach((button, i) => {
    button.setAttribute('aria-pressed', String(state.choices[state.plate] === i));
    if (change) {
      button.setAttribute('aria-label', plate.options[i]);
      button.replaceChildren(icon(plate.icons[i]), plate.options[i]);
    }
  });
  lastPlate = state.plate;
  $('plate').textContent = plate.name;
  $('number').textContent = 'Layer ' + (state.plate + 1) + ' of 4';
  [...$('steps').children].forEach((el, i) => {
    el.className = i < state.plate ? 'printed' : i === state.plate ? 'current' : '';
  });
}

function result() {
  $('mode').lastElementChild.textContent = 'Practice print';
  $('headline').textContent = 'Fresh off the press.';
  $('intro').textContent = 'Your four layers are set. Try another ink or save your postcard.';
  $('list').replaceChildren();
  plates.forEach((layer, i) => {
    const li = document.createElement('li'), name = document.createElement('strong');
    name.textContent = choiceLabel(state, i);
    li.append(icon(layer.icons[state.choices[i]]), layer.name, name);
    $('list').append(li);
  });
  $('save').disabled = exportBusy;
  $('exportInfo').textContent = 'Save this design to your device.';
}

function render() {
  const complete = done(state);
  $('undo').disabled = state.plate === 0;
  pane('working', !complete);
  pane('finished', complete);
  redraw();
  if (complete) { result(); return; }
  $('mode').lastElementChild.textContent = 'Practice mode';
  const em = document.createElement('em');
  em.textContent = 'four blinks.';
  $('headline').replaceChildren('A postcard in', document.createElement('br'), ' ', em);
  $('intro').textContent = 'Choose a design, then stamp it with a simulated blink. Four layers make a print.';
  $('scan').setAttribute('aria-checked', String(cycle));
}

let progress;
function endCountdown() {
  clearTimeout(scanTimer);
  progress?.cancel();
  progress = null;
}

function schedule() {
  endCountdown();
  if (!cycle || done(state) || hasDialog() || document.hidden) return;
  const duration = scanIntervals.includes(+$('pace').value) ? +$('pace').value : 4000;
  const current = $('steps').querySelector('.current');
  if (!reducedMotion.matches && current?.animate) {
    progress = current.animate([{transform:'scaleX(.04)'},{transform:'scaleX(1)'}], { duration, easing:'linear' });
  }
  scanTimer = setTimeout(() => {
    if (hasDialog() || document.hidden || !cycle || done(state)) return;
    select('next');
  }, duration);
}

function select(command, index) {
  if (done(state) || hasDialog()) return;
  state = updatePress(state, command, index);
  redraw();
  const next = choiceLabel(state);
  note(cycle ? next + ' selected. Choices loop until you stamp.' : next + ' selected for ' + plates[state.plate].name.toLowerCase() + '.');
  schedule();
}

function stamp() {
  if (done(state) || hasDialog() || document.hidden) return;
  const printed = choiceLabel(state);
  state = updatePress(state, 'stamp');
  clearPull();
  if (!reducedMotion.matches && $('art').animate) {
    const figure = $('art').closest('figure');
    figure.animate([
      { transform:'scale(1)' },{ transform:'scale(.977)',offset:.24 },
      { transform:'scale(1.005)',offset:.69 },{ transform:'scale(1)' }
    ],{ duration:320,easing:'ease-in-out' });
  }
  if (done(state)) {
    cycle = false;
    endCountdown();
    render();
    $('save').focus({ preventScroll: true });
    return;
  }
  render();
  note(printed + ' stamped. Next up, ' + plates[state.plate].name.toLowerCase() + '.');
  const effect = $('impression');
  effect.classList.remove('inked');
  void effect.offsetWidth;
  effect.classList.add('inked');
  schedule();
}
function openInfo(section, heading) {
  if (hasDialog()) return;
  endCountdown();
  for (const id of ['instructions', 'privacyNotes', 'technical']) pane(id, section === id);
  $('infoTitle').textContent = heading;
  $('info').showModal();
  $('info').scrollTop = 0;
}

function reset() {
  endCountdown();
  state = fresh();
  cycle = false;
  lastPlate = -1;
  render();
  note('Print cleared. Start with the sky.');
  $('stamp').focus({ preventScroll: true });
}

function undo() {
  if (state.plate === 0) return;
  const fromResult = done(state);
  state = updatePress(state, 'undo');
  render();
  note('Back to ' + plates[state.plate].name.toLowerCase() + '. Pick again when ready.');
  if (fromResult && !$('stamp').disabled) $('stamp').focus({ preventScroll: true });
  schedule();
}

async function download() {
  if (exportBusy || !done(state)) return;
  exportBusy = true;
  $('save').disabled = true;
  try {
    const card = printable(state);
    const blob = await new Promise(resolve => card.toBlob(resolve, 'image/png'));
    if (!blob) throw Error();
    const a = document.createElement('a');
    a.download = 'blinkpress-postcard.png';
    a.href = URL.createObjectURL(blob);
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    $('exportInfo').textContent = 'PNG prepared. Check your browser downloads.';
  } catch { $('exportInfo').textContent = 'Could not export the print. Try saving again.'; }
  finally { exportBusy = false; $('save').disabled = false; }
}

$('how').onclick = () => openInfo('instructions', 'How it works');
$('privacy').onclick = () => openInfo('privacyNotes', 'Your data and choices');
$('details').onclick = () => openInfo('technical', 'Inside the press');
for (const button of document.querySelectorAll('.close')) button.onclick = () => button.closest('dialog').close();
$('info').addEventListener('close', schedule);
$('scan').onclick = () => {
  if (done(state)) return;
  cycle = !cycle;
  $('scan').setAttribute('aria-checked', String(cycle));
  note(cycle ? 'Choices repeat. Stamp when you like one.' : 'Choice held. Use the buttons or arrow keys.');
  schedule();
};
$('pace').onchange = schedule;
$('stamp').onclick = stamp;
$('reset').onclick = $('again').onclick = reset;
$('undo').onclick = undo;
$('save').onclick = download;
document.addEventListener('keydown', e => {
  if (hasDialog() || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
  if (e.target.closest('select, input, textarea, a, summary, [contenteditable]')) return;
  if (e.code === 'Space' || e.key === 'Enter') {
    if (e.repeat) { e.preventDefault(); return; }
    if (!done(state) && e.code === 'Space' && (e.target === document.body || e.target === $('stamp'))) {
      e.preventDefault();
      stamp();
    }
  }
  if (!done(state) && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
    e.preventDefault(); select(e.key === 'ArrowLeft' ? 'prev' : 'next');
  }
});

document.addEventListener('visibilitychange', schedule);
window.addEventListener('pagehide', endCountdown);
window.addEventListener('pageshow', schedule);

prepareButtons();
render();
