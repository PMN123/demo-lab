'use strict';
// Enumerate at most 32 distinct lift configurations for five unknown assets.
// Keep a set for a trip only if none of its proper subsets already serves that trip.
// Thus a pair is never credited with two unrelated one-check gains.
const Connections=(()=>{
  const engine=typeof module==='undefined'?Engine:require('./engine');
  const rank={O:0,U:1,X:2};
  function find(shift,states,base,labels,held) {
    const assets=base.ranking.filter(step=>!held.includes(step.id));
    const priority=id=>rank[labels[+id[1]-1]];
    const byHint=(a,b)=>priority(a)-priority(b)||a.localeCompare(b);
    const minima=base.routes.map(t=>t.eligible?[0]:[]);
    const combinations=[];
    const limit=1<<assets.length;
    for(let mask=1;mask<limit;mask++) {
      // Every proper subset has a smaller integer value.
      const included=assets.filter((_,i)=>mask&(1<<i));
      const ids=included.map(s=>s.id).sort(byHint);
      const open={...states};
      ids.forEach(id=>open[id]='open');
      const routes=included.length===1?included[0].routes:
        engine.route(shift.network,open,shift.trips).routes;
      const groups=[];
      let gain=0;
      for(const [i,t] of routes.entries()) {
        if(!t.eligible||minima[i].some(previous=>(mask&previous)===previous))continue;
        minima[i].push(mask);
        groups.push(t.id);
        gain+=t.riders;
      }
      if(ids.length>1&&gain)combinations.push({ids,gain,groups});
    }
    // The first question is how many verifications are needed. At equal cost
    // defer reports of closure, then uncertainty, then prefer higher impact.
    const count=(c,value)=>c.ids.filter(id=>priority(id)===value).length;
    combinations.sort((a,b)=>a.ids.length-b.ids.length||count(a,2)-count(b,2)||
      count(a,1)-count(b,1)||b.gain-a.gain||a.ids.join().localeCompare(b.ids.join()));
    const anyOpen=engine.route(shift.network,Object.fromEntries(Object.keys(states).map(id=>[id,'open'])),shift.trips);
    const reasons=minima.map((sets,i)=>!anyOpen.routes[i].eligible?'beyond-network':
      !sets.length?'blocked':sets[0]===0?'confirmed':'checks-needed');
    return {combinations,reasons};
  }
  return {find};
})();
if(typeof module!=='undefined')module.exports=Connections;
