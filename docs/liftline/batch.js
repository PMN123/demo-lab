'use strict';
// Validate whole batches before scoring or displaying them. Recompute every choice
// from raw evidence. A local file cannot attest to its origin or to actual billing.
const Batch=(()=>{
  const desk=typeof module==='undefined'?Desk:require('./desk');
  const format='Liftline / Token Factory comparison 1';
  const hosted='Nebius Token Factory';
  async function verify(shifts,receipts,requireHosted=false) {
    if(shifts.length!==12||!Array.isArray(receipts)||receipts.length!==12)throw Error('All 12 results are required.');
    const ids=new Set(),labels=[];
    for(const [i,rec] of receipts.entries()){
      const name='S'+String(i+1).padStart(2,'0');
      if(!rec||rec.name!==name||rec.model!==receipts[0].model||rec.source!==receipts[0].source||
         (requireHosted&&rec.source!==hosted))throw Error('Expected matching, ordered results from one reader.');
      labels.push(await desk.receipt(shifts[i],rec));
      if(rec.source===hosted){
        if(ids.has(rec.requestId))throw Error('Duplicate completion ID.');
        ids.add(rec.requestId);
      }
    }
    return labels;
  }
  async function compare(kit,pack) {
    if(pack?.format!==format)throw Error('Choose a Token Factory comparison file from the pack command.');
    const shifts=kit.shifts.map(row=>row.shift);
    const labels=await verify(shifts,pack.receipts,true);
    const rows=labels.map((hint,i)=>{
      const pick=desk.inspect(shifts[i],hint).options[0];
      const answer=kit.outcomes[i];
      const trial=kit.results.trials[i];
      if(answer.shift!==trial.id||!pick)throw Error('Comparison inputs are inconsistent.');
      const worked=answer.working[+pick.id[1]-1];
      return {shift:trial.id,asset:pick.id,gain:worked?pick.gain:0,
        correct:hint.filter((l,j)=>l===answer.labels[j]).length,
        falseOpen:hint.filter((l,j)=>l==='O'&&answer.labels[j]!=='O').length,
        rule:trial.rule.gain,local:trial.reader.gain};
    });
    const sum=k=>rows.reduce((s,r)=>s+r[k],0);
    return {rows,gained:sum('gain'),correct:sum('correct'),falseOpen:sum('falseOpen'),
      better:rows.filter(r=>r.gain>r.rule).length,worse:rows.filter(r=>r.gain<r.rule).length};
  }
  return {format,verify,compare};
})();
if(typeof module!=='undefined')module.exports=Batch;
