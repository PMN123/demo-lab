// All display strings come from the bundled fictional fixtures, never a provider response.
(() => {
  const $ = id => document.getElementById(id);
  const {cases,names,lifts,network,stops} = Atlas;
  const symbols = {open:'✓',closed:'×',unknown:'?'};
  const colors = {open:'#90e3ba',closed:'#ffadab',unknown:'#ffda80'};
  let shift, evidence, before, baseline, selected, answer = null;

  function loadCase(key) {
    shift = cases[key];
    if ($('age').checked) {
      const [h,m]=shift.now.split(':').map(Number);
      const now=[h+Math.floor((m+30)/60),(m+30)%60].map(x=>String(x).padStart(2,'0')).join(':');
      shift={...shift,now};
    }
    evidence = Dispatch.resolve(shift,lifts);
    before = Engine.plan(network,evidence.states,shift.trips);
    baseline = Engine.busiest(before.ranking,shift.boardings);
    selected = before.ranking[0];
    answer = null;
    $('all').checked = false;
    render();
  }
  function choose(id) {
    if (answer) return;
    selected = before.ranking.find(c => c.id===id);
    render();
  }

  function drawMap(states) {
    const X = i => 68 + i * 99;
    const out = ['<svg viewBox="0 0 720 232" role="group" aria-label="Two lines connected by five lifts. Select an unclear lift to preview a call.">'];
    const sx = X(lifts.indexOf(selected.id)+1);
    out.push(`<rect x="${sx-42}" y="11" width="84" height="210" rx="15" fill="#edf5e5"/>`);
    for (const [i,id] of lifts.entries()) {
      const x = X(i+1), state = states[id];
      out.push(`<path d="M${x} 61V171" fill="none" stroke="${state==='open'?'#137456':state==='closed'?'#c86268':'#b09151'}"
        stroke-width="4.5" ${state!=='open'?'stroke-dasharray="6 6"':''}/>`);
    }
    for (const [line,y,color] of [['N',61,'#305cc6'],['S',171,'#ce5717']]) {
      out.push(`<rect x="4" y="${y-14}" width="28" height="28" rx="8" fill="${color}"/>
        <text x="18" y="${y+5}" class="line-id">${line}</text>
        <path d="M${X(0)} ${y}H${X(6)}" stroke="${color}" stroke-width="10" stroke-linecap="round"/>`);
      for (let i=0; i<7; i++) {
        out.push(`<circle cx="${X(i)}" cy="${y}" r="8" stroke="${color}" stroke-width="4" fill="white"/>
          <text x="${X(i)}" y="${line==='N'?37:205}">${stops[line+i]}</text>`);
      }
    }
    for (const [i,id] of lifts.entries()) {
      const x = X(i+1), state = states[id];
      const active = id === selected.id;
      const clickable = !answer && state==='unknown';
      out.push(`<g transform="translate(${x},116)" aria-label="${names[id]}, ${id}, ${state}"
        ${clickable?'class="tappable" role="button" tabindex="0" data-id="'+id+'" aria-pressed="'+active+'"':'role="img"'}>
        <rect x="-45" y="-42" width="90" height="84" fill="transparent"/>
        <rect class="hit" x="-33" y="-19" width="66" height="38" rx="10" fill="${colors[state]}" stroke="${active?'#152c27':'none'}" stroke-width="2.5"/>
        <text class="mini" x="-11" y="5">${id}</text><text class="symbol" x="15" y="7">${symbols[state]}</text>
        </g>`);
    }
    $('map').innerHTML = out.join('')+'</svg>';
    $('map').querySelectorAll('[data-id]').forEach(el => {
      el.onclick = () => choose(el.dataset.id);
      el.onkeydown = e => {
        if (e.key==='Enter'||e.key===' ') {
          e.preventDefault();
          choose(el.dataset.id);
          $('map').querySelector('[data-id="'+selected.id+'"]').focus();
        }
      };
    });
  }
  function drawDecision() {
    const {id,gain}=selected;
    const title = answer ? 'Call complete' : id===before.ranking[0].id ? 'Suggested first call' : 'Alternative call';
    const actual = answer==='closed'?0:gain;
    const count = selected.routes.filter((t,i) => t.eligible && !before.routes[i].eligible).length;
    const summary = answer==='closed'
      ? 'The lift stays unavailable. All other unclear transfers remain excluded.'
      : answer==='open'
      ? 'Only this lift changed. The map and trip times now include the confirmed transfer.'
      : `A working lift here brings ${count} trip group${count===1?'':'s'} within reach. A closed lift adds zero.`;
    $('decision').innerHTML = `<div class="eyebrow">${title} · ${id}</div>
      <h2>${names[id]} ${answer ? 'is '+answer : 'station'}</h2>
      <div class="line"><strong class="big">+${actual}</strong><span>riders within limit<br>${answer ? 'after the call' : 'if confirmed open'}</span></div>
      <p>${summary}</p><div class="prompt">
      <p>${answer?'One simulated call used.':'Simulate the reply from station staff'}</p>
      <div class="actions">${answer ? '<button id="reset">Replay shift ↻</button>' :
        '<button id="yes">It’s open</button><button class="secondary" id="no">It’s closed</button>'}</div></div>`;
    if (answer) $('reset').onclick = () => {
      answer=null; selected=before.ranking[0]; render(); $('yes').focus();
    };
    else for (const [key,state] of [['yes','open'],['no','closed']]) {
      $(key).onclick = () => { answer=state; render(); $('reset').focus(); };
    }
  }
  function stop(id) {
    return `<span class="routepairs"><span class="route ${id[0]}">${id[0]}</span>${stops[id]}</span>`;
  }
  function drawTrips() {
    const fmt = t => t.path ? t.path.minutes+'m' : '—';
    const rows = selected.routes.map((alt,i) => {
      const base = before.routes[i], after=answer==='closed'?base:alt;
      const newTrip = alt.eligible && !base.eligible;
      if (!newTrip && !$('all').checked) return '';
      return `<tr><td>${stop(alt.from)}<span class="arrow"> → </span>${stop(alt.to)}</td>
        <td>${alt.riders}</td><td>${alt.limit}m</td><td>${fmt(base)}</td>
        <td class="${after.eligible?'better':''}">${fmt(after)} ${after.eligible?'✓':'–'}</td></tr>`;
    });
    $('triptable').innerHTML = `<table><thead><tr><th>From → to</th><th>Riders</th><th>Limit</th><th>Before</th><th>${answer?'After':'If open'}</th></tr></thead>
    <tbody>${rows.join('')}</tbody></table>
    <p class="footnote">${$('all').checked?'All trip requests.':'Groups that benefit from '+names[selected.id]+' to meet their limits.'} ✓ Within limit. Each line segment takes 4 min, each lift 2 min.</p>`;
  }
  function drawComparison() {
    $('compare').innerHTML = `<p>Extra riders if open, one lift at a time.</p>`+
      before.ranking.map(c => `<button class="choice" data-id="${c.id}" aria-pressed="${c.id===selected.id}" ${answer?'disabled':''}>
        <span class="mono">${c.id}</span><span>${names[c.id]}<small>${shift.boardings[c.id]} boardings</small></span>
        ${c===baseline?'<span class="callout">Busiest</span>':''}<strong>+${c.gain}</strong></button>`).join('')+
      `<p>${before.ranking[0]===baseline?'Both strategies choose '+names[baseline.id]+'.':
        'Checking '+names[before.ranking[0].id]+' could cover '+(before.ranking[0].gain-baseline.gain)+' more riders than checking '+names[baseline.id]+', the busiest option.'}
        Gains can overlap. Don’t add them.</p>`;
    $('compare').querySelectorAll('button').forEach(b => {
      b.onclick = () => {choose(b.dataset.id); $('compare').querySelector('[aria-pressed=true]').focus({preventScroll:true});};
    });
  }
  function trial() {
    const text=$('text').value.trim();
    const asset=selected.id;
    const note={id:'preview',text,time:shift.now,asset,signal:$('signal').value||null};
    const scenario={...shift,notes:[...shift.notes,note]};
    const {states,audit}=Dispatch.resolve(scenario,lifts);
    const {covered,ranking}=Engine.plan(network,states,shift.trips);
    const next=ranking[0]?.gain ? 'Next call if used: '+names[ranking[0].id]+'.' : 'No beneficial call identified.';
    $('preview').textContent=names[asset]+' · '+shift.now+' · Classifier: '+Dispatch.predict(text)
      +' · Decision: '+states[asset]+'. '+audit[asset].reason+'. '+covered+' riders within limit. '+next;
  }
  $('text').oninput=trial;
  $('signal').onchange=trial;
  $('example').onclick=()=>{
    $('text').value='Test ride passed. Open to riders on both levels.';
    $('signal').value='open';
    trial();
  };
  $('jump').onclick=()=>{
    $('try').open=true;
    $('text').focus();
    $('try').scrollIntoView({block:'center'});
  };
  function render() {
    const {id}=selected, rec=evidence.audit[id], note=rec.history[0];
    const states = answer?{...evidence.states,[id]:answer}:evidence.states;
    const total=shift.trips.reduce((s,t)=>s+t.riders,0);
    const current=Engine.route(network,states,shift.trips).covered;
    $('shift').textContent='Port Alder · '+shift.now+' · '+shift.title;
    $('metric').innerHTML=`<strong>${current}</strong><span> / ${total}</span><meter value="${current}" max="${total}" aria-label="Riders within limit"></meter><p>Riders within limit</p>`;
    drawMap(states);
    $('dispatch').innerHTML=`<div class="readout"><strong>${names[id]} · ${id}</strong>
      <span class="pill">${note.time} LOG</span><span>${rec.reason}</span></div>
      <p>“${rec.history.filter(n=>n.time===note.time).map(n=>n.text).join('” / “')}”</p>`;
    $('try').hidden=$('jump').hidden=Boolean(answer);
    if (!answer) trial();
    drawDecision();
    drawTrips();
    drawComparison();
    $('audit').innerHTML='<table><thead><tr><th>Lift</th><th>Time</th><th>Report</th><th>Model</th><th>Sensor</th><th>Initial decision</th></tr></thead><tbody>'+
      shift.notes.map(n => {
        const entry=evidence.audit[n.asset];
        return `<tr><td>${n.asset}</td><td>${n.time}</td><td>${n.text}</td><td>${Dispatch.predict(n.text)}</td><td>${n.signal??'—'}</td>
        <td>${entry.history[0].time===n.time?entry.state+' · '+entry.reason:'Superseded'}</td></tr>`;
      }).join('')+'</tbody></table>';
  }
  $('scenario').innerHTML=Object.entries(cases).map(([key,s])=>`<option value="${key}">${s.title}</option>`).join('');
  $('scenario').onchange=e=>{ $('age').checked=false; loadCase(e.target.value); };
  $('age').onchange=()=>loadCase($('scenario').value);
  $('all').onchange=drawTrips;
  $('scenario').value='rush';
  $('age').checked=false;
  loadCase('rush');
})();
