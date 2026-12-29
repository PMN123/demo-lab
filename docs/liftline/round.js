'use strict';
// A time-bounded worksheet shared by the browser and the offline checks.
// Recommendations are distinct from the append-only manual check history.
const Round=(()=>{
  const two=typeof module==='undefined'?Two:require('./two');
  function begin(shift,view,mode,minute){
    if(!Number.isSafeInteger(minute)||minute<0)throw Error('Invalid planning minute.');
    const policy=two.trace(shift,view,mode);
    const limits=[minute+31,...Object.values(view.expires)];
    // In constrained mode, never use an assumption after a supporting report expires.
    if(mode==='one')for(const id of policy.active){
      const i=+id[1]-1;
      if(view.effective[i]!=='U')limits.push(minute+31-view.age[i]);
    }
    return {policy,from:minute,until:Math.min(...limits),steps:[],initialHints:[...view.effective]};
  }
  function status(round,minute){
    if(!Number.isSafeInteger(minute)||minute<(round.steps.at(-1)?.at??round.from))throw Error('Invalid planning minute.');
    if(minute>=round.until)return {phase:'expired',next:null};
    const p=round.policy;
    if(!p.first)return {phase:'no-gain',next:null};
    if(!round.steps.length)return {phase:'first',next:p.first};
    const [first,second]=round.steps;
    if(second)return {phase:'done',next:null};
    const next={open:p.ifOpen,closed:p.ifClosed,unresolved:p.ifUnresolved}[first.answer];
    return {phase:next?'second':'done',next};
  }
  function reply(round,minute,answer,source='manual'){
    const {next}=status(round,minute);
    if(!next||!['manual','drill'].includes(source)||!['open','closed','unresolved'].includes(answer))throw Error('No valid call to record.');
    const record={id:next,answer,at:minute,source};
    return {...round,steps:[...round.steps,record]};
  }
  function integrity(round,minute){
    const conflicts=round.steps.filter(c=>{
      const hint=round.initialHints[+c.id[1]-1];
      return c.answer!=='unresolved'&&hint!=='U'&&(hint==='O')!==(c.answer==='open');
    }).map(c=>c.id);
    const reasons=[];
    if(minute>=round.until)reasons.push('expired');
    if(round.steps.some(c=>c.answer==='unresolved'))reasons.push('unanswered');
    if(round.policy.mode==='one'&&conflicts.length>1)reasons.push('multiple-conflicts');
    return {conflicts,reasons,withinObservedAssumptions:!reasons.length};
  }
  function audit(round,minute){
    const {outcomes,...policy}=round.policy;
    return {
      from:round.from,until:round.until,...status(round,minute),calls:round.steps,
      initialHints:round.initialHints,policy,integrity:integrity(round,minute),
      scope:'Forecast only. Staff replies control access. Miss counts exclude unanswered calls.'
    };
  }
  return {begin,status,reply,audit,integrity};
})();
if(typeof module!=='undefined')module.exports=Round;
