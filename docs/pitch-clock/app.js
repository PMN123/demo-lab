'use strict';
const { cues, createClock, duration } = PitchClock;
const clock = createClock();
const get = id => document.getElementById(id);
let job = null;
let autoPaused = false;
const labels = { ready: 'Ready', paused: 'Paused', running: 'Speaking', finished: 'Complete' };
const actions = { ready: 'Start pitch', paused: 'Resume', running: 'Pause', finished: 'Try again' };
const rows = cues.map(([start, title, text], i) => {
  const row = document.createElement('label');
  const heading = document.createElement('span');
  const badge = document.createElement('b');
  badge.textContent = '0' + (i + 1);
  const time = document.createElement('small');
  time.textContent = start + '–' + (cues[i+1]?.[0] ?? duration/1000) + 's';
  heading.append(badge, title, time);
  const field = document.createElement('textarea');
  field.maxLength = 140;
  field.rows = 2;
  field.value = text;
  field.placeholder = 'Write a short cue…';
  field.addEventListener('input', render);
  row.append(heading, field);
  get('cues').append(row);
  return { row, field };
});
function write(id, text) {
  if (get(id).textContent !== text) get(id).textContent = text;
}
function render() {
  const { ms, phase, label, index } = clock.read();
  write('timer', label);
  write('phase', autoPaused && phase === 'paused' ? 'Paused · tab hidden' : labels[phase]);
  write('toggle', actions[phase]);
  write('title', index < 0 ? 'Time’s up' : cues[index][1]);
  write('prompt', index < 0 ? 'Ask your listener what they remember. Try again with one less detail.' :
    (rows[index].field.value.trim() || 'Use this time to speak freely.'));
  get('ring').setAttribute('stroke-dashoffset', String(ms/1000));
  get('ring').setAttribute('stroke', ms >= 50000 ? '#ffc589' : '#9cecd2');
  rows.forEach(({row},i) => row.classList.toggle('live',index === i));
  if (phase !== 'running' && job !== null) {
    clearInterval(job);
    job = null;
  }
}
get('toggle').onclick = () => {
  if (document.hidden) return;
  autoPaused = false;
  if (clock.toggle().phase === 'running' && job === null) job = setInterval(render, 100);
  render();
};
get('reset').onclick = () => { autoPaused = false; clock.reset(); render(); };
get('restore').onclick = () => {
  rows.forEach(({field},i) => { field.value = cues[i][2]; });
  render();
};
function hide() {
  if (clock.read().phase === 'running') {
    clock.pause();
    autoPaused = true;
  }
  render();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) hide(); });
window.addEventListener('pagehide', hide);
render();
