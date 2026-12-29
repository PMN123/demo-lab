// Local smoke test by default. Pass --live for the published Pages URLs.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { once } = require('node:events');
const items = require('../projects.json');
const root = path.resolve(__dirname,'../docs');
const prefix = '/demo-lab/';
const live = process.argv.includes('--live');
const site = 'https://pmn123.github.io';
const mime = {html:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',json:'application/json',mp4:'video/mp4',vtt:'text/vtt',woff2:'font/woff2',webp:'image/webp'};
const server = http.createServer((req,res)=>{
  const pathname=new URL(req.url,'http://localhost').pathname;
  const file=path.resolve(root, pathname.slice(prefix.length)+(pathname.endsWith('/')?'index.html':''));
  if(!pathname.startsWith(prefix) || !file.startsWith(root+path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()){
    res.writeHead(404); res.end('Missing'); return;
  }
  res.setHeader('Content-Type',mime[file.split('.').at(-1)]||'text/plain');
  fs.createReadStream(file).pipe(res);
});

async function interact(page, slug) {
  if(slug==='flightflow') {
    const route=page.locator('[data-route][aria-pressed=true]');
    assert.equal(await route.getAttribute('data-route'),'FF103');
    await page.getByRole('button',{name:'Airport only',exact:true}).click();
    assert.equal(await route.getAttribute('data-route'),'FF101');
    await page.getByRole('button',{name:'Door to door',exact:true}).click();
    assert.equal(await route.getAttribute('data-route'),'FF103');
  } else if(slug==='lastlight') {
    const ticket=page.locator('#ticket');
    assert.match(await ticket.innerText(),/R24\/F2/);
    await page.locator('#cancel').selectOption('F2');
    assert.doesNotMatch(await ticket.innerText(),/R24\/F2/);
    await page.locator('#budget').fill('1');
    assert.match(await ticket.innerText(),/No connection/);
    await page.getByRole('button',{name:'Reset',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('#ticket').innerText.includes('R24/F2'));
  } else if(slug==='unit-audit') {
    for(const [i,right] of [1,0,0,1].entries()){
      await page.locator('[data-case]').nth(i).click();
      await page.locator('[data-opt]').nth(1-right).click();
      assert.match(await page.locator('#audit').innerText(),/Try the other/);
      await page.locator('[data-opt]').nth(right).click();
      assert.match(await page.locator('#score').innerText(),new RegExp('^'+(i+1)+' of 4'));
    }
  } else if(slug==='pitch-clock'){
    await page.locator('#toggle').click();
    await page.getByText('Pause',{exact:true}).click();
    assert.match(await page.locator('#toggle').innerText(),/Resume/);
  } else if(slug==='tide'){
    assert.equal(await page.locator('#all-pct').innerText(),'20.9%');
    await page.locator('#effect').selectOption('interaction');
    assert.equal(await page.locator('#reported-pct').innerText(),'31.6%');
  } else if(slug==='cuecheck'){
    assert.match(await page.locator('#summary').innerText(),/3 cues/);
    await page.getByRole('button',{name:'Fix timing',exact:true}).click();
    assert.equal(await page.locator('#summary').innerText(),'All timing checks passed');
    await page.locator('#undo').click();
    assert.match(await page.locator('#summary').innerText(),/3 cues/);
  }
}

async function run(){
  if(!live){server.listen(0,'127.0.0.1');await once(server,'listening')}
  const origin=live?site:'http://127.0.0.1:'+server.address().port;
  const base=origin+prefix;
  const browser=await chromium.launch({args:['--disable-gpu']});
  try {
    const errors=[];
    const jobs=[...items];
    assert.equal(new Set(items.map(r=>r[0])).size,items.length);
    let total=0;
    async function worker(n){
      const page=await browser.newPage({serviceWorkers:'block',reducedMotion:'reduce',viewport:{width:1280,height:840}});
      page.setDefaultTimeout(9000);
      page.on('pageerror',err=>errors.push([page.url(),err.message]));
      page.on('response',res=>{if(res.status()>=400)errors.push([res.status(),res.url()])});
      page.on('console',m=>{if(m.type()==='error')errors.push([page.url(),m.text().slice(0,130)])});
      await page.route('**/*',r=>{
        const req=r.request(),url=new URL(req.url());
        if(['blob:','data:'].includes(url.protocol)||([origin,site].includes(url.origin)&&req.method()==='GET'))return r.continue();
        errors.push(['Unexpected request',url.origin,req.method()]);return r.abort();
      });
      const open=async url=>{
        const r=await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000});
        assert.equal(r.status(),200,url);
      };
      await open(base);
      await page.waitForSelector('#random:visible');
      if(n===0){
        assert.equal(await page.locator('article').count(),items.length);
        await page.getByRole('button',{name:'Travel',exact:true}).click();
        assert.equal(await page.locator('article:visible').count(),items.filter(x=>x[2]==='Travel').length);
        await page.locator('#search').fill('flightflow');
        assert.equal(await page.locator('article:visible').count(),1);
        await page.reload();
        assert.equal(await page.locator('article:visible').count(),1);
        await page.locator('#search').fill('zzzzzz');
        await page.locator('#clear').click();
        assert.equal(await page.locator('article:visible').count(),items.length);
        await page.setViewportSize({width:360,height:840});
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
        await page.setViewportSize({width:1280,height:840});
      }
      const links=await page.locator('article').evaluateAll(cards=>Object.fromEntries(cards.map(el=>[el.id,[el.querySelector('.launch').href,el.querySelector('.meta a').href]])));
      while(jobs.length){
        const [slug,,,,remote]=jobs.shift();
        const url=remote?site+'/'+remote:base+slug+'/';
        try{
          assert.deepEqual(links[slug],[url,'https://github.com/PMN123/'+slug]);
          await page.setViewportSize({width:1280,height:840});
          await open(links[slug][0]);
          await page.waitForFunction(()=>document.body.innerText.trim().length>15 && !!document.querySelector('button, input, a, canvas, [role=button]'));
          await page.waitForTimeout(350);
          for (const width of [1280,390]){
            if(width!==1280)await page.setViewportSize({width,height:844});
            await page.waitForTimeout(200);
            assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=1),'horizontal overflow at '+width);
          }
          await interact(page,slug);
          total++;
          console.log('PASS',slug);
        }catch(e){errors.push([slug,e.message.slice(0,320)])}
      }
      await page.close();
    }
    await Promise.all([worker(0),worker(1),worker(2)]);
    console.log(total+'/'+items.length,'desktop and mobile browser checks',live?'live':'local + existing sites');
    assert.deepEqual(errors,[]);
    assert.equal(total,items.length);
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
