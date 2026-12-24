const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function run(){
 const browser=await chromium.launch({executablePath:process.env.GAME_TEST_CHROMIUM||undefined});
 const base=process.env.GAME_TEST_URL||'http://127.0.0.1:8765';
 try{
  for(const [job,skillKey] of [['劍俠','yude'],['遊俠','rapid'],['武者','sweep']]){
   const context=await browser.newContext({
    viewport:{width:Number(process.env.GAME_TEST_WIDTH||844),height:Number(process.env.GAME_TEST_HEIGHT||390)},
    isMobile:true,hasTouch:true
   });
   try{
    const page=await context.newPage();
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
    await tap(470,54);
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
    await tap(470,54);
    assert.equal(await check('huntSession'),null);
    await page.evaluate(()=>{
     p.hp=50;potions={'金創藥':1,'回春丹':0};potionCD=0;
    });
    await tap(470,54);
    await tap(770,444);
    await page.waitForFunction(()=>!huntSession&&potions['金創藥']===0);
    assert.match(await check('huntNotice'),/補給耗盡/);
    assert.ok(await check('p.hp>=80'));
    await page.evaluate(()=>{potions['金創藥']=5;p.hp=p.max});
    await tap(470,54);
    await tap(770,444);
    await tap(200,560);
    assert.equal(await check('huntSession'),null,'manual touch cancels automatic movement');
    await tap(470,54);
    await tap(770,444);
    assert.equal(await check('gameHome.persist()'),true);
    await page.reload();
    await page.locator('#homeContinue').tap();
    await page.getByRole('button',{name:'進入江湖',exact:true}).tap();
    assert.equal(await check('huntSession'),null);
    assert.equal(await check('huntSettings.radius'),700);
    assert.deepEqual(errors,[]);
    console.log(job+' online movement, weapons, skills, pickup boundary, potion and reload passed');
   }finally{await context.close();}
  }
 }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
