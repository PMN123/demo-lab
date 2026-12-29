(() => {
  const $=id=>document.getElementById(id);
  const range=$('day');
  const fmt=day=>new Date(day+'T00:00:00Z').toLocaleDateString('en-US',
    {month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
  let incident;
  const stats=Replay.score(Notices);
  $('scores').innerHTML='<table><thead><tr><th>Station</th><th>Days</th><th>Expiry rule</th><th>Liftline</th></tr></thead><tbody>'+
    stats.items.map(s=>`<tr><td>${s.name}</td><td>${s.days}</td><td>${s.conflicts.length}</td><td>${s.guarded}</td></tr>`).join('')+
    `<tr><td>Total conflicts</td><td>${stats.days}</td><td>${stats.expiry}</td><td class="better">${stats.guarded}</td></tr></tbody></table>`;
  function draw() {
    const date=Replay.add(incident.start,Number(range.value));
    const {seen,event,status,reason,expiryOpen,state}=Replay.asOf(incident,date);
    $('date').textContent=fmt(date);
    range.setAttribute('aria-valuetext',fmt(date));
    $('prev').disabled=range.value===range.min;
    $('next').disabled=range.value===range.max;
    $('timeline').innerHTML=seen.length?seen.map(e=>`<li><time>${fmt(e.issued)}</time>
      <span>${e.restored?'Service reported restored':e.intermittent?'Interruptions announced':'Estimated return · '+fmt(e.eta)}</span></li>`).join(''):
      '<li>No published update in this record.</li>';
    const overdue=event?.eta ? Replay.ordinal(date)-Replay.ordinal(event.eta) : 0;
    $('view').innerHTML=`<span class="eyebrow">As of ${fmt(date)}</span>
      <h2>${status}</h2>
      ${overdue>0?`<div class="line"><strong class="big">${overdue}</strong><span>day${overdue===1?'':'s'} past<br>the estimate</span></div>`:''}
      <p>${reason}</p>
      <div class="prompt"><div class="row"><span>Expiry rule</span><strong>${expiryOpen?'Assume open':state==='closed'?'Withhold':'No decision'}</strong></div>
      <div class="row"><span>Liftline</span><strong>${state==='closed'?'Exclude lift':'Verify first'}</strong></div></div>`;
  }
  function choose(index) {
    incident=Notices[index];
    $('stations').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
    $('station').textContent=incident.name;
    $('asset').textContent=incident.asset;
    $('context').textContent=incident.context;
    $('source').href=incident.source;
    $('start').textContent=fmt(incident.start);
    $('end').textContent=fmt(incident.through);
    range.max=Replay.ordinal(incident.through)-Replay.ordinal(incident.start);
    range.value=Replay.ordinal(incident.focus)-Replay.ordinal(incident.start);
    draw();
  }
  Notices.forEach((incident,i)=>{
    const button=document.createElement('button');
    button.textContent=incident.name;
    button.onclick=()=>choose(i);
    $('stations').append(button);
  });
  range.oninput=draw;
  $('next').onclick=()=>{range.stepUp();draw();};
  $('prev').onclick=()=>{range.stepDown();draw();};
  choose(0);
})();
