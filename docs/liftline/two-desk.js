'use strict';
// The modal shares the main desk's clock and real check history. The optimizer
// sees reports, the graph and prior checks. Drill answers are read on click only.
const TwoDesk=(()=>{
  const $=id=>document.getElementById(id);
  const text=(id,value)=>{$(id).textContent=value;};
  const label=(s,id)=>id?id+' · '+s.names[id]:'No useful check';
  const branchKeys={open:'ifOpen',closed:'ifClosed',unresolved:'ifUnresolved'};
  const names={open:'Open',closed:'Closed',unresolved:'No reply'};
  function mount(host){
    const modal=$('planner');
    let round=null,ready=false;
    const reset=()=>{round=null;ready=false;};
    function begin(mode='any'){
      const s=host.read();
      round=Round.begin(s.shift,s.view,mode,s.minute);
      $('pairMode').value=mode;
      $('pairData').open=false;
      ready=false;
      showAnalysis();
    }
    function open(){
      host.clock();
      if(!host.available())return;
      if(!round)begin();
      paint();
      if(!modal.open)modal.showModal();
      $('pairHeading').focus({preventScroll:true});
      modal.scrollTop=0;
    }
    function showAnalysis(){
      const p=round.policy;
      const choices=[['Current queue',p.queue],['Best fixed pair',p.fixed],['Adaptive calls',p]];
      const ceiling=Math.max(1,...choices.map(([,s])=>s.worstMiss));
      // Only numeric scores and application-owned labels enter this template.
      $('gapChart').innerHTML=choices.map(([title,s])=>
        `<div><span>${title}</span><progress aria-label="${title} maximum missed riders" value="${s.worstMiss}" max="${ceiling}"></progress><b>${s.worstMiss}</b></div>`
      ).join('');
      text('gapScope',p.policies+' plans tested over '+p.worlds+' of '+p.allWorlds+' possible reply patterns.'+
        (p.mode==='one'?' With all patterns included, this plan could miss '+p.allWorstMiss+' riders.':'')+
        ' No probabilities assumed.');
      text('patternTitle','Inspect all '+p.allWorlds+' reply patterns');
      const order=[...p.outcomes].sort((a,b)=>Number(b.included)-Number(a.included)||
        b.adaptive.miss-a.adaptive.miss||b.queue.miss-a.queue.miss);
      $('pairTable').innerHTML='<table><thead><tr><th>Working unknowns</th><th>In scope</th><th>Queue</th><th>Fixed</th><th>Adaptive</th><th>Ideal</th></tr></thead><tbody>'+
        order.map(w=>`<tr><td>${w.working.join(' + ')||'None'}</td><td>${w.included?'Yes':'No'}</td>
          <td>${w.queue.covered}</td><td>${w.fixed.covered}</td><td>${w.adaptive.covered}</td><td>${w.oracle}</td></tr>`).join('')+'</tbody></table>';
    }
    function tree(s,expired){
      const p=round.policy;
      const box=$('pairBranches');
      box.replaceChildren();
      text('treeLabel',expired?'Expired plan · historical only':round.steps.length?'Original plan · recorded branch marked':'Plan before the first reply');
      text('pairStart',p.first?(round.steps.length?'First call · ':'Start with ')+label(s.shift,p.first):'No gain within two checks');
      if(!p.first){
        text('pairHistory','No unverified set of one or two lifts can improve coverage. Check the trip details and escalate if a longer chain is needed.');
        return;
      }
      const totals={open:p.ifAllChosenOpen,closed:p.ifFirstClosedSecondOpen,unresolved:p.ifFirstHeldSecondOpen};
      for(const [answer,key] of Object.entries(branchKeys)){
        const active=round.steps[0]?.answer===answer;
        const row=document.createElement('div');
        row.className='branch'+(active?' taken':'');
        const marker=document.createElement('span');
        marker.textContent=(active?'✓ ':'')+names[answer];
        const body=document.createElement('div');
        const title=document.createElement('b');
        title.textContent=label(s.shift,p[key]);
        const info=document.createElement('small');
        const chosen=active&&round.steps.length===2;
        const sub=p[key]?totals[answer]+' covered if confirmed open':'Stop after first check';
        info.textContent=chosen?'Second reply · '+names[round.steps[1].answer]:sub;
        body.append(title,info);
        row.append(marker,body);
        box.append(row);
      }
      const details=round.steps.map(c=>c.id+' '+names[c.answer]+(c.source==='drill'?' (simulated)':'')).join(' → ');
      text('pairHistory',details||'No answer keeps the lift on hold. The fallback considers every remaining reply.');
    }
    function paint(){
      if(!round)return;
      const s=host.read(),p=round.policy;
      const {next,phase}=Round.status(round,s.minute);
      const expired=phase==='expired',pending=phase==='second'&&!ready;
      const asking=Boolean(next)&&!pending;
      const total=s.view.total,covered=s.view.covered;
      text('pairContext',s.shift.title+' · '+s.reader);
      text('pairHeading',({first:'Two calls left',second:'One call left',done:'Checks recorded',expired:'Plan expired','no-gain':'No useful pair'})[phase]);
      text('pairStage',({first:'Call 1 of 2',second:'Call 2 of 2',done:'Shift handoff',expired:'Recheck required','no-gain':'Hold'})[phase]);
      text('pairMinute','Minute '+s.minute);
      $('pairMode').disabled=Boolean(round.steps.length)||expired;
      $('usePier').hidden=s.isPier||s.hasChecks;
      text('assumptions',p.mode==='one'?
        'At most one fresh service or outage report may be wrong. Unclear and expired reports are unrestricted. More errors can break the bound.':
        'Every unverified lift could be open or closed. The plan limits how many riders a poor call order could leave behind.');
      const issue=Round.integrity(round,s.minute);
      const reasons={
        'multiple-conflicts':'Both replies conflict with fresh reports. The one-error bound no longer applies.',
        unanswered:'A call went unanswered. The binary comparison below no longer covers this branch.',
        expired:'This plan has expired. Its original comparison is shown for reference.'
      };
      $('pairWarning').hidden=!issue.reasons.length;
      text('pairWarning',issue.reasons.map(k=>reasons[k]).join(' '));
      const i=next?+next[1]-1:-1;
      text('pairCall',next?s.shift.names[next]:expired?'Rebuild before calling':phase==='no-gain'?'No gain within budget':'Review the handoff');
      text('pairId',next?next+' · '+(s.view.age[i]>30?'Expired report':({O:'Service reported',X:'Outage reported',U:'Unclear report'})[s.view.effective[i]])+' · '+s.view.age[i]+' min old':
        round.steps.length+' of 2 calls used');
      $('pairQuote').hidden=!next;
      text('pairQuote',next?'“'+s.shift.rows[i].lines[0]+'”':'');
      const step=s.view.ranking.find(r=>r.id===next);
      const previous=round.steps.at(-1);
      const prefix=previous?(previous.source==='drill'?'Simulated · ':'')+previous.id+' · '+names[previous.answer]+'. ':'';
      text('pairEvidence',next?'Ask if '+next+' is carrying passengers now. A positive reply alone adds '+step.gain+' riders.':
        expired?'The original assumptions or staff checks have aged out. No further call will be taken on this plan.':
        phase==='done'?'Only confirmed paths count. See the desk for each group’s route or reason for waiting.':
        'Return to the desk to inspect longer connections and unresolved checks.');
      text('pairCount',covered);
      text('pairTotal','of '+total+' riders within limit now');
      text('pairChanged',expired?'Expired checks are excluded.':prefix+(round.steps.length?
        (covered-round.policy.base)+' additional riders within limit.':'No new staff replies yet.'));
      $('pairAnswers').hidden=!asking;
      $('pairSimulate').hidden=!s.drill;
      $('pairContinue').hidden=!pending;
      $('pairFinish').hidden=Boolean(next);
      $('pairRestart').disabled=!s.hasChecks&&!expired;
      $('pairRestart').textContent=expired?'Start a fresh plan':'Reset all checks ↻';
      tree(s,expired);
    }
    function answer(value){
      host.clock();
      if(!round||!modal.open||!host.available())return;
      const s=host.read();
      const {next,phase}=Round.status(round,s.minute);
      if(!next||(phase==='second'&&!ready)||s.view.states[next]!=='unknown'||s.view.held.includes(next))return;
      const simulated=value==='drill';
      if(simulated&&!s.drill)return;
      const response=simulated?host.reveal(next):value;
      round=Round.reply(round,s.minute,response,simulated?'drill':'manual');
      ready=false;
      host.add(round.steps.at(-1));
      paint();
      $('pairCall').focus({preventScroll:true});
    }
    $('openPair').onclick=open;
    $('pairClose').onclick=()=>modal.close();
    $('pairMode').onchange=()=>{
      host.clock();
      if(!round||round.steps.length||Round.status(round,host.read().minute).phase==='expired')return;
      begin($('pairMode').value);
      paint();
    };
    $('usePier').onclick=async()=>{await host.pier();open();};
    $('pairOpen').onclick=()=>answer('open');
    $('pairClosed').onclick=()=>answer('closed');
    $('pairHold').onclick=()=>answer('unresolved');
    $('pairSimulate').onclick=()=>answer('drill');
    $('pairContinue').onclick=()=>{
      host.clock();ready=true;paint();$('pairCall').focus({preventScroll:true});
    };
    $('pairFinish').onclick=()=>host.save(true);
    $('pairSave').onclick=()=>host.save(false);
    $('pairExport').onclick=()=>{
      host.clock();
      if(!round)return;
      const s=host.read();
      host.download('liftline-two-call-analysis.json',{
        scope:'Fictional forecasts, not confirmations.',title:s.shift.title,inputs:s.shift,reader:s.reader,
        startedWith:s.checks.slice(0,s.checks.length-round.steps.length),
        round:Round.audit(round,s.minute),outcomes:round.policy.outcomes
      });
    };
    $('pairRestart').onclick=()=>{
      host.clock();
      if(Round.status(round,host.read().minute).phase!=='expired')host.clear();
      reset();open();
    };
    return {open,reset,tick:()=>{if(modal.open)paint();},
      audit:minute=>round&&(modal.open||round.steps.length)?Round.audit(round,minute):null};
  }
  return {mount};
})();
