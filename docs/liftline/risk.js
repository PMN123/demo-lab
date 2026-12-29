// The browser and node share this evaluator. No staggered or hand-picked routes.
const Risk = (() => {
  const policies=['optimistic','sensor','guarded'];
  function decision(fault,dispatch) {
    const notes=fault.rows.map(([time,text,signal],i)=>({id:'R'+i,asset:'L',time,text,signal}));
    const scenario={now:'08:15',notes};
    const eligible=notes.filter(n=>n.time<=scenario.now).sort((a,b)=>a.time.localeCompare(b.time));
    const last=eligible.at(-1);
    const fresh=last && last.time>='07:45' && eligible.filter(n=>n.time===last.time).length===1;
    const result=dispatch.resolve(scenario,['L']).audit.L;
    return {
      // Positive last signal persists indefinitely. A gap counts as open.
      optimistic:last?.signal==='closed'?'closed':'open',
      sensor:fresh && last.signal ? last.signal:'unknown',
      guarded:result.state, reason:result.reason,
    };
  }
  // For the ablation only, bypass prediction entirely. Reuse the unique fresh sensor
  // decision and the exact manual text gate. Closed and unknown both exclude a lift.
  function compareOpenings(dispatch,faults) {
    const differences=[];
    for (const fault of faults) {
      const verdict=decision(fault,dispatch);
      const last=fault.rows.filter(row=>row[0]<='08:15').sort((a,b)=>a[0].localeCompare(b[0])).at(-1);
      const rules=verdict.sensor==='open' && dispatch.supportsOpening(last[1]);
      if (rules !== (verdict.guarded==='open')) differences.push(fault.id);
    }
    return {conditions:faults.length,differences};
  }
  function evaluate(atlas,engine,dispatch,faults) {
    const counts=()=>Object.fromEntries(policies.map(p=>[p,{correct:0,wrong:0,deferred:0,unreachable:0}]));
    const totals=counts(), byFault=[];
    let snapshots=0,requests=0,possible=0;
    // Fix each other lift to an accurate known state for this snapshot. Only the target varies.
    for (const fault of faults) {
      const verdict=decision(fault,dispatch);
      const metrics=counts();
      for (const {trips} of Object.values(atlas.cases)) {
        for (const target of atlas.lifts) {
          for (const others of ['open','closed']) {
            snapshots++;
            const states=Object.fromEntries(atlas.lifts.map(id=>[id,others]));
            const run=status=>engine.route(atlas.network,{...states,[target]:status},trips).routes;
            const actual=run(fault.truth);
            requests+=trips.length;
            possible+=actual.filter(t=>t.eligible).length;
            for (const policy of policies) {
              run(verdict[policy]).forEach((t,i)=>{
                let result;
                if (!t.eligible) result=actual[i].eligible?'deferred':'unreachable';
                else result=fault.truth==='closed' && t.path.lifts.includes(target)?'wrong':'correct';
                metrics[policy][result]++;
                totals[policy][result]++;
              });
            }
          }
        }
      }
      byFault.push({id:fault.id,name:fault.name,verdict,metrics});
    }
    return {snapshots,requests,possible,totals,byFault};
  }
  return {evaluate,decision,compareOpenings,policies};
})();
if (typeof module!=='undefined') module.exports=Risk;
