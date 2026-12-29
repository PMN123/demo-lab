const {test}=require('node:test'),assert=require('node:assert/strict');
const {suite,compare,reduce,controls,sum}=require('../../docs/trapdoor/overtime.js');
// Explicit expected vectors from engine/overtime.test.jac.
const vectors={
  reference:[32,1,8,10,8,0,0,10,0,7],
  stack:[64,1,8,12,9,0,0,10,0,7],
  period:[32,0,8,10,1,0,0,10,0,7],
  weekly:[32,0,8,10,8,10,0,10,0,7],
  average:[32,1,8,10,8,0,0,0,0,7]
};
for(const [rule,results] of Object.entries(vectors)){
  test(rule+' · ten fixed results and deletion checks',()=>{
    const rows=suite(rule);
    assert.deepEqual(rows.map(r=>r.expected),vectors.reference);
    assert.deepEqual(rows.map(r=>r.actual),results);
    for(const r of rows){
      const original=r.days.slice();
      const reduced=reduce(r.days,r.system,rule);
      assert.deepEqual(r.days,original);
      if(r.actual===r.expected){assert.equal(reduced,null);continue;}
      const trial=compare(reduced,r.system,rule);
      assert.notEqual(trial.actual,trial.expected);
      for(const [i,h] of reduced.entries()){
        if(h){const d=reduced.slice();d[i]--;const t=compare(d,r.system,rule);assert.equal(t.expected,t.actual);}
      }
    }
  });
}
test('H01 anchor case',()=>{
  const days=reduce(controls[0].days,'hospital','stack');
  assert.equal(sum(days),81);
  const r=compare(days,'hospital','stack');
  assert.equal(r.expected,16);assert.equal(r.actual,17);
});
test('validation rejects malformed days, systems and rules',()=>{
  for(const h of [-1,25,8.5,'8',false,null,undefined,NaN])assert.throws(()=>compare([h,...Array(13).fill(0)],'weekly','stack'));
  assert.throws(()=>compare(Array(13).fill(0),'weekly','average'));
  assert.throws(()=>compare(Array(14).fill(0),'other','average'));
  assert.throws(()=>compare(Array(14).fill(0),'weekly','bogus'));
});
