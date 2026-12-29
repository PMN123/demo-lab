'use strict';
const video=document.querySelector('video');
for(const cue of document.querySelectorAll('button[data-seconds]')){
  cue.onclick=()=>{
    video.currentTime=Number(cue.dataset.seconds);
    video.focus();
    video.scrollIntoView({block:'center'});
    video.play().catch(()=>{ /* Native controls remain available. */ });
  };
}
const segments=[...document.querySelectorAll('button[data-seconds]')];
function caption(){
  const item=segments.findLast(cue=>Number(cue.dataset.seconds)<=video.currentTime)||segments[0];
  if(item.getAttribute('aria-current')==='true')return;
  segments.forEach(cue=>cue.removeAttribute('aria-current'));
  item.setAttribute('aria-current','true');
  document.getElementById('activeLine').textContent=item.nextElementSibling.textContent;
}
if(matchMedia('(max-width: 700px)').matches)document.querySelector('.readAlong').open=true;
video.addEventListener('timeupdate',caption);
video.addEventListener('seeked',caption);
caption();
