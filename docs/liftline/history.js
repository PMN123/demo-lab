// Offline reconstruction as of the end of a local calendar date.
// UTC day arithmetic avoids DST shifts. There are no assumed observation times.
const Replay = (() => {
  const step = 86400000;
  function ordinal(day) {
    const d = new Date(day+'T00:00:00Z');
    if (!Number.isFinite(d.getTime()) || d.toISOString().slice(0,10)!==day) throw Error('Invalid fixture date');
    return d.getTime()/step;
  }
  function add(day,offset) {
    return new Date((ordinal(day)+offset)*step).toISOString().slice(0,10);
  }
  function asOf(incident,day) {
    ordinal(day);
    const seen=incident.events.filter(e=>e.issued<=day).sort((a,b)=>a.issued.localeCompare(b.issued));
    const event=seen.at(-1);
    let status,reason;
    if (!event) {
      status='No notice yet'; reason='No report was available by this date.';
    } else if (event.restored) {
      status='Restoration reported'; reason='A dated restoration is useful history. Confirm the current condition before routing.';
    } else if (event.intermittent) {
      status='Intermittent'; reason='The notice does not give exact outage times for individual lifts.';
    } else if (day<incident.start) {
      status='Planned work'; reason='A future start does not establish the current state.';
    } else if (day>event.eta) {
      status='Overdue estimate'; reason='The projected return has passed. No restoration report has arrived.';
    } else {
      status='Outage window'; reason='The current notice covers this date. Exclude the affected lift.';
    }
    return {seen,event,status,reason,
      // Compare the common shortcut of expiring an outage with no positive confirmation.
      expiryOpen:Boolean(event?.restored || (event?.eta && day>event.eta)),
      state:status==='Outage window'?'closed':'unknown'};
  }
  function score(incidents) {
    const items=[];
    for (const incident of incidents) {
      // Later outcome used only for evaluation, never as an input to asOf.
      const end=incident.events.find(e=>e.restored)?.issued;
      if (!end || incident.kind!=='repair') continue;
      const conflicts=[];
      let days=0,guarded=0;
      for (let day=add(incident.start,1);day<end;day=add(day,1)) {
        const result=asOf(incident,day);
        if (!result.event) continue;
        days++;
        if (result.expiryOpen) conflicts.push(day);
        if (result.state==='open') guarded++;
      }
      items.push({name:incident.name,days,conflicts,guarded});
    }
    const sum=fn=>items.reduce((acc,item)=>acc+fn(item),0);
    return {items,days:sum(x=>x.days),expiry:sum(x=>x.conflicts.length),guarded:sum(x=>x.guarded)};
  }
  return {add,ordinal,asOf,score};
})();
if (typeof module!=='undefined') module.exports=Replay;
