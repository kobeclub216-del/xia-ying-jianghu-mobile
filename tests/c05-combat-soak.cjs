// Optional real-time check. Leaves the browser's timer and animation APIs running.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');

async function run(){
 const browser=await chromium.launch({executablePath:process.env.GAME_TEST_CHROMIUM||undefined});
 try{
  const context=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:667,height:375}});
  const page=await context.newPage();
  await page.addInitScript(()=>{
   const set=window.setInterval.bind(window),clear=window.clearInterval.bind(window);
   const ids=new Set();
   window.soakIntervals=()=>ids.size;
   window.setInterval=(...args)=>{const id=set(...args);ids.add(id);return id;};
   window.clearInterval=id=>{ids.delete(id);clear(id);};
  });
  await page.goto(new URL('a4-59-playtest.html',process.env.GAME_TEST_URL||'http://127.0.0.1:8765').href);
  await page.locator('#homeNew').tap();
  await page.getByRole('button',{name:'建立角色',exact:true}).first().tap();
  await page.locator('#startBtn').tap();
  const cdp=await context.newCDPSession(page);
  await cdp.send('Performance.enable');
  const sample=async()=>{
   await cdp.send('HeapProfiler.collectGarbage');
   const metrics=Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(({name,value})=>[name,value]));
   return {heap:metrics.JSHeapUsedSize,nodes:metrics.Nodes,listeners:metrics.JSEventListeners,
    ...await page.evaluate(()=>({intervals:soakIntervals(),score,drops:groundDrops.length,shots:projectiles.length,effects:fx.length}))};
  };
  await page.evaluate(()=>{
   enterHuntingMap(8);p.x=365;p.y=405;p.hp=p.max=2000;
   level=25;
   huntSettings={radius:700,health:65,pickup:3};
   potions={'金創藥':50,'回春丹':50};
   if(!startAutoHunt())throw Error('cannot start soak fixture');
  });
  const start=await sample();
  assert.equal(start.intervals,1,'instrumented autosave interval');
  await page.evaluate(()=>{
   for(let i=0;i<10;i++){
    stopAutoHunt('切換檢查');
    if(!startAutoHunt())throw Error('hunt did not restart');
   }
  });
  const seconds=Number(process.env.GAME_TEST_SOAK_SECONDS||90);
  await page.waitForTimeout(seconds*1000);
  const end=await sample();
  assert.equal(end.intervals,start.intervals);
  assert.ok(end.listeners<=start.listeners+4);
  assert.ok(end.drops<=24&&end.shots<=64&&end.effects<=120&&end.score>start.score);
  console.log('real foreground mixed-pack soak',seconds,{start,end});
 }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
