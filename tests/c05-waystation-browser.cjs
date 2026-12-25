const assert=require('node:assert/strict');
const {chromium}=require('playwright');

async function run(){
 const browser=await chromium.launch({executablePath:process.env.GAME_TEST_CHROMIUM||undefined});
 try{
  const page=await browser.newPage({
   viewport:{width:Number(process.env.GAME_TEST_WIDTH||844),height:Number(process.env.GAME_TEST_HEIGHT||390)},hasTouch:true,isMobile:true
  });
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(new URL('a4-59-playtest.html',process.env.GAME_TEST_URL||'http://127.0.0.1:8765').href);
  await page.locator('#homeNew').tap();
  await page.getByRole('button',{name:'建立角色',exact:true}).first().tap();
  await page.locator('#nameInput').fill('驛站行者');
  await page.locator('#startBtn').tap();
  const tap=async(x,y)=>{
   const box=await page.locator('#game').boundingBox();
   await page.touchscreen.tap(box.x+x*box.width/1280,box.y+y*box.height/720);
  };
  const check=expression=>page.evaluate(expression);
  const openMap=async()=>{
   await tap(1210,57);
   await tap(834,57);
   assert.equal(await check('worldMapOpen'),true);
   await tap(570,154);
   assert.equal(await check('waystationPanel'),true);
  };
  const pineRow=()=>tap(915,180+5*33+14);
  await check('enterVillage();p.x=447;p.y=492;');
  await openMap();
  await pineRow();
  assert.match(await check('waystationNotice'),/尚未探索/);
  await check('questStates.pineRegion={progress:20,claimed:true}');
  await pineRow();
  assert.equal(await check('mapId'),3,'completing a quest alone cannot unlock an unexplored area');
  await check('enterHuntingMap(6);captureRegion();enterVillage();p.x=447;p.y=492;');
  assert.equal(await check('waystationUnlocked(6)'),true);
  assert.match(await check('worldAreaProgress(6)'),/委託完成/);
  await check('p.x=310;p.y=323');
  await pineRow();
  assert.match(await check('waystationNotice'),/前往已開放/);
  await check('p.x=447;p.y=492;p.attT=.1');
  await pineRow();
  assert.match(await check('waystationNotice'),/戰鬥/);
  await check('p.attT=0;window.priorPosition={...regionStates[6].enemies[0]};Object.assign(regionStates[6].enemies[0],{x:180,y:525,alert:true});');
  await pineRow();
  assert.match(await check('waystationNotice'),/目的驛站附近有敵人/);
  await check('Object.assign(regionStates[6].enemies[0],window.priorPosition);');
  await check('window.hardWrite=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error("station refusal")}');
  await pineRow();
  assert.match(await check('waystationNotice'),/已返回原驛站/);
  assert.deepEqual(await check('[mapId,p.x,p.y,worldMapOpen]'),[3,447,492,true]);
  await check('Storage.prototype.setItem=window.hardWrite');
  await pineRow();
  assert.deepEqual(await check('[mapId,p.x,p.y,worldMapOpen]'),[6,161,527,false]);
  await page.reload();
  await page.locator('#homeContinue').tap();
  await page.getByRole('button',{name:'進入江湖',exact:true}).tap();
  assert.deepEqual(await check('[mapId,waystationUnlocked(3),waystationUnlocked(6)]'),[6,true,true]);
  await check('level=14;p.x=210;p.y=410;');
  assert.equal(await check('startAutoHunt()'),true);
  assert.equal(await check('takeWaystation(3)'),false);
  assert.equal(await check('mapId'),6);
  await check('stopAutoHunt("驗證完成");');
  assert.equal(await check('startFieldChallenge()'),true);
  assert.equal(await check('takeWaystation(3)'),false);
  assert.equal(await check('mapId'),6);
  await check('leaveFieldChallenge();p.x=161;p.y=527;');
  await openMap();
  await tap(915,180+33+14);
  assert.deepEqual(await check('[mapId,p.x,p.y]'),[3,447,492]);
  await tap(928,57);
  await page.getByRole('button',{name:'儲存並返回',exact:true}).tap();
  await page.getByRole('button',{name:'建立角色',exact:true}).first().tap();
  await page.locator('#nameInput').fill('另一行者');
  await page.locator('#startBtn').tap();
  assert.deepEqual(await check('[mapId,waystationUnlocked(3),waystationUnlocked(6)]'),[1,false,false]);
  assert.deepEqual(errors,[]);
  console.log('Waystation touch map, locks, normal travel, rejection rollback, combat exclusions and character isolation passed');
 }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
