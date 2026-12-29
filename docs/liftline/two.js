'use strict';
// Finite two-call planning. Nothing here changes the graph or records a reply.
// A policy chooses its first lift before seeing any outcome. Only the second
// choice may depend on the first answer. At five unknown lifts there are at
// most 126 policies (including stopping) and 32 possible answer patterns.
const Two=(()=>{
  const desk=typeof module==='undefined'?Desk:require('./desk');
  const engine=typeof module==='undefined'?Engine:require('./engine');

  function prepare(shift,view){
    const active=desk.ids.filter(id=>view.states[id]==='unknown'&&!view.held.includes(id));
    const bit=Object.fromEntries(active.map((id,i)=>[id,1<<i]));
    const bits=id=>id===null?0:bit[id];
    const coverage=new Map([[0,view.covered]]);
    const byAsset=new Map(view.ranking.map(item=>[item.id,item.gain]));
    for(const [i,a] of active.entries()){
      coverage.set(bit[a],view.covered+byAsset.get(a));
      for(const b of active.slice(i+1)){
        const states={...view.states,[a]:'open',[b]:'open'};
        coverage.set(bit[a]|bit[b],engine.route(shift.network,states,shift.trips).covered);
      }
    }
    const worlds=Array.from({length:1<<active.length},(_,mask)=>{
      let oracle=view.covered,best=0,wrong=0;
      for(const id of active){
        const hint=view.effective[+id[1]-1];
        if(hint!=='U'&&(hint==='O')!==Boolean(mask&bit[id]))wrong++;
      }
      // Full-information comparator has exactly the same two-call limit.
      for(const [pair,n] of coverage)if((mask&pair)===pair&&n>oracle){
        oracle=n;best=pair;
      }
      return {mask,oracle,best,wrong};
    });
    return {active,coverage,bits,worlds,base:view.covered};
  }

  function play(data,policy,world){
    const a=data.bits(policy.first);
    const second=world.mask&a?policy.ifOpen:policy.ifClosed;
    const b=data.bits(second);
    const verified=world.mask&(a|b);
    const covered=data.coverage.get(verified);
    return {second,covered,miss:world.oracle-covered};
  }
  function score(data,policy,worlds){
    let worstMiss=0,totalMiss=0,attempts=0;
    for(const world of worlds){
      const {second,miss}=play(data,policy,world);
      if(miss<0||!Number.isSafeInteger(miss))throw Error('Invalid policy outcome.');
      worstMiss=Math.max(worstMiss,miss);
      totalMiss+=miss;
      attempts+=Number(Boolean(policy.first))+Number(Boolean(second));
    }
    return {...policy,worstMiss,totalMiss,attempts};
  }
  // Input order is the final tie-break. Never use the answer key to rank a plan.
  function better(candidate,best){
    for(const key of ['worstMiss','totalMiss','attempts']){
      if(candidate[key]!==best[key])return candidate[key]<best[key];
    }
    return false;
  }
  function optimize(data,worlds){
    const empty={first:null,ifOpen:null,ifClosed:null};
    let adaptive=score(data,empty,worlds),fixed=adaptive,count=1;
    for(const first of data.active){
      const remaining=[null,...data.active.filter(id=>id!==first)];
      for(const ifOpen of remaining)for(const ifClosed of remaining){
        const candidate=score(data,{first,ifOpen,ifClosed},worlds);
        count++;
        if(better(candidate,adaptive))adaptive=candidate;
        if(ifOpen===ifClosed&&better(candidate,fixed))fixed=candidate;
      }
    }
    return {adaptive,fixed,count};
  }

  function queuePolicy(shift,view){
    const first=view.next;
    if(!first)return {first:null,ifOpen:null,ifClosed:null};
    const prior=desk.ids.flatMap(id=>{
      if(view.held.includes(id))return [{id,answer:'unresolved',at:0}];
      if(view.states[id]!=='unknown')return [{id,answer:view.states[id],at:0}];
      return [];
    });
    const current={...shift,ages:view.age.map(t=>Math.min(t,1440))};
    const after=answer=>desk.inspect(current,view.effective,[...prior,{id:first,answer,at:0}]).next;
    return {first,ifOpen:after('open'),ifClosed:after('closed')};
  }

  // No reply is not a claim of closure. Set aside that asset and choose the
  // remaining one-call action over every possibility, without trusting any hint.
  function fallback(data,first){
    if(!first)return null;
    const ids=data.active.filter(id=>id!==first);
    const worlds=data.worlds.filter(w=>!(w.mask&data.bits(first))).map(w=>({
      ...w,oracle:Math.max(data.base,...ids.map(id=>data.coverage.get(w.mask&data.bits(id))))
    }));
    let best=score(data,{first:null,ifOpen:null,ifClosed:null},worlds);
    for(const id of ids){
      const result=score(data,{first:id,ifOpen:null,ifClosed:null},worlds);
      if(better(result,best))best=result;
    }
    return best.first;
  }
  function analyze(shift,view,mode,detail){
    if(!['any','one'].includes(mode))throw Error('Select any replies or one conflicting report.');
    const data=prepare(shift,view);
    const worlds=mode==='any'?data.worlds:data.worlds.filter(w=>w.wrong<=1);
    const {adaptive,fixed,count}=optimize(data,worlds);
    const queue=score(data,queuePolicy(shift,view),worlds);
    const policies={adaptive,fixed,queue};
    const summary=policy=>({
      ...policy,allWorstMiss:score(data,policy,data.worlds).worstMiss
    });
    const openIf=(...ids)=>data.coverage.get(ids.reduce((mask,id)=>mask|data.bits(id),0));
    const ifUnresolved=fallback(data,adaptive.first);
    const result={mode,...summary(adaptive),ifUnresolved,worlds:worlds.length,
      active:data.active,policies:count,allWorlds:data.worlds.length,
      queue:summary(queue),fixed:summary(fixed),base:data.base,
      ifAllChosenOpen:openIf(adaptive.first,adaptive.ifOpen),
      ifFirstClosedSecondOpen:openIf(adaptive.ifClosed),
      ifFirstHeldSecondOpen:openIf(ifUnresolved)};
    if(detail){
      const ids=mask=>data.active.filter(id=>mask&data.bits(id));
      result.outcomes=data.worlds.map(world=>({
        working:ids(world.mask),conflicts:world.wrong,included:mode==='any'||world.wrong<=1,
        oracle:world.oracle,best:ids(world.best),
        ...Object.fromEntries(Object.entries(policies).map(([key,p])=>[key,play(data,p,world)]))
      }));
    }
    return result;
  }
  return {
    solve:(shift,view,mode='any')=>analyze(shift,view,mode,false),
    trace:(shift,view,mode='any')=>analyze(shift,view,mode,true)
  };
})();
if(typeof module!=='undefined')module.exports=Two;
