(() => {
  const $=id=>document.getElementById(id);
  const labels=['Last signal','Fresh signal','Liftline'];
  const result=Risk.evaluate(Atlas,Engine,Dispatch,Faults);
  $('fault').innerHTML='<option value="all">All 16 conditions</option>'+
    Faults.map(f=>`<option value="${f.id}">${f.name}</option>`).join('');
  const check=Risk.compareOpenings(Dispatch,Faults);
  $('modelcheck').textContent='Keeping the language rules but removing the classifier changed '+check.differences.length+' of '+check.conditions+' opening decisions.';
  const fmt=n=>n.toLocaleString('en-US');
  function draw() {
    const id=$('fault').value;
    const item=result.byFault.find(x=>x.id===id);
    const data=item?.metrics??result.totals;
    const total=Object.values(data.guarded).reduce((a,b)=>a+b,0);
    const max=Math.max(...Risk.policies.map(p=>data[p].wrong),1);
    $('n').textContent=fmt(total)+' REQUESTS';
    $('plot').innerHTML='<h3>Wrong routes</h3>'+Risk.policies.map((p,i)=>
      `<div class="barline"><span>${labels[i]}</span><progress aria-label="${labels[i]} wrong routes, relative to largest count" value="${data[p].wrong}" max="${max}"></progress>
       <strong>${fmt(data[p].wrong)}</strong></div>`).join('');
    const reduction=data.sensor.wrong-data.guarded.wrong;
    const extra=data.guarded.deferred-data.sensor.deferred;
    $('trade').textContent=reduction+' fewer wrong routes and '+extra+' extra feasible trips deferred compared with fresh sensors alone.';
    $('metrics').innerHTML='<table><thead><tr><th>Rule</th><th>Correct</th><th>Wrong</th><th>Deferred</th><th>Unavailable</th></tr></thead><tbody>'+
      Risk.policies.map((p,i)=>`<tr><td>${labels[i]}</td><td>${fmt(data[p].correct)}</td><td>${fmt(data[p].wrong)}</td><td>${fmt(data[p].deferred)}</td><td>${fmt(data[p].unreachable)}</td></tr>`).join('')+'</tbody></table>';
    if (!item) {
      $('record').innerHTML=`<h2>${result.snapshots} snapshots</h2><p>Only one lift varies per test. The others are either all working or all closed. Each rule gets exactly the same trip requests.</p>
        <div class="prompt"><span class="eyebrow">Look closer</span><p>Select a failure above to inspect the report, the independent sensor and the hidden test outcome.</p>
        <div class="actions"><button id="hidden">Show remaining errors</button></div></div>`;
      $('hidden').onclick=()=>{$('fault').value='hidden';draw();$('fault').focus();};
    } else {
      const fault=Faults.find(f=>f.id===id);
      $('record').innerHTML=`<h2>Liftline · ${item.verdict.guarded}</h2>
        <p>${item.verdict.reason}</p>
        ${fault.rows.map(([time,text,signal])=>`<div class="observation"><span class="eyebrow">${time} · Sensor ${signal??'absent'}</span><p>“${text}”</p></div>`).join('')}
        <div class="prompt"><div class="row"><span>Test label</span><strong>${fault.truth}</strong></div><p>Only the evaluator sees this label.</p></div>`;
    }
  }
  $('fault').onchange=draw;
  $('fault').value='all';
  draw();
})();
