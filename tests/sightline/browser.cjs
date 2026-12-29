const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch({headless:true});
  try{
    const p=await browser.newPage({offline:true,viewport:{width:1320,height:950}});
    p.setDefaultTimeout(3000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
    await p.goto(pathToFileURL(path.resolve(__dirname,'../../docs/sightline/index.html')).href);
    const read=id=>p.locator('#'+id).innerText();
    assert.equal(await read('count'),'4');
    assert.equal(await read('visible'),'12 of 21 visible');
    if(process.argv.includes('--screens'))await p.screenshot({path:'.desktop.png',fullPage:true});
    await p.click('#fix');assert.equal(await read('count'),'12');
    assert.equal(await read('proposal'),'Camera 220 cm left');
    await p.click('#undo');assert.equal(await read('count'),'4');
    await p.click('#levels button');await p.click('#fix');await p.click('#fix');
    await p.selectOption('#model','strip');
    await p.click('#chairs button'); assert.match(await read('cause'),/between samples/);
    await p.click('#s0');await p.locator('#s0').press('End');
    assert.equal(await read('v0'),'285 cm');
    await p.click('#reset');assert.equal(await read('count'),'4');
    await p.click('#how');await p.keyboard.press('Escape');
    for(const width of [320,390,768,820,1000,1140,1440]){
      await p.setViewportSize({width,height:820});
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+' overflow');
      if(width===390&&process.argv.includes('--screens')) await p.screenshot({path:'.mobile.png',fullPage:true});
      for(let i=0;i<12;i++){
        await p.locator('#chairs button').nth(i).click();
        assert.equal(await read('selected'),'SEAT '+'ABC'[Math.floor(i/4)]+(i%4+1));
      }
    }
    for(const name of ['Club talk','Demo day','Film night']){
      await p.getByRole('button',{name}).click();await p.click('#fix');
      assert.equal(await read('count'),'12');await p.click('#fix');
    }
    assert.deepEqual(errors,[]);
    console.log('PASS offline browser • 7 widths × 12 seats, 3 presets, sampled and strip checks, controls, preview, cancel, apply, reset and zero web requests');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
