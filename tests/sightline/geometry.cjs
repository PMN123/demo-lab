const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {rooms,levels,contact,intersects,inspect,recommend}=require('../../docs/sightline/geometry.js');
for(const file of ['holdout','band-holdout']){
  test(file+' • 28 Desktop cases',()=>{
    const rows=fs.readFileSync(path.join(__dirname,file+'.tsv'),'utf8').trim().split('\n').slice(1);
    assert.equal(rows.length,28);
    for(const row of rows){
      const cells=row.split('\t'), id=cells.shift(), truth=cells.pop(), n=cells.map(Number);
      const box={low:n.slice(-6,-3),high:n.slice(-3)};
      const blocked=file==='holdout' ? contact(n.slice(0,3),n.slice(3,6),box)!==null
        : intersects(n.slice(0,3),n.slice(3,7),box);
      assert.equal(blocked,truth==='blocked',id);
    }
  });
}
const expected=[
  [[3,4,4,4],[2,3,4,4],[185,-180,-220],[195,-180,-220]],
  [[0,0,0,0],[0,0,0,0],[275,-60,120],[285,-60,120]],
  [[0,0,0,0],[0,0,0,0],[255,40,-220],[265,40,-220]]
];
rooms.forEach((r,i)=>test(r.name+' • Desktop sweeps and recommendations',()=>{
  for(const mode of [0,1]){
    assert.deepEqual(levels.map(h=>inspect(r,r.start,h,mode).clear),expected[i][mode]);
    const fix=recommend(r,r.start,100,mode);
    assert.deepEqual(fix,expected[i][mode+2]);
    for(const h of levels)assert.equal(inspect(r,fix,h,mode).clear,12);
    assert.deepEqual(recommend(r,fix,100,mode),fix);
  }
}));
test('Film night • B2 and the gap between probes at A1',()=>{
  const room=rooms[0];
  const b=inspect(room,room.start,115).views[5];
  assert.equal(b.blocked,9);
  assert.equal(b.cause,'Camera');
  assert.deepEqual(recommend(room,room.start,115),[175,-180,-220]);
  const a=inspect(room,[185,-180,-220],100,true).views[0];
  assert.equal(a.blocked,0);
  assert.equal(a.clear,false);
});
