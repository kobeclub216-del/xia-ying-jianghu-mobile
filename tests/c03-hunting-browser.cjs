const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright');

async function run(){
 const browser=await chromium.launch({executablePath:process.env.GAME_TEST_CHROMIUM||undefined});
 const base=process.env.GAME_TEST_URL||'http://127.0.0.1:8765';
 const inventoryRows=fs.readFileSync(require('node:path').join(__dirname,'../docs/C03-equipment-audit.md'),'utf8')
   .split('\n').slice(11).filter(line=>line.startsWith('| ')&&!line.startsWith('| ---')&&!line.startsWith('| 裝備 |'))
   .map(line=>line.split('|')[1].trim());
 try{
  for(const [job,skillKey] of [['劍俠','yude'],['遊俠','rapid'],['武者','sweep']]){
   const context=await browser.newContext({
    viewport:{width:Number(process.env.GAME_TEST_WIDTH||844),height:Number(process.env.GAME_TEST_HEIGHT||390)},
    isMobile:true,hasTouch:true
   });
   try{
    const page=await context.newPage();
    const soakSeconds=Number(process.env.GAME_TEST_SOAK_SECONDS||0);
    if(soakSeconds){
     await page.addInitScript(()=>{
      const set=window.setInterval.bind(window),clear=window.clearInterval.bind(window);
      const active=new Set();
      window.countHuntingIntervals=()=>active.size;
      window.setInterval=(...args)=>{const id=set(...args);active.add(id);return id;};
      window.clearInterval=id=>{active.delete(id);clear(id);};
     });
    }
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(new URL('a4-59-playtest.html',base).href);
    await page.locator('#homeNew').tap();
    await page.getByRole('button',{name:'建立角色',exact:true}).first().tap();
    await page.locator('#nameInput').fill('狩獵'+job);
    await page.locator('button[data-job="'+job+'"]').tap();
    await page.locator('#startBtn').tap();
    const game=page.locator('#game');
    await game.waitFor({state:'visible'});
    const tap=async(x,y)=>{
     const box=await game.boundingBox();
     await page.touchscreen.tap(box.x+x*box.width/1280,box.y+y*box.height/720);
    };
    const check=expression=>page.evaluate(expression);
    assert.equal(await check(`Object.keys(rewardRestrictions).filter(name=>rewardRestrictions[name].kind==='equipment').every(name=>!createItem(name,
     {tier:itemData[name].tier,atk:0,def:0},'online')&&!createItem(name,
     {tier:itemData[name].tier,atk:0,def:0},'offline')&&!createItem(name))`),true);

    await page.evaluate(()=>{
     enterHuntingMap(6);
     p.x=250;p.y=420;
     questStates.pineRegion={progress:0};
     questStates.firstPineCommission={progress:0};
     martialPoints=2;
     if(playerJob==='遊俠')learnRapid();
     if(playerJob==='武者')learnSweep();
     enemies=[makeHuntingEnemy('raider',450,420,11),makeHuntingEnemy('rarePine',460,420,12)];
     enemies[0].hp=18;
     enemies[1].hp=1;
     for(const enemy of enemies)enemy.down=120;
     window.rare=enemies[1];
     window.initialScore=score;
    });
    await tap(925,189);
    assert.equal(await check('huntPanel'),true);
    await tap(620,220);
    assert.equal(await check('huntSettings.radius'),700);
    await tap(620,290);
    assert.equal(await check('huntSettings.health'),65);
    await tap(770,444);
    await check('groundDrops.push({x:p.x,y:p.y,name:"銀狼之墜",quality:{tier:3,atk:0,def:1}})');
    await page.waitForFunction(()=>score>initialScore,{},{timeout:12000});
    assert.equal(await check('mapId'),6);
    assert.equal(await check('rare.hp'),1,'automated damage cannot hit a rare target');
    assert.equal(await check('inventory.some(id=>baseName(id)==="銀狼之墜")'),false);
    assert.equal(await check('groundDrops.some(drop=>drop.name==="銀狼之墜")'),true);
    assert.equal(await check('(()=>{const random=Math.random;Math.random=()=>.9999;try{return makeNamedLoot(rare,false).quality.tier}finally{Math.random=random}})()'),2);
    assert.equal(await check('questStates.firstPineCommission.progress'),0);
    assert.equal(await check('questStates.pineRegion.progress'),0);
    await page.waitForFunction(key=>martialGrowth[key].proficiency>0,skillKey,{timeout:12000});
    await tap(925,189);
    assert.equal(await check('huntSession'),null);
    const report=await check('lastHunt');
    assert.ok(report.kills>=1&&report.exp>=38&&report.silver>=19);
    assert.equal(report.map,6);
    assert.equal(report.reason,'已切回手動');
    if(job==='劍俠'){
     await check(`p.x=250;p.y=420;p.hp=p.max;p.attT=0;skillCD=10;
       swordPath.qidi=1;secondarySkill='qidi';secondaryCD=0;
       enemies=[makeHuntingEnemy('raider',490,420,11)];enemies[0].down=20;`);
     await tap(925,189);
     await tap(770,444);
     await page.waitForFunction(()=>martialGrowth.qidi.proficiency>0);
     await tap(925,189);
     await check('secondarySkill=null');
    }
    await page.evaluate(()=>{
     p.hp=50;potions={'金創藥':1,'回春丹':0};potionCD=0;
    });
    await tap(925,189);
    await tap(770,444);
    await page.waitForFunction(()=>!huntSession&&potions['金創藥']===0);
    assert.match(await check('huntNotice'),/補給耗盡/);
    assert.ok(await check('p.hp>=80'));
    await page.evaluate(()=>{potions['金創藥']=5;p.hp=p.max});
    await tap(925,189);
    await tap(770,444);
    await tap(200,560);
    assert.equal(await check('huntSession'),null,'manual touch cancels automatic movement');
    await tap(925,189);
    await tap(770,444);
    assert.equal(await check('gameHome.persist()'),true);
    await page.reload();
    await page.locator('#homeContinue').tap();
    await page.getByRole('button',{name:'進入江湖',exact:true}).tap();
    assert.equal(await check('huntSession'),null);
    assert.equal(await check('huntSettings.radius'),700);
    assert.match(await check('lastHunt.reason'),/已切回手動|分頁進入背景/);
    assert.ok(await check('Number.isInteger(lastHunt.seconds)'));
    await check('enterHuntingMap(9);p.x=240;p.y=410;p.hp=p.max');
    await tap(1082,189);
    await tap(770,445);
    assert.equal(await check('challengeRun'),null);
    assert.match(await check('challengeNotice'),/Lv.22/);
    await check('level=24;questStates.moonRegion={progress:0};');
    await tap(770,445);
    assert.equal(await check('challengeRun.phase'),'wave');
    assert.equal(await check('startAutoHunt()'),false);
    assert.equal(await check('travelWorld(worldMaps[9].portals[0])'),false);
    assert.deepEqual(await check('jianghuGame.snapshot().enemies.map(enemy=>enemy.monsterId)'),await check('challengeRun.field.enemies.map(enemy=>enemy.monsterId)'));
    assert.equal(await check('challengePrize(fieldChallenges[9],playerJob,()=>.08)'),null);
    assert.equal(await check('challengePrize(fieldChallenges[9],playerJob,()=>.079)'),await check('trialMoonWeapons[playerJob]'));
    const battleBefore=await check('[silver,forgeOre,exp,questStates.moonRegion.progress]');
    const defeat=async index=>{
     await page.evaluate(index=>{
      for(const enemy of enemies)enemy.down=120;
      const target=enemies[index];
      target.hp=1;p.x=target.x-53;p.y=target.y;p.face=1;p.attT=0;p.dodgeT=0;
     },index);
     await tap(1100,570);
     await page.waitForFunction(index=>enemies[index]?.hp<=0||challengeRun.phase!=='wave',index,{timeout:6000});
    };
    for(let i=0;i<3;i++)await defeat(i);
    await page.waitForFunction(()=>challengeRun.phase==='boss');
    await check('enemies[0].hp=Math.floor(enemies[0].max*.55);enemies[0].down=120');
    await page.waitForFunction(()=>challengeRun.reserve);
    assert.equal(await check('enemies[1].monsterId'),'frostArcher');
    await check('window.randomBeforeTrial=Math.random;Math.random=()=>.079');
    await defeat(1);
    await page.waitForFunction(()=>enemies[1].hp<=0);
    await defeat(0);
    await page.waitForFunction(()=>challengeRun.phase==='result');
    await check('Math.random=window.randomBeforeTrial');
    assert.deepEqual(await check('[silver,forgeOre,exp,questStates.moonRegion.progress]'),battleBefore);
    const prize=await check('challengeRun.reward');
    assert.ok(prize);
    assert.equal(await page.evaluate(name=>automaticGearAllowed(name,{tier:5}),prize),false);
    await check('window.originalTrialWrite=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error("trial refused")}');
    await tap(685,445);
    assert.match(await check('challengeNotice'),/存檔失敗/);
    assert.deepEqual(await check('[silver,forgeOre,exp,questStates.moonRegion.progress]'),battleBefore);
    assert.equal(await page.evaluate(name=>inventory.some(id=>baseName(id)===name),prize),false);
    await check('Storage.prototype.setItem=window.originalTrialWrite');
    await tap(685,445);
    assert.equal(await check('challengeRun'),null);
    assert.equal(await check('silver'),battleBefore[0]+300);
    assert.equal(await page.evaluate(name=>inventory.filter(id=>baseName(id)===name).length,prize),1);
    assert.equal(await check('claimFieldChallenge()'),false);
    console.log(job+' manual Moon waves, reinforcement, exclusive settlement and rollback passed');
    if(job==='劍俠'){
     assert.deepEqual((await check('Object.keys(itemData)')).sort(),inventoryRows.sort());
     const t=new Date('2026-12-23T03:00:00Z');
     await page.clock.setFixedTime(t);
     await check("potions={'金創藥':6,'回春丹':4}; p.hp=p.max");
     await tap(925,189);
     await tap(856,445);
     assert.equal(await check('offlineRecord.started'),t.getTime());
     assert.equal(await check('startAutoHunt()'),false);
     assert.equal(await check('startFieldChallenge()'),false);
     assert.equal(await check('travelWorld(worldMaps[9].portals[0])'),false);
     const frozen=await check('[p.x,p.y,exp,silver]');
     await tap(200,560);
     assert.deepEqual(await check('[p.x,p.y,exp,silver]'),frozen);
     await page.reload();
     await page.locator('#homeContinue').tap();
     await page.getByRole('button',{name:'進入江湖',exact:true}).tap();
     assert.equal(await check('offlineRecord.started'),t.getTime());
     assert.equal(await check('huntSession'),null);
     await tap(834,446);
     await page.locator('#dialogConfirm').tap();
     await page.getByRole('button',{name:'建立角色',exact:true}).first().tap();
     await page.locator('#nameInput').fill('另一角色');
     await page.locator('#startBtn').tap();
     assert.equal(await check('offlineRecord'),null);
     assert.equal(await check('silver'),0);
     await page.reload();
     await page.locator('#homeContinue').tap();
     await page.getByRole('article').filter({hasText:'狩獵劍俠'}).getByRole('button',{name:'進入江湖',exact:true}).tap();
     assert.equal(await check('offlineRecord.started'),t.getTime());
     await page.clock.setFixedTime(new Date(t.getTime()-1000));
     await tap(655,445);
     assert.match(await check('offlineNotice'),/系統時間/);
     await page.clock.setFixedTime(new Date(t.getTime()+24*60*60*1000));
     assert.equal(await check('currentOfflineRewards().elapsed'),7200000);
     assert.equal(await check('currentOfflineRewards().kills'),10);
     assert.equal(await check('planOfflineHunt(offlineRecord,Date.now(),1,potions,jobProfile().starter).kills'),5);
     const projected=await check('currentOfflineRewards()');
     const before=await check('JSON.parse(JSON.stringify(jianghuGame.snapshot()))');
     await check('window.originalOfflineWrite=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error("offline refused")}');
     await tap(655,445);
     assert.match(await check('offlineNotice'),/結算已撤回/);
     const rolledBack=await check('jianghuGame.snapshot()');
     for(const key of ['inventory','silver','forgeOre','level','exp','potions','offlineRecord','nextItemId','martialGrowth']){
      assert.deepEqual(rolledBack[key],before[key],key);
     }
     await check('Storage.prototype.setItem=window.originalOfflineWrite');
     await tap(655,445);
     assert.equal(await check('offlineRecord'),null);
     assert.equal(await check('settleOfflineHunt()'),false);
     assert.equal(await check('silver'),before.silver+projected.silver);
     assert.equal(await check('inventory.length'),before.inventory.length+projected.items.length);
     assert.ok(await page.evaluate(({index})=>inventory.slice(index).every(id=>automaticGearAllowed(baseName(id),qualityOf(id))),{index:before.inventory.length}));
     await page.reload();
     await page.locator('#homeContinue').tap();
     await page.getByRole('article').filter({hasText:'狩獵劍俠'}).getByRole('button',{name:'進入江湖',exact:true}).tap();
     assert.equal(await check('offlineRecord'),null);
     assert.equal(await check('silver'),before.silver+projected.silver);
     console.log('offline clock rollback, capped duration, supply and bag limits, rejection and single settlement passed');
     const endurance=await page.evaluate(()=>{
      enterHuntingMap(6);
      p.x=365;p.y=400;p.hp=p.max=50000;
      potions={'金創藥':10,'回春丹':0};huntSettings.pickup=2;
      enemies=[makeHuntingEnemy('raider',450,400,11)];
      const baseline=score;
      const localStart=performance.now();
      if(!startAutoHunt())throw Error('cannot begin endurance fixture');
      for(let frame=0;frame<27000;frame++){
       if(!huntSession)throw Error('unexpected endurance stop '+huntNotice);
       update(1/30);
      }
      return {seconds:900,costMs:Math.round(performance.now()-localStart),loot:groundDrops.length,
       effects:fx.length,projectiles:projectiles.length,score:score-baseline,mapId};
     });
     assert.equal(endurance.mapId,6);
     assert.ok(endurance.score>80,'multiple kills confirm hunting respawn');
     assert.ok(endurance.loot<=24&&endurance.effects<80&&endurance.projectiles<50);
     console.log('15-minute accelerated hunting fixture',endurance);
     if(soakSeconds){
      const cdp=await context.newCDPSession(page);
      await cdp.send('Performance.enable');
      const sample=async()=>{
       const metrics=Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(metric=>[metric.name,metric.value]));
       return {heap:metrics.JSHeapUsedSize,nodes:metrics.Nodes,listeners:metrics.JSEventListeners,intervals:await check('countHuntingIntervals()'),live:await check('[groundDrops.length,fx.length,projectiles.length,score]')};
      };
      const start=await sample();
      await page.waitForTimeout(soakSeconds*1000);
      const end=await sample();
      assert.ok(await check('huntSession'));
      assert.ok(end.live[3]>start.live[3]);
      assert.ok(end.live[0]<=24&&end.live[1]<80&&end.live[2]<50);
      assert.ok(end.listeners<=start.listeners);
      assert.equal(end.intervals,start.intervals);
      assert.ok(end.nodes<=start.nodes+20,"DOM node count stays bounded after garbage collection");
      console.log('foreground Chromium soak',soakSeconds,{start,end});
     }
     await check('p.hp=0;update(.01)');
     assert.equal(await check('huntSession'),null);
     assert.equal(await check('gameOver'),true);
     await tap(640,550);
     await check('p.x=365;p.y=400;while(inventory.length<BAG_CAPACITY)createItem("粗製鐵劍")');
     await tap(925,189);
     await tap(770,444);
     assert.equal(await check('huntSession'),null);
     assert.match(await check('huntNotice'),/背包/);
     await tap(480,445);
     await check('discardItem(inventory.at(-1));startAutoHunt()');
     assert.ok(await check('huntSession'));
     await check('enterHuntingMap(7)');
     assert.equal(await check('huntSession'),null);
     await check(`p.x=365;startAutoHunt();
       Object.defineProperty(document,'hidden',{configurable:true,value:true});
       document.dispatchEvent(new Event('visibilitychange'));
       delete document.hidden;`);
     assert.equal(await check('huntSession'),null);
     await check('enterHuntingMap(9);p.x=1170;p.y=410;questStates.moonRegion={progress:0}');
     assert.equal(await check('nextQuestPortal(9,10)'),null);
     assert.equal(await check('acceptQuest("starPass","traveler")'),false);
     const cdp=await context.newCDPSession(page);
     const tryPortal=async()=>{
      const box=await game.boundingBox();
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{
       x:box.x+252*box.width/1280,y:box.y+560*box.height/720
      }]});
      await page.waitForFunction(()=>mapId===10||chestNoticeT>0);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     };
     await tryPortal();
     assert.equal(await check('mapId'),9);
     assert.match(await check('chestNotice'),/回報玄月秘聞/);
     await check('questStates.moonRegion={progress:40,bossDone:true,claimed:true};chestNoticeT=0');
     assert.equal(await check('nextQuestPortal(9,10)'),10);
     await tryPortal();
     assert.equal(await check('mapId'),10);
     assert.ok(await check('enemies.some(enemy=>enemy.monsterId==="passWarden")'));
     await page.reload();
     await page.locator('#homeContinue').tap();
     await page.getByRole('article').filter({hasText:'狩獵劍俠'}).getByRole('button',{name:'進入江湖',exact:true}).tap();
     assert.equal(await check('mapId'),10);
     await check('level=24;p.hp=p.max;p.x=520;p.y=525;enemies.forEach(e=>e.down=60)');
     await tap(640,180);
     assert.equal(await check('openedChests.passWrit'),true);
     assert.equal(await check('acceptQuest("starPass","traveler")'),true);
     await check(`for(let i=0;i<12;i++)questEvent('kill','passScout',10);
       p.x=560;p.y=415;const target=enemies.find(e=>e.boss);
       target.hp=1;target.down=60;target.x=p.x+50;target.y=p.y;
       p.face=1;Math.randomBeforePass=Math.random;Math.random=()=>.079;`);
     await tap(1100,570);
     await page.waitForFunction(()=>questStates.starPass?.bossDone===true);
     await check('Math.random=Math.randomBeforePass');
     assert.equal(await check('questStates.starPass.bossDone'),true);
     assert.equal(await check('groundDrops.some(drop=>drop.name==="落星玄符")'),true);
     assert.equal(await check('automaticGearAllowed("落星玄符",{tier:5})'),false);
     await check('enterVillage();openQuests("traveler")');
     const questIndex=await check('questRows().findIndex(q=>q.id==="starPass")');
     assert.ok(questIndex>=0);
     for(let i=0;i<Math.floor(questIndex/3);i++)await tap(925,535);
     const beforePass=await check('silver');
     await tap(650,230+100*(questIndex%3));
     assert.equal(await check('questStates.starPass.claimed'),true);
     assert.equal(await check('silver'),beforePass+650);
     await tap(650,230+100*(questIndex%3));
     assert.equal(await check('silver'),beforePass+650);
     console.log('Star Pass locked/unlocked touch portal, reload, exploration, Boss drop and one-time report passed');

    }
    assert.deepEqual(errors,[]);
    console.log(job+' online movement, weapons, skills, pickup boundary, potion and reload passed');
   }finally{await context.close();}
  }
 }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
