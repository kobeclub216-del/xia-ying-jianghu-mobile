// Optional pacing check. Reads Canvas state for observation and uses touch for gameplay.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const profiles={
  sword:{job:'劍俠',weapon:'青鋼長劍',range:96,vertical:65},
  bow:{job:'遊俠',weapon:'青木長弓',range:500,vertical:240},
  spear:{job:'武者',weapon:'精鐵長槍',range:175,vertical:85}
};
const profile=profiles[process.env.GAME_TEST_JOB || 'sword'];
assert.ok(profile,'GAME_TEST_JOB must be sword, bow or spear');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.GAME_TEST_CHROMIUM || undefined});
  try{
    const context=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
    const page=await context.newPage(), touch=await context.newCDPSession(page);
    await page.goto(new URL('a4-59-playtest.html', process.env.GAME_TEST_URL || 'http://127.0.0.1:8765').href);
    await page.locator('#homeNew').tap();
    await page.getByRole('button',{name:'建立角色',exact:true}).first().tap();
    await page.locator('#nameInput').fill('自然'+profile.job);
    await page.locator('button[data-job="'+profile.job+'"]').tap();
    await page.locator('#startBtn').tap();
    const box=await page.locator('#game').boundingBox();
    const point=(x,y)=>({x:box.x+x*box.width/1280,y:box.y+y*box.height/720});
    const tap=async (x,y)=>{const a=point(x,y);await page.touchscreen.tap(a.x,a.y)};
    const move=async(dx,dy,ms=115)=>{
      const magnitude=Math.hypot(dx,dy);
      if(magnitude<1)return;
      const x=170+83*dx/magnitude, y=560+83*dy/magnitude;
      await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point(x,y)]});
      await new Promise(resolve=>setTimeout(resolve,ms));
      await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    };
    const read=()=>page.evaluate(()=>({
      x:p.x,y:p.y,face:p.face,hp:p.hp,max:p.max,level,mapId,stage,win,gameOver,skillCD,att:p.attT,
      enemies:enemies.filter(e=>e.hp>0&&!e.returning).map(({x,y,hp,chargeT})=>({x,y,hp,chargeT})),
      loot:loot&&!loot.picked?{x:loot.x,y:loot.y}:null,
      potions:potions['金創藥'],potionCD,portals:worldMaps[mapId].portals,
      progress:questStates.firstPineCommission?.progress,
      equipped:baseName(equipped), reward:questStates.firstPineCommission?.rewardId
    }));
    const approach=async(s,x,y)=>move(x-s.x,(y-s.y)/.72,Math.max(55,Math.min(290,Math.hypot(x-s.x,y-s.y)*3.4)));
    let deaths=0,lastStage,finishingLevel;
    const startedAt=Date.now();
    const fight=async s=>{
      if(s.hp<s.max-30&&s.potions&&!s.potionCD){await tap(1080,125);return}
      if(s.att>0){await new Promise(resolve=>setTimeout(resolve,80));return}
      const enemy=s.enemies.sort((a,b)=>Math.hypot(a.x-s.x,a.y-s.y)-Math.hypot(b.x-s.x,b.y-s.y))[0];
      if(!enemy)return;
      const dx=enemy.x-s.x,dy=enemy.y-s.y;
      if(Math.abs(dx)>12&&Math.sign(dx)!==s.face){await move(dx,0,65);return}
      if(profile===profiles.sword&&s.skillCD<=0&&dx*s.face>=0&&Math.hypot(dx,dy)<190){await tap(1030,450);return}
      if(Math.abs(dx)<profile.range&&Math.abs(dy)<profile.vertical){await tap(1100,570);return}
      await approach(s,enemy.x,enemy.y);
    };
    const deadline=Date.now()+170000;
    const until=async (done,step)=>{
      while(Date.now()<deadline){
        const s=await read();
        if(done(s))return s;
        if(s.gameOver){deaths++;await tap(640,550);continue}
        await step(s);
      }
      throw Error('自然流程逾時 '+JSON.stringify(await read()));
    };
    const travel=async (destination)=>until(s=>s.mapId===destination,async s=>{
      const portal=s.portals.find(p=>p.to===destination);
      assert.ok(portal);
      await approach(s,portal.x,portal.y);
    });
    await until(s=>s.mapId===2,async s=>{
      if(lastStage!==s.stage){lastStage=s.stage;console.log('Stage',s.stage,'level',s.level)}
      if(s.win){finishingLevel=s.level;await tap(640,555);return}
      if(s.enemies.length)await fight(s);
      else if(s.loot)await approach(s,s.loot.x,s.loot.y);
      else await approach(s,1210,330);
    });
    await travel(3);
    const talk=async()=>{
      await until(s=>Math.hypot(s.x-1050,s.y-250)<85,async s=>approach(s,1050,280));
      await tap(1050,250);await tap(910,460);await tap(910,460);
    };
    await talk();
    assert.equal(await page.evaluate(()=>questRows()[0].id),'firstPineCommission');
    await tap(910,230);
    await tap(950,145);
    for(const map of [2,4,5,6])await travel(map);
    const arrivalLevel=(await read()).level;
    await until(s=>s.progress===3,async s=>{
      if(s.mapId===6)await fight(s);
      else {
        const portal=s.portals?.find(exit=>exit.to===6);
        assert.ok(portal,'keep the hunt in or next to 赤松林');
        await approach(s,portal.x,portal.y);
      }
    });
    const clearLevel=(await read()).level;
    for(const map of [5,4,2,3])await travel(map);
    await talk();
    await tap(910,230);
    const reward=(await read()).reward;
    assert.ok(reward);
    await tap(910,230);
    await tap(980,475);
    assert.equal((await read()).equipped,profile.weapon);
    assert.equal(await page.evaluate(()=>questStates.firstPineCommission.finished),true);
    await tap(1116,57);
    await talk();
    assert.ok(await page.evaluate(()=>questRows().some(quest=>quest.id==='pineRegion')));
    console.log(JSON.stringify({job:profile.job,finishingLevel,arrivalLevel,clearLevel,deaths,reward,seconds:Math.round((Date.now()-startedAt)/1000)}));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
