'use strict';
// Browser translation of the synthetic examples and differential tests in engine/overtime.jac.
const Overtime=(()=>{
  const uneven=[6,6,6,6,6,0,0,8,8,8,8,8,8,2];
  const single=[9,...Array(13).fill(0)];
  const controls=[
    ['H01','Double shifts',[16,16,8,8,8,0,0,16,16,8,8,8,0,0]],
    ['H02','One long day',single],
    ['H03','Eleven shifts',[8,8,8,8,8,8,0,8,8,8,8,8,0,0]],
    ['H04','Partial credit',[10,8,8,8,8,8,0,8,8,8,8,8,0,0]],
    ['H05','Daily excess leads',[16,8,8,8,8,0,0,8,8,8,8,1,0,0]],
    ['H06','Uneven fortnight',uneven],
    ['H07','At both limits',[8,8,8,8,8,0,0,8,8,8,8,8,0,0]],
    ['W01','Uneven weeks',uneven],
    ['W02','Short week',single],
    ['W03','Both weeks over',[7,7,7,7,7,7,0,9,9,9,9,9,0,0]]
  ].map(([id,name,days])=>({id,name,days,system:id[0]==='H'?'hospital':'weekly'}));
  const candidates={stack:'Stack both premiums',period:'Ignore the daily limit',weekly:'Force weekly limits',average:'Average two weeks'};
  const sum=xs=>xs.reduce((a,b)=>a+b,0);
  function compare(days,system,rule){
    if(!Array.isArray(days)||days.length!==14||!Array.from(days).every(h=>Number.isInteger(h)&&h>=0&&h<=24))
      throw RangeError('Enter a whole number from 0 to 24 for every day.');
    if(!['weekly','hospital'].includes(system)||!(rule==='reference'||Object.hasOwn(candidates,rule)))throw Error('Unknown rule');
    const first=sum(days.slice(0,7)),second=sum(days.slice(7));
    const weekly=Math.max(0,first-40)+Math.max(0,second-40);
    const daily=sum(days.map(n=>Math.max(n-8,0))),period=Math.max(0,first+second-80);
    const credit=Math.min(daily,period);
    const expected=system==='hospital'?daily+period-credit:weekly;
    let actual;
    if(system==='hospital'){
      actual=rule==='stack'?daily+period:rule==='period'?period:rule==='weekly'?weekly:Math.max(daily,period);
    }else{
      actual=rule==='average'?period:first+second-Math.min(first,40)-Math.min(second,40);
    }
    return {first,second,weekly,daily,period,credit,expected,actual};
  }
  // Each accepted deletion preserves a mismatch. Repeat until no single hour can go.
  function reduce(days,system,rule){
    const row=compare(days,system,rule);
    if(row.expected===row.actual)return null;
    const copy=days.slice();
    let changed;
    do {
      changed=false;
      for(let i=0;i<copy.length;i++)while(copy[i]>0){
        copy[i]--;
        const r=compare(copy,system,rule);
        if(r.expected===r.actual){copy[i]++;break;}
        changed=true;
      }
    } while(changed);
    return copy;
  }
  const suite=rule=>controls.map(c=>({...c,...compare(c.days,c.system,rule)}));
  return {controls,candidates,compare,reduce,suite,sum};
})();
if(typeof module!=='undefined')module.exports=Overtime;
