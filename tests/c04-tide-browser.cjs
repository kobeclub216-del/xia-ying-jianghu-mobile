const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function run(){
 const browser=await chromium.launch({executablePath:process.env.GAME_TEST_CHROMIUM||undefined});
 try{
  const page=await browser.newPage({
   viewport:{width:Number(process.env.GAME_TEST_WIDTH||844),height:Number(process.env.GAME_TEST_HEIGHT||390)},
   isMobile:true,hasTouch:true
  });
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(new URL('a4-59-playtest.html',process.env.GAME_TEST_URL||'http://127.0.0.1:8765').href);
  await page.locator('#homeNew').tap();
  await page.getByRole('button',{name:'建立角色',exact:true}).first().tap();
  await page.locator('#nameInput').fill('蘆灣測試');
  await page.locator('#startBtn').tap();
  const game=page.locator('#game');
  await game.waitFor({state:'visible'});
  const tap=async(x,y)=>{
   const box=await game.boundingBox();
   await page.touchscreen.tap(box.x+x*box.width/1280,box.y+y*box.height/720);
  };
  const check=expression=>page.evaluate(expression);
  const stepThroughPortal=()=>check('p.x=1178;p.y=410;joy.dx=1;update(.016);resetJoy();mapId');
  await check('enterHuntingMap(10);level=28;');
  assert.equal(await stepThroughPortal(),10);
  assert.match(await check('chestNotice'),/落星隘巡關/);
  await check('questStates.starPass={progress:12,bossDone:true,claimed:true};');
  assert.equal(await stepThroughPortal(),11);
  assert.deepEqual(await check('[tideFooting({x:625,y:300}),tideFooting({x:625,y:410}),tideFooting({x:500,y:300})]'),[.57,1,1]);
  await page.reload();
  await page.locator('#homeContinue').tap();
  await page.getByRole('button',{name:'進入江湖',exact:true}).tap();
  assert.equal(await check('mapId'),11);
  await check('p.x=270;p.y=408;');
  const talk=async()=>{
   await tap(270,370);
   await tap(900,457);
   await tap(900,457);
   assert.equal(await check('questNPC'),'ferryman');
  };
  await talk();
  const openObjective=async id=>{
   await page.evaluate(id=>{
    const {x,y}=chestCatalog.find(entry=>entry.id===id);
    p.x=x;p.y=y;
   },id);
   await tap(630,184);
  };
  await tap(875,235);
  assert.equal(await check('questStates.tideRoute.progress'),0);
  await tap(875,335);
  assert.equal(await check('questStates.tideSurvey.progress'),0);
  await tap(970,149);
  await openObjective('tideWest');
  await openObjective('tideEast');
  await check('window.realWrite=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error("tide rejected")}');
  await openObjective('tideLedger');
  assert.equal(await check('!!openedChests.tideLedger'),false);
  await check('Storage.prototype.setItem=window.realWrite');
  await openObjective('tideLedger');
  assert.equal(await check('openedChests.tideLedger'),true);
  const firstSilver=await check('silver');
  await openObjective('tideLedger');
  assert.equal(await check('silver'),firstSilver);
  await check('p.x=460;p.y=300;potions["金創藥"]=4;');
  await tap(925,189);
  await tap(768,447);
  assert.equal(await check('Boolean(huntSession)'),true);
  await check(`(()=>{
   const boss=enemies.find(enemy=>enemy.monsterId==='tideKeeper');
   const hp=boss.hp;damageEnemy(boss,10000,0,0);
   if(hp!==boss.hp)throw Error('automated boss damage');
   const first=enemies.find(enemy=>enemy.monsterId==='tideRunner');
   damageEnemy(first,10000,0,0);
  })()`);
  assert.equal(await check('questStates.tideRoute.progress'),0);
  await tap(925,189);
  await check(`(()=>{
   for(let i=0;i<6;i++)damageEnemy(makeHuntingEnemy('tideRunner',450,350,27),10000,0,0);
   const boss=enemies.find(enemy=>enemy.monsterId==='tideKeeper');
   const random=Math.random;Math.random=()=>.05;
   try{damageEnemy(boss,10000,0,0)}finally{Math.random=random}
   const drop=groundDrops.find(drop=>drop.name==='渡潮束帶');
   p.x=drop.x;p.y=drop.y;pickupGroundDrops();
   p.x=270;p.y=408;
  })()`);
  assert.equal(await check('inventory.some(id=>baseName(id)==="渡潮束帶")'),true);
  assert.equal(await check('questTrackerLocation(questCatalog.find(q=>q.id==="tideRoute"))'),'蘆灣渡・梁渡翁');
  await talk();
  await tap(875,235);
  await tap(875,335);
  assert.equal(await check('questStates.tideRoute.claimed&&questStates.tideSurvey.claimed'),true);
  await tap(870,434);
  assert.equal(await check('questStates.dailyTide.progress'),0);
  await tap(970,149);
  await check(`(()=>{
   for(let i=0;i<4;i++)damageEnemy(makeHuntingEnemy('tideBow',450,350,28),10000,0,0);
   p.x=270;p.y=408;
  })()`);
  await talk();
  const beforeDaily=await check('[silver,forgeOre]');
  await tap(870,433);
  assert.equal(await check('questStates.dailyTide.claimed'),true);
  assert.deepEqual(await check('[silver,forgeOre]'),[beforeDaily[0]+330,beforeDaily[1]+8]);
  await page.reload();
  await page.locator('#homeContinue').tap();
  await page.getByRole('button',{name:'進入江湖',exact:true}).tap();
  assert.deepEqual(await check('[mapId,questStates.tideRoute.claimed,questStates.tideSurvey.claimed,openedChests.tideLedger]'),[11,true,true,true]);
  await check('p.x=100;p.y=410;joy.dx=-1;update(.016);resetJoy();');
  assert.equal(await check('mapId'),10);
  assert.deepEqual(errors,[]);
  console.log('Tide Crossing: touch NPC/quests, shallows, autos excluded, manual boss drop, rollback and reload passed');
 }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
