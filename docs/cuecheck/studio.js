'use strict';
const $ = id => document.getElementById(id);
const C = window.Captions;
const sample = () => ({
  cues: [
    {start: 0, end: 3200, text: 'The ferry leaves at dusk.'},
    {start: 2800, end: 5600, text: 'Two gulls trace the headland.'},
    {start: 6000, end: 7200, text: 'The light turns once above the harbor.'},
    {start: 9000, end: 12000, text: 'A bell carries across the bay.'},
    {start: 12400, end: 15600, text: 'The tide has turned.'},
    {start: 16000, end: 18600, text: 'We head for the open sea.'}
  ],
  duration: 18000, rate: 17, name: 'Night crossing', source: 'SAMPLE TRACK',
  basis: 'The sample runs for 18 seconds. Set the reading pace to match your audience.'
});
let doc = sample(), selected = 0, position = 0, raf = null, epoch, editing, max;
const historyStack = [];
const seconds = ms => String(ms / 1000);
const clock = ms => C.stamp(ms).slice(ms < 3600000 ? 3 : 0);
function notice(message, error = false) {
  $('notice').textContent = message;
  $('notice').classList.toggle('error', error);
}
function stop() {
  if (raf !== null) cancelAnimationFrame(raf);
  raf = null;
  $('play').textContent = '▶';
  $('play').setAttribute('aria-label', 'Play preview');
}
function seek(ms) {
  position = Math.max(0, Math.min(ms, max));
  $('seek').value = position;
  $('seek').setAttribute('aria-valuetext', clock(position));
  $('clock').textContent = clock(position);
  $('playhead').style.left = position * 100 / max + '%';
  const active = [];
  if (position < doc.duration) {
    doc.cues.forEach((cue, i) => {
      if (cue.start <= position && position < cue.end) active.push(i);
    });
  }
  const key = active.join(',');
  if ($('subtitles').dataset.key === key) return;
  $('subtitles').dataset.key = key;
  $('subtitles').replaceChildren(...active.map(i => element('span', doc.cues[i].text)));
  for (const row of $('list').querySelectorAll('.cue')) {
    row.classList.toggle('active', active.includes(Number(row.dataset.index)));
  }
}
function tick(now) {
  seek(Math.floor(now - epoch));
  if (position === max) stop();
  else raf = requestAnimationFrame(tick);
}
$('play').onclick = () => {
  if (raf !== null) return stop();
  if (position === max) seek(0);
  epoch = performance.now() - position;
  $('play').textContent = 'Ⅱ';
  $('play').setAttribute('aria-label', 'Pause preview');
  raf = requestAnimationFrame(tick);
};
$('seek').oninput = () => {
  stop();
  seek(Number($('seek').value));
};
$('cc').onclick = () => {
  const on = $('cc').getAttribute('aria-pressed') !== 'true';
  $('cc').setAttribute('aria-pressed', String(on));
  $('subtitles').hidden = !on;
};
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });

