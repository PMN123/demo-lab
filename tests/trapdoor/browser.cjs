const {chromium}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch({headless:true});
  try{
    const p=await browser.newPage({offline:true,viewport:{width:1320,height:980}});
    p.setDefaultTimeout(3000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
    await p.goto(pathToFileURL(path.resolve(__dirname,'../../docs/trapdoor/index.html')).href);
    const read=q=>p.locator('#'+q).innerText();
    const click=q=>p.locator(q).click();
    assert.equal(await read('expected'),'32');assert.equal(await read('actual'),'64');
    if(process.argv.includes('--screens'))await p.screenshot({path:'.desktop.png',fullPage:true});
    const file=p.waitForEvent('download');
    await click('#export');
    const data=JSON.parse(require('node:fs').readFileSync(await (await file).path(),'utf8'));
    assert.equal(data.suite.length,10);assert.equal(data.witness.actual,17);assert.equal(data.result.expected,32);
    await click('#filter');assert.equal(await p.locator('#rows button').count(),3);
    await click('#shrink');assert.equal(await read('total'),'81 h total');assert.equal(await read('difference'),'+1');
    await click('#correct');assert.equal(await read('score'),'10 / 10 pass');assert.match(await read('repairs'),/H01, H04, H05/);
    await click('#correct');await click('#filter');await click('[data-id=W01]');await p.selectOption('#candidate','average');
    assert.equal(await read('expected'),'10');assert.equal(await read('actual'),'0');assert.equal(await read('score'),'9 / 10 pass');
    const day=p.getByLabel('Day 1 hours',{exact:true});
    for(const value of ['','2.5','25','-1']){await day.fill(value);assert(await p.isHidden('#comparison'));assert(await p.isVisible('#error'))}
    await day.fill('8');assert(await p.isVisible('#comparison'));
    await click('#reset');await click('#about');await p.keyboard.press('Escape');
    for(const width of [320,390,520,768,866,1024,1440]){
      await p.setViewportSize({width,height:820});
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+' overflow');
      if(width===390&&process.argv.includes('--screens')) await p.screenshot({path:'.mobile.png',fullPage:true});
    }
    await p.setViewportSize({width:375,height:810});
    for(const option of ['period','stack','average','weekly']){
      await p.selectOption('#candidate',option);
      for(let i=0;i<10;i++)await p.locator('#rows button').nth(i).click();
    }
    assert.deepEqual(errors,[]);
    console.log('PASS offline Chromium, seven widths, 40 mobile selections, JSON export, reduction, correction, invalidation, filtering and zero web requests');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
