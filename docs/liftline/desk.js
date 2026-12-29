'use strict';
// Route eligibility is a pure function of the network, requests and staff checks.
// The reader can only reorder candidates. It never authorizes a route.
const Desk=(()=>{
  const node=typeof module!=='undefined';
  const engine=node?require('./engine'):Engine;
  const triage=node?require('./triage'):Triage;
  const reader=node?require('./reader'):Reader;
  const connections=node?require('./connections'):Connections;
  const ids=['E1','E2','E3','E4','E5'];
  const validId=s=>typeof s==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,19}$/.test(s);
  const int=(n,max)=>Number.isSafeInteger(n)&&n>=1&&n<=max;
  const string=(s,max)=>typeof s==='string'&&s.trim()&&s.length<=max&&s.isWellFormed()&&
    !/[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069]/.test(s);
  const fields=(obj,keys)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&
    Object.keys(obj).length===keys.split(' ').length&&keys.split(' ').every(k=>Object.hasOwn(obj,k));
  function decode(raw) {
    if(typeof raw!=='string'||raw.length>220000)throw Error('Choose a small JSON file.');
    // Duplicate members (including escaped spellings) are silently collapsed by JSON.parse.
    // Count object members in the decoded tree and separators outside JSON strings.
    let fields=0;
    let value;
    try{
      value=JSON.parse(raw,(_,v)=>{
        if(v&&typeof v==='object'&&!Array.isArray(v))fields+=Object.keys(v).length;
        return v;
      });
    }catch{throw Error('Invalid JSON file.');}
    const separators=raw.replace(/"(?:[^"\\]|\\.)*"/g,'').match(/:/g)||[];
    if(separators.length!==fields)throw Error('Duplicate JSON member. Check the file.');
    return value;
  }
  function check(s) {
    if(!fields(s,'title network names rows ages trips')||!string(s.title,80)) throw Error('Expected a shift file with title, network, names, rows, ages and trips.');
    if(!fields(s.names,ids.join(' '))||!ids.every(k=>string(s.names[k],35))||
      !Array.isArray(s.ages)||s.ages.length!==5||!s.ages.every(a=>Number.isSafeInteger(a)&&a>=0&&a<=1440)) throw Error('Supply five asset names and report ages in minutes.');
    if(!triage.rows(s.rows).every(r=>string(r.lines[0],200)))throw Error('Invalid characters in a report.');
    if(!fields(s.network,'nodes edges')) throw Error('Network needs nodes and edges.');
    const {nodes,edges}=s.network;
    if(!Array.isArray(nodes)||!int(nodes.length,64)||new Set(nodes).size!==nodes.length||!nodes.every(validId)) throw Error('Use 1–64 distinct short node codes.');
    if(!Array.isArray(edges)||!int(edges.length,240)||
      edges.some(e=>!(fields(e,'a b minutes')||(fields(e,'a b minutes lift')&&ids.includes(e.lift)))||
        !nodes.includes(e.a)||!nodes.includes(e.b)||e.a===e.b||!int(e.minutes,1440))||
      !ids.every(id=>edges.some(e=>e.lift===id))) throw Error('Check edge endpoints, minutes and all five lift IDs.');
    if(!Array.isArray(s.trips)||!int(s.trips.length,300)||s.trips.some(t=>!fields(t,'id from to riders limit')||
      !validId(t.id)||!nodes.includes(t.from)||!nodes.includes(t.to)||t.from===t.to||!int(t.riders,100000)||!int(t.limit,1440))||
      new Set(s.trips.map(t=>t.id)).size!==s.trips.length) throw Error('Use 1–300 distinct trip IDs, existing endpoints and positive rider counts and time limits.');
    return s;
  }
  function payload(rows){
    return {model:'nvidia/Nemotron-3.5-Super-VL',messages:[{role:'user',content:triage.prompt(rows)}],
      temperature:0,max_tokens:2048,response_format:{type:'json_object'},stream:false};
  }
  async function digest(rows,body=false) {
    const bytes=new TextEncoder().encode(body?JSON.stringify(payload(rows)):triage.prompt(rows));
    const hash=await globalThis.crypto.subtle.digest('SHA-256',bytes);
    return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
  }
  async function receipt(s,rec) {
    check(s);
    if(rec?.rejected||rec?.error)throw Error('This result was rejected.');
    if(rec?.sha256!==await digest(s.rows)) throw Error('Report fingerprint mismatch. This result is for different report text.');
    const hosted=rec.source==='Nebius Token Factory';
    if(hosted ? (rec.model!=='nvidia/Nemotron-3.5-Super-VL'||!string(rec.requestId,160)||
      !/^[A-Za-z0-9_.:-]+$/.test(rec.requestId)||!fields(rec.usage,'prompt_tokens completion_tokens')||
      !int(rec.usage.prompt_tokens,8192)||!int(rec.usage.completion_tokens,2048)||rec.bodyHash!==await digest(s.rows,true)):
      (!['Mac local-subagent MCP · bolt','Mac local-first · bolt'].includes(rec.source)||rec.model!=='nemotron-3.5-bolt:e4b')) throw Error('Unknown result format or provider.');
    return triage.parse(s.rows,rec.content);
  }
  function inspect(shift,labels,checks=[],elapsed=0) {
    check(shift);
    if(!Number.isSafeInteger(elapsed)||elapsed<0||!Array.isArray(checks)) throw Error('Invalid shift clock.');
    const states=Object.fromEntries(ids.map(id=>[id,'unknown']));
    const held=new Set();
    const expires={};
    let last=-1;
    for(const entry of checks){
      if(!ids.includes(entry?.id)||!['open','closed','unresolved'].includes(entry.answer)||
         !Number.isSafeInteger(entry.at)||entry.at<0||entry.at<last||entry.at>elapsed) throw Error('Invalid call record.');
      if(entry.answer==='unresolved'){
        held.add(entry.id);
        states[entry.id]='unknown';
        delete expires[entry.id];
      }else {
        held.delete(entry.id);
        const current=elapsed-entry.at<=30;
        states[entry.id]=current?entry.answer:'unknown';
        if(current)expires[entry.id]=entry.at+31;
      }
      last=entry.at;
    }
    const rule=triage.compare(shift.rows,reader);
    const age=shift.ages.map(n=>n+elapsed);
    const mask=values=>values.map((v,i)=>age[i]>30?'U':v);
    const current=engine.plan(shift.network,states,shift.trips);
    const active=current.ranking.filter(step=>!held.has(step.id));
    const effective=mask(labels||rule);
    const options=triage.order(active,effective);
    const baseline=triage.order(active,mask(rule));
    const {combinations,reasons}=connections.find(shift,states,current,effective,[...held]);
    const next=options[0]?.id||combinations[0]?.ids[0]||null;
    return {...current,baseline,states,options,rule,age,effective,held:[...held],expires,
      combinations,reasons,next,total:shift.trips.reduce((a,t)=>a+t.riders,0)};
  }
  function handoff(shift,labels,checks,elapsed,model) {
    const plan=inspect(shift,labels,checks,elapsed);
    return {format:'Liftline / operator record 2',title:shift.title,
      scope:'Planning exercise. Verify against official operations before travel. No live guidance.',
      elapsedMinutes:elapsed,reportReader:model,containsSimulation:checks.some(c=>c.source==='drill'),
      evidence:shift.rows.map((r,i)=>({asset:r.target,name:shift.names[r.target],
        report:r.lines[0],age:plan.age[i],statusHint:plan.effective[i],staffState:plan.states[r.target],
        heldForReview:plan.held.includes(r.target),expiresAtMinute:plan.expires[r.target]??null})),
      checks,withinLimit:plan.covered,requested:plan.total,nextCheck:plan.next,
      conditionalSets:plan.combinations,
      groups:plan.routes.map((t,i)=>({id:t.id,from:t.from,to:t.to,riders:t.riders,limit:t.limit,reason:plan.reasons[i],
        withinLimit:t.eligible,minutes:t.path?.minutes??null,path:t.eligible?t.path.nodes:[],lifts:t.eligible?t.path.lifts:[]}))};
  }
  return {ids,check,decode,payload,digest,receipt,inspect,handoff};
})();
if(typeof module!=='undefined')module.exports=Desk;