function element(tag, text, name) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (name) node.className = name;
  return node;
}
function cueRow(cue, i, flags) {
  const row = element('div', undefined, 'cue');
  row.dataset.index = i;
  row.classList.toggle('selected', selected === i);
  const jump = element('button');
  const timing = element('p', clock(cue.start) + ' – ' + clock(cue.end));
  for (const flag of flags) timing.append(element('small', flag));
  jump.append(timing, element('span', cue.text, 'body'));
  jump.onclick = () => {
    stop();
    selected = i;
    $('list').querySelector('.selected')?.classList.remove('selected');
    row.classList.add('selected');
    seek(cue.start);
  };
  const edit = element('button', 'Edit');
  edit.setAttribute('aria-label', 'Edit cue ' + (i + 1));
  edit.onclick = () => {
    stop();
    editing = i;
    $('editTitle').textContent = 'Edit cue ' + (i + 1);
    $('start').value = C.stamp(cue.start);
    $('finish').value = C.stamp(cue.end);
    $('copy').value = cue.text;
    $('fault').textContent = '';
    $('editor').showModal();
  };
  row.append(jump, edit);
  return row;
}
function render() {
  const { cues, duration, rate, basis } = doc;
  const flags = C.issues(cues, duration, rate);
  const flagged = flags.filter(row => row.length).length;
  $('undo').disabled = !historyStack.length;
  $('tag').textContent = doc.source;
  $('title').textContent = doc.name;
  $('duration').value = seconds(duration);
  $('rate').value = rate;
  $('basis').textContent = basis;
  $('count').textContent = cues.length;
  $('summary').textContent = flagged ? flagged + (flagged === 1 ? ' cue needs review' : ' cues need review') : 'All timing checks passed';
  $('summary').parentElement.classList.toggle('clean', !flagged);
  $('fix').disabled = !flagged;
  max = Math.max(duration, ...cues.map(cue => cue.end));
  $('seek').max = max;
  $('end').textContent = '/ ' + clock(max);
  $('end').title = 'Timeline spans all cues and the media duration.';
  $('edge').hidden = duration === max;
  $('edge').style.left = 100 * duration / max + '%';
  $('bars').replaceChildren();
  $('ticks').replaceChildren();
  for (let n = 0; n <= 4; n++) {
    const tick = Math.floor(max * n / 4);
    $('ticks').append(element('span', max < 4000 ? seconds(tick) + ' s' : clock(tick).slice(0, -4)));
  }
  $('list').replaceChildren();
  cues.forEach((cue, i) => {
    const bar = element('span', undefined, flags[i].length ? 'issue' : '');
    bar.style.left = 100 * cue.start / max + '%';
    bar.style.width = 100 * (cue.end - cue.start) / max + '%';
    $('bars').append(bar);
    if (!$('filter').checked || flags[i].length) $('list').append(cueRow(cue, i, flags[i]));
  });
  if (!$('list').children.length) $('list').append(element('p', 'No flagged cues. Clear the filter to view all captions.', 'hint'));
  delete $('subtitles').dataset.key;
  seek(position);
}
function change(next, message, at = position, index = selected) {
  stop();
  historyStack.push({ doc, selected, position });
  if (historyStack.length > 24) historyStack.shift();
  doc = { ...doc, ...next };
  selected = index;
  position = at;
  render();
  notice(message);
}
$('undo').onclick = () => {
  if (!historyStack.length) return;
  stop();
  ({ doc, selected, position } = historyStack.pop());
  render();
  notice('Last change undone.');
};
$('reset').onclick = () => {
  $('filter').checked = false;
  $('offset').value = 0;
  change(sample(), 'Sample restored. Undo returns to the previous track.', 0, 0);
};
$('filter').onchange = render;
$('fix').onclick = () => {
  const cues = C.repair(doc.cues, doc.duration, doc.rate);
  const n = cues.filter((c, i) => c.end !== doc.cues[i].end).length;
  if (!n) return notice('There is no more room. Edit the flagged cues or check the media length.', true);
  change({ cues }, 'Adjusted ' + n + (n === 1 ? ' end time.' : ' end times.') + ' Text and start times are unchanged.');
};
$('editForm').onsubmit = event => {
  event.preventDefault();
  try {
    const cue = { start: C.time($('start').value.trim()), end: C.time($('finish').value.trim()), text: $('copy').value };
    const cues = doc.cues.slice();
    cues[editing] = cue;
    change({ cues: C.validate(cues) }, 'Updated cue ' + (editing + 1) + '.', cue.start, editing);
    $('editor').close();
  } catch (e) { $('fault').textContent = e.message; }
};
$('help').onclick = () => { stop(); $('guide').showModal(); };
for (const button of document.querySelectorAll('.close')) button.onclick = () => button.closest('dialog').close();
$('duration').onchange = () => {
  try {
    change({ duration: C.seconds($('duration').value), basis: 'Media length entered manually.' }, 'Updated media length.');
  } catch (e) { $('duration').value = seconds(doc.duration); notice(e.message, true); }
};
$('rate').onchange = () => {
  const rate = Number($('rate').value);
  if (!Number.isInteger(rate) || rate < 1 || rate > 100) {
    $('rate').value = doc.rate;
    return notice('Choose a reading pace between 1 and 100 whole characters per second.', true);
  }
  change({ rate }, 'Updated reading pace.');
};
$('apply').onclick = () => {
  const offset = Number($('offset').value);
  if (!Number.isSafeInteger(offset) || !offset) return notice('Enter a nonzero shift in whole milliseconds.', true);
  try {
    change({ cues: C.shift(doc.cues, offset) }, 'Applied a shift of ' + offset + ' ms.', position + offset);
    $('offset').value = 0;
  } catch (e) { notice(e.message, true); }
};
$('download').onclick = () => {
  const file = new Blob([C.serialize(doc.cues)], { type: 'text/vtt;charset=utf-8' });
  const link = element('a');
  link.download = 'cuecheck.vtt';
  link.href = URL.createObjectURL(file);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  notice('Prepared cuecheck.vtt. The export includes any unresolved flags.');
};
function picker(button, input, load) {
  $(button).onclick = () => { stop(); $(input).click(); };
  $(input).onchange = async () => {
    const file = $(input).files[0];
    if (!file) return;
    $(input).value = '';
    try {
      if (file.size > 1000000) throw Error('Choose a file under 1 MB.');
      const content = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
      load(content, file.name);
    } catch (e) { notice('Import failed. ' + e.message, true); }
  };
}
picker('import', 'file', (source, name) => {
  const cues = C.parse(source);
  $('filter').checked = false;
  change({ cues, source: 'LOCAL FILE', name, duration: Math.max(...cues.map(c => c.end)),
    basis: 'Length estimated from the final ending. Enter a media length or load ffprobe JSON.' },
    'Imported ' + cues.length + ' cues. Undo restores your last track.', 0, 0);
});
picker('metadata', 'probe', source => {
  const duration = C.probe(JSON.parse(source));
  change({ duration, basis: 'Using the longest reported container, audio or video duration.' },
    'Read ' + seconds(duration) + ' seconds from local metadata.');
});
render();
