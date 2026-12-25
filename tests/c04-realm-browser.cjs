const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function run(){
 const browser=await chromium.launch({executablePath:process.env.GAME_TEST_CHROMIUM||undefined});
 try{
  for(const [job,difficulty] of [['劍俠',0],['遊俠',1],['武者',1]]){
   const context=await browser.newContext({
    viewport:{width:Number(process.env.GAME_TEST_WIDTH||844),height:Number(process.env.GAME_TEST_HEIGHT||390)},
    isMobile:true,hasTouch:true
   });
   const page=await context.newPage();
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.goto(new URL('a4-59-playtest.html',process.env.GAME_TEST_URL||'http://127.0.0.1:8765').href);
   await page.locator('#homeNew').tap();
   await page.getByRole('button',{name:'建立角色',exact:true}).first().tap();
   await page.locator('#nameInput').fill('霜印'+job);
   await page.locator('button[data-job="'+job+'"]').tap();
   await page.locator('#startBtn').tap();
   const game=page.locator('#game');
   await game.waitFor({state:'visible'});
   const tap=async(x,y)=>{
    const box=await game.boundingBox();
    await page.touchscreen.tap(box.x+x*box.width/1280,box.y+y*box.height/720);
   };
   const check=expression=>page.evaluate(expression);
   await check('enterHuntingMap(10);level=24;p.max=p.hp=330;');
   await tap(1082,189);
   await tap(770,445);
   assert.match(await check('challengeNotice'),/落星/);
   await check('questStates.starPass={claimed:true};');
   await tap(770,445);
   assert.match(await check('challengeNotice'),/Lv.25/);
   await check('level=28;p.max=p.hp=370;window.realRandom=Math.random;Math.random=()=>.01;');
   if(difficulty)await tap(780,366);
   await tap(770,445);
   assert.equal(await check('startAutoHunt()'),false);
   assert.equal(await check('startOfflineHunt()'),false);
   await tap(1082,189);
   assert.equal(await check('challengeRun'),null);
   await tap(1082,189);
   await tap(770,445);
   await check('p.hp=0');
   await page.waitForFunction(()=>gameOver&&challengeRun===null);
   await check('gameOver=false;p.hp=p.max;');
   await tap(1082,189);
   await tap(770,445);
   const defeat=async index=>{
    await page.waitForFunction(()=>playerHurtT===0);
    await page.evaluate(index=>{
     for(const enemy of enemies)enemy.down=120;
     const target=enemies[index];
     target.hp=1;p.x=target.x-53;p.y=target.y;p.face=1;p.attT=p.dodgeT=0;
    },index);
    await tap(1100,570);
   };
   for(let wave=0;wave<2;wave++){
    const waveSize=await check('enemies.length');
    for(let i=0;i<waveSize;i++){
     await defeat(i);
     await page.waitForFunction(([wave,index])=>challengeRun.phase!=='wave'||challengeRun.waveIndex!==wave||enemies[index]?.hp<=0,[wave,i]);
    }
    await page.waitForFunction(wave=>challengeRun.phase==='boss'||challengeRun.waveIndex>wave,wave);
   }
   assert.equal(await check('challengeRun.phase'),'boss');
   await check('enemies[0].down=120;damageEnemy(enemies[0],10000,0,0);');
   await page.waitForFunction(()=>challengeRun.shield);
   assert.equal(await check('enemies.length'),difficulty+2);
   assert.equal(await check('(()=>{const hp=enemies[0].hp;damageEnemy(enemies[0],10000,0,0);return enemies[0].hp===hp})()'),true);
   for(let i=1;i<=difficulty+1;i++){
    await defeat(i);
    await page.waitForFunction(index=>enemies[index]?.hp<=0,i);
   }
   await page.waitForFunction(()=>!challengeRun.shield);
   const ring=await check(`(()=>{
    const run=challengeRun,boss=enemies[0];
    p.x=400;p.y=400;invuln=0;run.ringWait=0;
    updateRealmBoss(run,boss,0);
    const created=run.ring.x===400&&run.ring.seconds>1;
    const hp=p.hp;p.x=640;
    updateRealmBoss(run,boss,2);
    const evaded=p.hp===hp&&run.ring===null;
    run.ringWait=0;
    updateRealmBoss(run,boss,0);
    updateRealmBoss(run,boss,2);
    return [created,evaded,p.hp<hp,boss.down>=1.15];
   })()`);
   assert.deepEqual(ring,[true,true,true,true]);
   await defeat(0);
   await page.waitForFunction(()=>challengeRun?.phase==='result');
   assert.equal(await check('challengeRun.reward'),difficulty?'秘境玄衣':'霜印佩');
   assert.equal(await check('challengePrize(challengeRun.config,playerJob,()=>challengeRun.config.chance)'),null);
   const before=await check('[silver,exp,forgeOre,nextItemId]');
   await check('while(inventory.length<BAG_CAPACITY)createItem(jobProfile().starter); window.clearSlot=inventory.at(-1);');
   await tap(685,445);
   assert.match(await check('challengeNotice'),/背包已滿/);
   await check('undoRewardItem(window.clearSlot,nextItemId);window.expected=[silver,exp,forgeOre,nextItemId];window.realWrite=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error("realm rejected")}');
   await tap(685,445);
   assert.match(await check('challengeNotice'),/存檔失敗/);
   assert.deepEqual(await check('realmTraining'),{jade:0,scroll:false,learned:false});
   assert.deepEqual(await check('[silver,exp,forgeOre,nextItemId]'),await check('window.expected'));
   await check('Storage.prototype.setItem=window.realWrite;Math.random=window.realRandom');
   await tap(685,445);
   assert.equal(await check('challengeRun'),null);
   assert.deepEqual(await check('realmTraining'),{jade:difficulty?2:1,scroll:true,learned:false});
   assert.equal(await check('claimFieldChallenge()'),false);
   assert.equal(await check('silver'),before[0]+(difficulty?400:320));
   await page.reload();
   await page.locator('#homeContinue').tap();
   await page.getByRole('button',{name:'進入江湖',exact:true}).tap();
   assert.equal(await check('mapId'),10);
   assert.equal(await check('challengeRun'),null);
   assert.equal(await check('inventory.filter(id=>baseName(id)==="霜印佩"||baseName(id)==="秘境玄衣").length'),1);
   assert.deepEqual(await check('realmTraining'),{jade:difficulty?2:1,scroll:true,learned:false});
   assert.equal(await check('["frost-jade","frost-sword","frost-bow","frost-spear"].every(id=>["online","offline","field"].every(source=>!rewardAllowed(id,rewardRestrictions[id].kind,source)))'),true);
   assert.match(await check('learnRealmManual()'),/武學 Lv.5/);
   await check(`(()=>{
    martialPoints=5;
    if(playerJob==='遊俠')learnRapid();
    if(playerJob==='武者')learnSweep();
    martialGrowth[realmManuals[playerJob].skill].level=5;
    realmTraining.jade=3;silver=700;
    window.realWrite=Storage.prototype.setItem;
    Storage.prototype.setItem=()=>{throw Error("manual rejected")};
    martialOpen=true;martialTab=jobProfile().tab;
   })()`);
   await tap(823,570);
   assert.match(await check('martialNotice'),/撤回/);
   assert.deepEqual(await check('[realmTraining.jade,silver,realmTraining.learned]'),[3,700,false]);
   await check('Storage.prototype.setItem=window.realWrite');
   await tap(823,570);
   assert.deepEqual(await check('[realmTraining.jade,silver,realmTraining.learned]'),[0,200,true]);
   const effects=await check(`(()=>{
    p.hp=p.max;p.x=500;p.y=400;sweepCD=3.5;
    const first=[realmManualDamage({x:400,y:400},100),realmManualDamage({x:800,y:400},100),realmManualDefense(100)];
    huntSession={};
    try{return [first,realmManualDamage({x:400,y:400},100),realmManualDamage({x:800,y:400},100),realmManualDefense(100)]}
    finally{huntSession=null}
   })()`);
   assert.deepEqual(effects,[job==='劍俠'?[106,100,100]:job==='遊俠'?[100,106,100]:[100,100,92],100,100,100]);
   assert.deepEqual(errors,[]);
   console.log(job,'realm',difficulty,'two waves, seal guard, ring dodge/hit, death/exit, capacity, write rollback and reload passed');
   await context.close();
  }
 }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
