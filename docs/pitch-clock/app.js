'use strict';
const { cues, createClock, duration } = PitchClock;
const clock = createClock();
const get = id => document.getElementById(id);
let job = null;
let autoPaused = false;
const labels = { ready: 'Ready', paused: 'Paused', running: 'Speaking', finished: 'Complete' };
const actions = { ready: 'Start pitch', paused: 'Resume', running: 'Pause', finished: 'Try again' };
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const ns = 'http://www.w3.org/2000/svg';
const svg = (tag,attrs) => {
  const element = document.createElementNS(ns,tag);
  for (const [key,value] of Object.entries(attrs)) element.setAttribute(key,String(value));
  return element;
};
for (let i=0;i<240;i++){
  const major = i%20 === 0, second=i%4 === 0;
  const length = major ? 15 : second ? 9 : 5;
  get('ticks').append(svg('path',{
    d:'M0 -152v'+length,transform:'rotate('+i*1.5+')',
    stroke:major?'#f3efe5':second?'#c5c5ba':'#73736b','stroke-width':major?1.9:second?1:.62
  }));
}
for (const [start] of cues) {
  get('cuts').append(svg('path',{d:'M0 -118v-13',stroke:'#161712','stroke-width':2.5,transform:'rotate('+start*6+')'}));
}
let raf=0,lastIndex=-1,lastLabel='1:00';
function sweep(){
  raf=0;
  const {phase,ms} = clock.read();
  paint(ms);
  if(phase==='running' && !reduced.matches && !document.hidden)raf=requestAnimationFrame(sweep);
}
function paint(ms){
  get('hand').setAttribute('transform','rotate('+ms*.006+')');
  get('ring').setAttribute('stroke-dashoffset', String(ms/1000));
  rows.forEach(({progress},i)=>{
    const a=cues[i][0],b=cues[i+1]?.[0] ?? duration/1000;
    const ratio=Math.max(0,Math.min(1,(ms/1000-a)/(b-a)));
    progress.setAttribute('width',ratio*100+'%');
  });
}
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
  const line=svg('svg',{'aria-hidden':true,class:'track'});
  const progress=svg('rect',{width:0,height:3,fill:'#353a16'});
  line.append(progress);
  row.append(heading, field, line);
  get('cues').append(row);
  return { row, field, progress };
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
  document.body.dataset.state = phase;
  write('part', index<0 ? 'Done' : 'Cue 0'+(index+1)+' / 04');
  if (!reduced.matches && (lastIndex !== index || lastLabel !== label)) {
    if(lastIndex !== index) get('title').parentElement.animate([
      {opacity:.2,transform:'translateY(9px)'},{opacity:1,transform:'none'}
    ],{duration:320,easing:'cubic-bezier(.16,.74,.32,1)'});
    if(lastLabel !== label) get('timer').animate([
      {opacity:.72,transform:'translateY(-2%)'},{opacity:1,transform:'none'}
    ],{duration:165,easing:'ease-out'});
  }
  lastIndex=index;
  lastLabel=label;
  get('ring').setAttribute('stroke', ms >= 50000 ? '#ff8054' : '#e8fc5b');
  if(phase!=='running'||reduced.matches||document.hidden){
    cancelAnimationFrame(raf);
    raf=0;
    paint(reduced.matches ? Math.floor(ms/1000)*1000 : ms);
  } else if(!raf) sweep();
  rows.forEach(({row},i) => row.classList.toggle('live',index === i));
  if (phase !== 'running' && job !== null) {
    clearInterval(job);
    job = null;
  }
}
function setFocus(on) {
  document.body.classList.toggle('focus',on);
  get('focus').setAttribute('aria-pressed',String(on));
  get('focus').querySelector('span').textContent=on?'Exit focus':'Focus mode';
}
get('focus').onclick=()=>setFocus(!document.body.classList.contains('focus'));
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && document.body.classList.contains('focus')){
    setFocus(false);
    get('focus').focus();
  }
});
reduced.addEventListener('change',render);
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
