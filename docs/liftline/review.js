'use strict';
(()=>{
  const $=id=>document.getElementById(id);
  const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const tags={O:'Service reported',X:'Outage reported',U:'Unclear'};
  const pill=(status,stale)=>`<span class="statusTag ${status}">${stale?'Expired':tags[status]}</span>`;
  let shift,receipt,labels,caseIndex,selected,started,checks=[],message='',elapsed=0,generation=0;
  let opening=false,enterReply=false,selectedSet=null;
  const minute=()=>Math.max(elapsed,Math.floor((Date.now()-started)/60000));
  const view=()=>Desk.inspect(shift,labels,checks,elapsed);
  function selectFirst(){
    const v=view();
    selected=v.next||v.held[0]||Desk.ids.find(id=>v.states[id]==='unknown')||'E1';
    enterReply=false;selectedSet=null;
  }
  function clock() {
    if(!shift)return;
    const next=minute();
    if(next!==elapsed){
      const prev=view().states;
      elapsed=next;
      const now=view().states;
      const expired=Desk.ids.filter(id=>prev[id]!==now[id]);
      if(expired.length)message='Staff checks expired for '+expired.join(', ')+'. Recheck before including these lifts.';
      render();
      pair.tick();
    }
  }
  function clear() {
    pair.reset();
    checks=[];message='';selectFirst();render();
  }
  async function load(s,rec,index,keep=false) {
    const ticket=++generation;
    opening=true;
    try{
      Desk.check(s);
      const read=rec?await Desk.receipt(s,rec):null;
      if(ticket!==generation)return;
      pair.reset();
      shift=s;receipt=rec;labels=read;caseIndex=index;
      message='';
      if(!keep){started=Date.now();elapsed=0;checks=[];}
      else{
        elapsed=minute();
        // Dropping just simulated rows could resurrect earlier manual confirmations.
        if(checks.some(c=>c.source==='drill')){
          checks=[];
          message='Started fresh. All checks cleared because this exercise included simulated answers.';
        }
      }
      selectFirst();render();
    } finally {if(ticket===generation)opening=false;}
  }
  const reason=code=>({
    'beyond-network':'Even the best path with all lifts open misses the limit or has no connection.',
    'blocked':'A closed or unresolved lift blocks the remaining options.',
    'checks-needed':'Additional checks are needed.'
  })[code]||'No verified path.';
  function explain(v,route,i) {
    let detail;
    if(route.eligible){
      detail=route.path.nodes.map(esc).join(' → ')+' · '+(route.path.lifts.join(' + ')||'No lift required');
    }else{
      const singles=v.options.filter(o=>o.routes[i].eligible).map(o=>o.id);
      const linked=v.combinations.filter(c=>c.groups.includes(route.id)).map(c=>c.ids.join(' + '));
      const alternatives=[...singles,...linked];
      detail=alternatives.length?'Hold. Verify '+alternatives.join(' or ')+'.':'Hold. '+reason(v.reasons[i]);
    }
    return '<div class="tripDetail">'+esc(route.id)+' · '+detail+'</div>';
  }
  function showLinks(v){
    $('joint').hidden=!v.combinations.length;
    $('jointSets').innerHTML=v.combinations.map((c,i)=>
      `<button type="button" data-set="${i}" aria-label="Inspect ${c.ids.join(' and ')} for ${c.gain} riders">
        <span>${c.ids.map(id=>'<b>'+id+'</b>').join(' + ')}</span>
        <strong>+${c.gain} riders</strong>
        <small>${c.groups.map(esc).join(', ')} ↗</small>
      </button>`).join('');
    $('jointSets').querySelectorAll('button').forEach(b=>b.onclick=()=>{
      const chosen=v.combinations[+b.dataset.set];
      selectedSet=chosen.ids.join();selected=chosen.ids[0];message='';enterReply=false;render();
      $('focus').focus();
    });
  }
  function render() {
    const v=view();
    const idx=+selected[1]-1;
    const recommended=v.next;
    const pinned=v.combinations.find(c=>c.ids.join()===selectedSet);
    const linked=pinned||v.combinations.find(c=>c.ids.includes(selected));
    const paused=v.held.includes(selected);
    const current=v.ranking.find(o=>o.id===selected);
    const state=v.states[selected];
    const reader=receipt?receipt.model==='nemotron-3.5-bolt:e4b'?'Nemotron Bolt':'Token Factory · Super VL':'Rules';
    const mode=caseIndex===null?'Local exercise':typeof caseIndex==='string'?'Practice':('Drill '+String(caseIndex+1).padStart(2,'0'));
    $('site').textContent=mode+' · '+shift.title;
    $('source').textContent=reader+(receipt?(caseIndex===null||receipt.source==='Nebius Token Factory'?' · Imported result, source unverified':' · Saved local result'):' · No inference attached');
    $('notice').textContent=message;
    $('shift').value=caseIndex===null?'file':String(caseIndex);
    const pending=[...new Set([...v.options.map(o=>o.id),...v.combinations.flatMap(c=>c.ids)])];
    $('queueHint').textContent=v.options.length?'Single checks · counts overlap':v.combinations.length?'No single check helps alone.':'No additional checks ranked.';
    const order=[...pending,...Desk.ids.filter(id=>!pending.includes(id))];
    $('list').innerHTML=order.map(id=>{
      const i=+id[1]-1;
      const step=v.ranking.find(c=>c.id===id);
      return `<button type="button" aria-pressed="${selected===id}" data-lift="${id}">
        <span class="code">${id}</span><span class="asset">${esc(shift.names[id])}
        <small>${v.held.includes(id)?'Held · reply needed':v.states[id]==='unknown'?(v.age[i]>30?'Report expired':tags[v.effective[i]]):'Staff verified '+v.states[id]}</small></span>
        <span class="delta">${v.held.includes(id)?'…':step?'+'+step.gain:v.states[id]==='open'?'✓':'×'}</span></button>`;
    }).join('');
    $('list').querySelectorAll('button').forEach(b=>b.onclick=()=>{
      const keyboard=b.matches(':focus-visible');
      selected=b.dataset.lift;message='';enterReply=false;selectedSet=null;render();
      if(keyboard)$('list').querySelector('[aria-pressed=true]').focus({preventScroll:true});
    });
    const banner=paused?'Hold for a fresh reply':state!=='unknown'?'Staff verified '+state:
      recommended===selected?(v.options.length?'Check first':'Start linked checks'):
      current?.gain?'Alternative call':linked?'Linked check':'No new timely trips';
    const comparator=v.baseline[0]?.id;
    const note=paused?'Unresolved. A fresh staff reply is required.':
      state!=='unknown'?'Staff check overrides the report until minute '+v.expires[selected]+'.':
      v.age[idx]>30?'Expired. Wording ignored for ranking.':
      comparator&&comparator!==recommended?'Rules rank '+esc(shift.names[comparator])+' first.':
      v.effective[idx]==='U'?'Unclear. Only a staff check can confirm access.':'';
    const linkedOnly=pinned||(linked&&!current?.gain);
    const impact=paused?'Held':linkedOnly?'+'+linked.gain:current?'+'+current.gain:v.covered;
    const explanation=paused?'Excluded from automatic checks.':linkedOnly?
      'riders if <b>'+linked.ids.join(' + ')+'</b><br>are all verified open':
      current?'more riders within limit<br>if verified open':'riders within limit<br>after staff checks';
    $('focus').innerHTML=`<div class="row"><span class="eyebrow">${banner} · ${selected}</span>
      ${pill(v.effective[idx],v.age[idx]>30)}</div>
      <h2>${esc(shift.names[selected])}</h2>
      <blockquote>“${esc(shift.rows[idx].lines[0])}”</blockquote>
      <div class="aside">R${idx+1} · ${v.age[idx]} min old${note?' · '+note:''}</div>
      <div class="line"><strong class="big">${impact}</strong><span>${explanation}</span></div>`;
    const asking=state==='unknown'&&(!paused||enterReply);
    $('actions').hidden=!asking;
    $('done').hidden=asking;
    $('withdraw').hidden=paused;
    $('retry').hidden=!paused;
    $('reveal').hidden=!Number.isInteger(caseIndex);
    const planned=pair.audit(elapsed)?.next;
    $('next').hidden=!recommended&&!planned;
    $('next').textContent=planned?'Continue two calls →':'Review next report →';
    $('question').textContent='Ask staff whether '+selected+' is carrying regular passengers now.';
    $('covered').textContent=v.covered+' / '+v.total+' riders';
    $('impactnote').textContent=current&&!paused?'Preview adds only '+selected+'. Expand a group to see why it is on hold.':'Expand a group for the confirmed path or the reason it is held.';
    showLinks(v);
    $('elapsed').textContent='Minute '+elapsed+' · Staff checks expire after 30 minutes.';
    const preview=paused?null:current;
    $('journeys').innerHTML=`<table><thead><tr><th>Trip group</th><th>Riders</th><th>Limit</th><th>Now</th>${preview?'<th>If open</th>':''}</tr></thead><tbody>`+
      v.routes.map((route,i)=>{
        const candidate=preview?.routes[i];
        const fmt=t=>t.path?(t.path.minutes+'m'+(t.eligible?' ✓':' ×')):'—';
        return `<tr class="${!route.eligible&&candidate?.eligible?'addition':''}"><td><details><summary>${esc(route.from)} → ${esc(route.to)}</summary>${explain(v,route,i)}</details></td>
          <td>${route.riders}</td><td>${route.limit}m</td><td>${fmt(route)}</td>${candidate?'<td>'+fmt(candidate)+'</td>':''}</tr>`;
      }).join('')+'</tbody></table>';
    $('record').textContent=checks.length?checks.map(c=>c.id+' '+c.answer+' at +'+c.at+'m'+(c.source==='drill'?' (simulated)':'')).join(' · '):
      'No checks yet. ✓ Within limit. × Over limit. — No confirmed path.';
    $('reset').disabled=!checks.length;
  }
  function confirm(answer,source) {
    clock();
    if(opening||!shift||(view().states[selected]!=='unknown'&&answer!=='unresolved'))return;
    pair.reset();
    enterReply=false;selectedSet=null;
    const before=view().covered;
    checks.push({id:selected,answer,at:elapsed,source});
    const change=view().covered-before;
    message=(source==='drill'?'Simulated reply':'Recorded staff check')+' · '+shift.names[selected]+' '+answer+' · '+(change>=0?'+':'')+change+' riders within limit';
    render();
    $('saveTop').focus({preventScroll:true});
  }
  function download(filename,result,plain=false) {
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([plain?result:JSON.stringify(result,null,2)+'\n'],{type:plain?'text/plain':'application/json'}));
    link.download=filename;link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),5000);
  }
  function save(plain=false) {
    clock();
    if(!shift||opening)return;
    const out=Desk.handoff(shift,labels,checks,elapsed,receipt?.model||'rules');
    out.createdAt=new Date().toISOString();
    out.reportOrigin=caseIndex===null?'user supplied, unverified':receipt?.source==='Nebius Token Factory'?'synthetic exercise, imported reader unverified':'synthetic exercise';
    out.originVerified=false;
    out.receiptDigest=receipt?.sha256||null;
    out.requestBodyDigest=receipt?.bodyHash||null;
    out.inputs=shift;
    const plan=pair.audit(elapsed);
    if(plan){
      out.twoCalls=plan;
      out.unbudgetedNext=out.nextCheck;
      out.nextCheck=plan.next;
    }
    if(plain){
      const body=[
        out.title,'Exercise recorded '+out.createdAt+' · minute '+elapsed,out.scope,'',
        out.withinLimit+' of '+out.requested+' riders within time limits.',
        ...(plan?['Two-call plan · '+plan.phase+' · '+plan.calls.length+' calls used · '+(plan.policy.mode==='any'?'any replies':'at most one wrong report'),
          'Initial plan · '+(plan.policy.first||'hold')+' · if open '+(plan.policy.ifOpen||'stop')+
          ' · if closed '+(plan.policy.ifClosed||'stop')+' · if no reply '+(plan.policy.ifUnresolved||'stop'),
          'Forecast only · worst gap '+plan.policy.worstMiss+' across '+plan.policy.worlds+' binary patterns.']:[]),
        ...(plan&&!plan.integrity.withinObservedAssumptions?
          ['Original forecast no longer applies · '+plan.integrity.reasons.join(', ')]:[]),
        'Next verification · '+(out.nextCheck?out.nextCheck+' '+shift.names[out.nextCheck]:plan?'None in this plan':'No further check ranked'),
        'Report reader · '+out.reportReader+' · '+out.reportOrigin,'',
        out.containsSimulation?'SIMULATED REPLIES INCLUDED':'Exercise only. Check all replies independently.',
        'STAFF CHECKS · elapsed minutes from start',
        ...checks.map(c=>'+'+c.at+'m · '+c.id+' '+shift.names[c.id]+' · '+c.answer+' ('+c.source+')'),
        'ACTIVE STATUS · checks expire after 30 minutes',
        ...out.evidence.map(e=>e.asset+' '+e.name+' · '+(e.heldForReview?'HELD · unresolved':e.staffState)+(e.expiresAtMinute?' · expires at +'+e.expiresAtMinute+'m':'')),
        ...out.conditionalSets.map(s=>'Conditional only · '+s.ids.join(' + ')+' together · '+s.gain+' riders · '+s.groups.join(', ')),
        '', 'TRIP GROUPS · staff checks only',
        ...out.groups.map(g=>g.id+' · '+g.riders+' riders · '+g.from+' to '+g.to+' · '+(g.withinLimit?g.minutes+'m via '+g.path.join(' → '):'Hold. '+reason(g.reason)+' Limit '+g.limit+'m.')),
        '', 'Independent planning exercise. Recheck before using any information.'];
      download('liftline-shift.txt',body.join('\n')+'\n',true);
    } else download('liftline-handoff.json',out);
  }
  function results() {
    const x=Kit.results,alt=Kit.alternate;
    const entries=[['Local Bolt',x.summary.reader.gained],['Text rules',x.summary.rule.gained],
      ['Expanded rules',alt.primary.gained],['Largest gain',x.summary.gain.gained]];
    $('bench').innerHTML=entries.map(([name,gained])=>`<div class="barline"><span>${name}</span>
      <progress aria-label="${name} additional riders" value="${gained}" max="${x.summary.oracle.gained}"></progress><strong>${gained}</strong></div>`).join('');
    $('limits').textContent='Additional riders within limit after one call per shift. Knowing every reply in advance would yield '+x.summary.oracle.gained+
      '. Bolt reached more riders than the text rules in '+x.paired.better+' shifts, tied in '+x.paired.equal+' and reached fewer in '+x.paired.worse+'. These are fictional outcomes from a local model. Hosted inference is unverified.';
    $('trials').innerHTML='<table><thead><tr><th>Shift</th><th>Bolt</th><th>Text rules</th><th>Expanded</th><th>Largest gain</th><th>Best possible</th></tr></thead><tbody>'+
      x.trials.map((t,i)=>`<tr class="${t.reader.gain<t.rule.gain?'loss':''}"><td><button class="plain" data-trial="${i}">${t.id} ↗</button></td>`+
        [t.reader,t.rule,alt.primary.tests[i],t.gain,t.oracle].map(c=>`<td>${c.id} +${c.gain}</td>`).join('')+'</tr>').join('')+'</tbody></table>';
    const changes=[['flipMill',4,'E5'],['flipUnion',0,'E2']];
    function stress(){
      const totals={reader:x.summary.reader.gained,rule:x.summary.rule.gained};
      for(const [control,i,id] of changes){
        if(!$(control).checked)continue;
        const potential=Desk.inspect(Kit.shifts[i].shift).ranking.find(o=>o.id===id).gain;
        const works=Kit.outcomes[i].working[+id[1]-1];
        for(const m of Object.keys(totals))if(x.trials[i][m].id===id)totals[m]+=works?-potential:potential;
      }
      const delta=totals.reader-totals.rule;
      $('pivot').textContent='Bolt '+totals.reader+' · Rules '+totals.rule+' · '+(delta===0?'Tied':(delta>0?'Bolt leads':'Rules lead')+' by '+Math.abs(delta));
    }
    for(const [control] of changes)$(control).onchange=stress;
    stress();
    $('trials').querySelectorAll('button').forEach(b=>b.onclick=()=>{switchCase(+b.dataset.trial);window.scrollTo(0,0);});
  }
  async function importBatch(pack){
    const report=await Batch.compare(Kit,pack);
    $('comparisonSummary').textContent='Super VL · '+report.correct+' of 60 report codes correct · '+
      report.falseOpen+' incorrect service indications · +'+report.gained+' riders across 12 synthetic shifts. '+
      'Compared with rules, '+report.better+' wins, '+report.worse+' losses and '+(12-report.better-report.worse)+' ties.';
    $('comparisonRows').innerHTML='<table><thead><tr><th>Review result</th><th>Imported</th><th>Text rules</th><th>Local Bolt</th></tr></thead><tbody>'+
      report.rows.map((r,i)=>`<tr class="${r.gain<r.rule?'loss':''}"><td><button class="plain" data-batch="${i}">${r.shift} ↗</button></td>
        <td>${r.asset} +${r.gain}</td><td>+${r.rule}</td><td>+${r.local}</td></tr>`).join('')+'</tbody></table>';
    $('comparisonRows').querySelectorAll('button').forEach(b=>b.onclick=async()=>{
      const i=+b.dataset.batch;
      await load(Kit.shifts[i].shift,pack.receipts[i],i);
      window.scrollTo(0,0);
    });
    $('comparison').hidden=false;
  }
  $('forget').onclick=()=>{
    $('comparison').hidden=true;
    $('comparisonRows').replaceChildren();
    $('comparisonSummary').textContent='';
    if(receipt?.source==='Nebius Token Factory'&&caseIndex!==null)switchCase(4);
  };
  function switchCase(i){
    const item=Kit.shifts[i];
    load(item.shift,item.receipt,i).catch(()=>{$('notice').textContent='Invalid saved result. Review the shift file.';});
  }
  function showStudy(){
    const {networks,summary,priorExercises}=Kit.study;
    $('studyRows').innerHTML='<table><thead><tr><th>Open a network</th><th>Queue twice</th><th>Best fixed pair</th><th>Adaptive calls</th></tr></thead><tbody>'+
      networks.map((s,i)=>`<tr><td><button class="plain" data-network="${i}">${esc(s.name.split(' · ')[0])} ↗</button></td>
        <td>${s.queue}</td><td>${s.fixed}</td><td>${s.adaptive}</td></tr>`).join('')+
      `<tr><th>Sum of maxima</th><th>${summary.queue}</th><th>${summary.fixed}</th><th>${summary.adaptive}</th></tr></tbody></table>`;
    $('studyText').textContent='The adaptive plan tied the best fixed pair on each worst case. Across '+summary.answers+
      ' individual reply patterns it beat the queue '+summary.better+' times, tied '+summary.equal+' and lost '+summary.worse+'. All patterns count equally here. Their real frequencies are unknown.';
    const m=priorExercises.summary;
    $('twoLocal').textContent='In a separate replay of the earlier 12 shifts, allowing one wrong report gave text rules '+m.rules.gain+
      ' extra rider slots and local Bolt '+m.bolt.gain+'. Considering every reply gave '+m.unrestricted.gain+
      '. This follow-up used known cases. It does not measure a hosted model.';
    $('studyRows').querySelectorAll('button').forEach(b=>b.onclick=()=>startNetwork('network-'+b.dataset.network));
    $('examplePair').onclick=()=>startNetwork('pier');
  }
  async function startNetwork(index){
    if(index==='pier')await pier();
    else await load(Kit.networks[Number(index.slice(8))],null,index);
    window.scrollTo(0,0);
    pair.open();
  }
  $('shift').innerHTML=Kit.shifts.map(({shift},i)=>`<option value="${i}">${esc(shift.title.split(' · ').slice(1).reverse().join(' / '))}</option>`).join('')+'<option value="links">Two lifts / Harbor Steps</option><option value="pier">Two calls / Pier Nine</option>'+
    Kit.networks.map((s,i)=>`<option value="network-${i}">${esc(s.title.split(' · ')[0])}</option>`).join('')+
    '<option disabled value="file">Imported shift</option>';
  const pier=()=>load(Kit.pier,null,'pier');
  $('shift').onchange=async e=>{
    const value=e.target.value;
    if(value==='pier'||value.startsWith('network-'))await startNetwork(value);
    else if(value==='links')await load(Kit.interchange,null,'links');
    else switchCase(+value);
  };
  $('files').onclick=()=>{$('error').textContent='';$('importer').showModal();};
  $('dismiss').onclick=()=>$('importer').close();
  $('inspectRequest').onclick=async()=>{
    if(!shift||opening)return;
    const current=shift;
    const data=Desk.payload(current.rows);
    const source=JSON.stringify(data);
    const digest=await Desk.digest(current.rows,true);
    if(current!==shift||!$('importer').open)return;
    $('requestModel').textContent=data.model;
    $('requestBody').textContent=source;
    $('requestHash').textContent=digest;
    $('contract').showModal();
  };
  $('back').onclick=()=>$('contract').close();
  $('template').onclick=()=>{if(shift&&!opening)download('shift.json',{...shift,ages:shift.ages.map(n=>Math.min(1440,n+minute()))});};
  for(const which of ['upload','proof','batch']) $(which).onchange=async e=>{
    const file=e.target.files[0];
    e.target.value='';
    if(!file)return;
    try{
      if(file.size>220000)throw Error('File too large. Use a small shift or receipt JSON.');
      const obj=Desk.decode(await file.text());
      if(!obj||typeof obj!=='object'||Array.isArray(obj))throw Error('A JSON object is required.');
      if(which==='upload')await load(obj,null,null);
      else if(which==='proof'){
        const savedDrill=Number.isInteger(caseIndex)&&shift===Kit.shifts[caseIndex].shift;
        const linked=savedDrill&&obj.source==='Nebius Token Factory'?caseIndex:null;
        await load(shift,obj,linked,true);
      }
      else await importBatch(obj);
      $('importer').close();
      if(which==='batch')$('comparison').scrollIntoView();
    }catch(err){$('error').textContent=err instanceof SyntaxError?'Invalid JSON file.':err.message;}
  };
  $('reset').onclick=clear;
  $('reveal').onclick=()=>{if(Number.isInteger(caseIndex))confirm(Kit.outcomes[caseIndex].working[+selected[1]-1]?'open':'closed','drill');};
  $('open').onclick=()=>confirm('open','manual');
  $('closed').onclick=()=>confirm('closed','manual');
  $('withdraw').onclick=$('unresolved').onclick=()=>confirm('unresolved','manual');
  $('retry').onclick=()=>{enterReply=true;render();$('open').focus({preventScroll:true});};
  $('advance').onclick=()=>{
    if(opening||!shift)return;
    started-=31*60000;
    message='Advanced 31 exercise minutes. Expired reports carry no ranking signal.';
    clock();
  };
  $('next').onclick=()=>{
    clock();
    if(pair.audit(elapsed)?.next){pair.open();return;}
    selectFirst();message='';render();
  };
  $('save').onclick=$('saveTop').onclick=()=>save();
  $('brief').onclick=()=>save(true);
  $('edit').onclick=()=>{
    clock();
    if(!shift||opening)return;
    $('invalid').textContent='';
    $('inputs').innerHTML=shift.rows.map((r,i)=>`<section><div class="row"><label for="note${i}">${r.target} · ${esc(shift.names[r.target])}</label>
      <label class="agefield">Age <input type="number" min="0" max="1440" id="minutes${i}" value="${Math.min(1440,shift.ages[i]+elapsed)}"> min</label></div>
      <textarea id="note${i}" rows="2" maxlength="200" spellcheck="false" autocomplete="off">${esc(r.lines[0])}</textarea></section>`).join('');
    $('editor').showModal();
  };
  $('cancel').onclick=()=>$('editor').close();
  $('apply').onclick=async()=>{
    const edited=structuredClone(shift);
    edited.rows.forEach((r,i)=>{
      edited.ages[i]=$('minutes'+i).valueAsNumber;
      r.lines=[$('note'+i).value.trim().replace(/\s+/g,' ')];
    });
    try {
      await load(edited,null,null);
      $('editor').close();
      $('notice').textContent='Using rules on edited reports. Export the shift file to run a local reader.';
    }catch(err){$('invalid').textContent=err.message;}
  };
  const pair=TwoDesk.mount({
    clock,clear,pier,save,download,available:()=>Boolean(shift)&&!opening,
    read:()=>({shift,view:view(),minute:elapsed,reader:$('source').textContent,
      checks,hasChecks:checks.length>0,isPier:caseIndex==='pier',drill:Number.isInteger(caseIndex)}),
    reveal:id=>Kit.outcomes[caseIndex].working[+id[1]-1]?'open':'closed',
    add:record=>{
      selected=record.id;enterReply=false;selectedSet=null;
      checks.push(record);
      const guided=pair.audit(elapsed);
      message=(record.source==='drill'?'Simulated reply':'Two-call plan')+' · '+shift.names[selected]+' '+record.answer+
        (guided?.next?'. Open Two calls for the second check.':'. Two-call plan complete.');
      render();
    }
  });
  results();showStudy();
  if(location.hash==='#two')pier().then(pair.open);
  else switchCase(4);
  document.addEventListener('visibilitychange',clock);
  setInterval(clock,15000);
})();
