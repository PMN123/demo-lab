'use strict';
const {rooms,levels,stops,seat,inspect,recommend}=Sightline;
const el=id=>document.getElementById(id);
const names=['Caption height','Lectern','Camera'];
let room=rooms[0], layout=room.start.slice(), eye=115, focusSeat=5, preview=null;
const strip=()=>el('model').value==='strip';
const x=v=>330+v*84, y=v=>64+v*61;
function button(group,text,fn) {
  const b=document.createElement('button');
  b.textContent=text; b.onclick=fn; el(group).append(b);
  return b;
}
function reset(preset){
  room=preset;
  layout=room.start.slice();
  preview=null; eye=115; el('model').value='points';
  const views=inspect(room,layout,eye).views;
  focusSeat=views.reduce((a,b,i)=>b.blocked>views[a].blocked?i:a,0);
  render();
}
const roomButtons=rooms.map(r=>button('rooms',r.name,()=>reset(r)));
const heightButtons=levels.map(h=>button('levels',h+' cm',()=>{preview=null;eye=h;render()}));
const seats=Array.from({length:12},(_,i)=>button('chairs',seat(i),()=>{focusSeat=i;render()}));
const sliders=stops.map(([min,max,step],i)=>{
  const row=document.createElement('div');
  row.className='slider';
  row.innerHTML='<div class="row"><label for="s'+i+'">'+names[i]+'</label><output id="v'+i+'" for="s'+i+'"></output></div>';
  const input=document.createElement('input');
  Object.assign(input,{id:'s'+i,type:'range',min,max,step});
  input.oninput=()=>{layout[i]=Number(input.value);render()};
  row.append(input);el('sliders').append(row);
  return input;
});
el('model').onchange=()=>{preview=null;render()};
el('reset').onclick=()=>reset(room);
el('how').onclick=()=>el('method').showModal();
el('fix').onclick=()=>{
  if(preview){layout=preview;preview=null;}
  else preview=recommend(room,layout,eye,strip());
  render();
};
el('undo').onclick=()=>{preview=null;render()};
function movement(i,d){
  const dir=!i?(d>0?'up':'down'):(d>0?'right':'left');
  return (i===0?'Captions':names[i])+' '+Math.abs(d)+' cm '+dir;
}
function draw({views,boxes},view){
  const mint='#93f3ce',orange='#ffab7e';
  const path=(d,stroke,w=1,opacity=1)=>'<path d="'+d+'" stroke="'+stroke+'" stroke-width="'+w+'" fill="none" opacity="'+opacity+'"/>';
  const text=(a,b,content,color='#c7dbd7')=>'<text x="'+a+'" y="'+b+'" fill="'+color+'" text-anchor="middle">'+content+'</text>';
  const rect=(a,b,w,h,color,r=0)=>'<rect x="'+a+'" y="'+b+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+color+'"/>';
  const dot=(a,b,r,color)=>'<circle cx="'+a+'" cy="'+b+'" r="'+r+'" fill="'+color+'"/>';
  const [fx,,fz]=view.from;
  const parts=[
    '<defs><pattern id="mesh" width="21" height="21" x="15" y="1" patternUnits="userSpaceOnUse">'+dot(0.8,0.8,0.8,'#3e625f')+'</pattern></defs>',
    rect(28,64,604,420,'url(#mesh)'),
    path('M30 473V75Q30 60 46 60H614Q630 60 630 75V473','#698781',1.3,.5),
    path('M178 61H482','#83a6a0',2),text(330,28,'CAPTION STRIP'),
    rect(x(-1.275),54,2.55*84,17,'#afebd7',4),
    '<path d="M'+x(fx)+' '+y(fz)+' L'+x(-1.14)+' 64 H'+x(1.14)+'Z" fill="'+mint+'" opacity=".085"/>'
  ];
  for(const ray of view.rays){
    const color=ray.hit?orange:mint;
    const [a,,b]=ray.end;
    parts.push(path('M'+x(fx)+' '+y(fz)+' L'+x(a)+' '+y(b),color,1.5,.55));
    if(ray.hit)parts.push(dot(x(a),y(b),3.5,color));
  }
  for(const box of boxes){
    const a=x(box.low[0]),b=y(box.low[2]),w=x(box.high[0])-a,h=y(box.high[2])-b;
    const c=a+w/2,d=b+h/2;
    const color=view.cause.includes(box.name)?orange:'#d3e3e3';
    // Keep labels outside the main ray fan when space permits.
    const reach=w/2+67+52;
    const side=c<330?(c>=reach?-1:1):(660-c>=reach?1:-1);
    const label=c+side*(w/2+67);
    parts.push(rect(a,b,w,h,color,4),path('M'+(c+side*w/2)+' '+d+'h'+side*12,color,1.5),
      rect(label-52,d-15,104,30,'#112c2b',5),text(label,d+6,box.name,color));
    if(box.name==='Camera'){
      parts.push(rect(c-11,d-5,22,12,'#173a37',3),rect(c-6,d-9,12,5,'#173a37',1),dot(c,d+1,4,color));
    } else {
      parts.push(rect(a+8,b+7,w-16,h-14,'#25403e',2),path('M'+(a+17)+' '+(b+15)+'h36m-36 7h23',color,2));
    }
  }
  for(let i=0;i<3;i++){
    parts.push(text(64,y(views[i*4].from[2])+6,'ABC'[i],'#99b0ad'));
    parts.push(text(596,y(views[i*4].from[2])+6,'ABC'[i],'#99b0ad'));
  }
  el('drawing').innerHTML=parts.join('');
  views.forEach((v,i)=>{
    const b=seats[i];
    b.style.left=x(v.from[0])/660*100+'%';b.style.top=y(v.from[2])/497*100+'%';
    b.className=v.clear?'clear':'';
    b.innerHTML=seat(i)+' <span>'+(v.clear?'✓':'×')+'</span>';
    b.setAttribute('aria-pressed',i===focusSeat);
    b.setAttribute('aria-label',seat(i)+(v.clear?' clear':', blocked by '+v.cause));
  });
}
function render(){
  const shown=preview||layout;
  const report=inspect(room,shown,eye,strip()), view=report.views[focusSeat];
  roomButtons.forEach((b,i)=>b.setAttribute('aria-pressed',room===rooms[i]));
  heightButtons.forEach((b,i)=>{
    b.setAttribute('aria-pressed',levels[i]===eye);
    const n=inspect(room,shown,levels[i],strip()).clear;
    b.innerHTML=levels[i]+' cm<small>'+n+' / 12</small>';
    b.setAttribute('aria-label',levels[i]+' cm, '+n+' of 12 clear');
  });
  sliders.forEach((input,i)=>{
    input.disabled=!!preview;input.value=shown[i];
    const value=i===0?shown[i]+' cm':shown[i]?Math.abs(shown[i])+' cm '+(shown[i]>0?'right':'left'):'Center';
    el('v'+i).textContent=value;input.setAttribute('aria-valuetext',value);
  });
  el('count').textContent=report.clear;
  el('tally').innerHTML=report.views.map((_,i)=>'<i class="'+(i<report.clear?'lit':'')+'"></i>').join('');
  el('selected').textContent='Seat '+seat(focusSeat)+(preview?' · Preview':'');
  el('visible').textContent=(21-view.blocked)+' of 21 visible';
  el('cause').textContent=view.clear?(strip()?'Whole strip clear':'All samples clear')
    :view.blocked?view.cause+' · '+view.blocked+' blocked':view.cause+' between samples';
  el('points').innerHTML=[2,1,0].map(row=>view.rays.slice(row*7,row*7+7).map(r=>'<i class="'+(r.hit?'hit':'')+'"></i>').join('')).join('');
  el('undo').hidden=!preview;
  const changes=shown.map((v,i)=>v===layout[i]?null:movement(i,v-layout[i])).filter(Boolean);
  el('proposal').textContent=preview?(changes.join(' · ')||'No better two-control adjustment found.'):'';
  el('fix').disabled=preview?!changes.length:report.clear===12;
  el('fix').textContent=preview?'Apply adjustment':report.clear===12?'All seats clear at '+eye+' cm':'Preview best adjustment';
  draw(report,view);
}
render();
