// Optional paired benchmark using checkpoints produced by a4-73-natural-play.cjs.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');

async function run(){
 const base=new URL(process.env.GAME_TEST_URL||'http://127.0.0.1:8765');
 const dir=process.env.GAME_TEST_CHECKPOINT_DIR;
 assert.ok(dir,'GAME_TEST_CHECKPOINT_DIR must contain natural-play checkpoints');
 const browser=await chromium.launch({executablePath:process.env.GAME_TEST_CHROMIUM||undefined});
 try{
  for(const name of ['sword','bow-candidate','spear']){
   const checkpoint=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8'));
   for(const entry of checkpoint.storage.origins)entry.origin=base.origin;
   const context=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,storageState:checkpoint.storage});
   try{
    const page=await context.newPage();
    await page.goto(new URL('a4-59-playtest.html',base).href);
    await page.locator('#homeContinue').tap();
    await page.getByRole('article').filter({hasText:'自然'+checkpoint.job})
     .getByRole('button',{name:'進入江湖',exact:true}).tap();
    const result=await page.evaluate(()=>{
     const snapshot=JSON.parse(JSON.stringify(jianghuGame.snapshot()));
     const random=Math.random;
     const originalHurt=hurtPlayer;
     let seed,damage;
     Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32);
     hurtPlayer=(...args)=>{const before=p.hp;originalHurt(...args);damage+=before-p.hp;};
     const gearNames={weapon:baseName(equipped),armor:Object.values(gear).map(baseName)};
     function reset(region){
      seed=5805;damage=0;
      jianghuGame.restore(JSON.parse(JSON.stringify(snapshot)));
      regionStates={};enterHuntingMap(region);
      p.x=240;p.y=410;p.hp=p.max;
      huntSettings={radius:700,health:65,pickup:3};
     }
     const medicine=()=>Object.values(potions).reduce((sum,value)=>sum+value,0);
     const itemSummary=()=>({level,gear:gearNames,medicine:{...potions}});
     const manual=region=>{
      reset(region);
      const startMedicine=medicine();
      if(region===9&&!startFieldChallenge())throw Error('Moon challenge unavailable on this checkpoint');
      if(region!==9)enemies=enemies.filter(enemy=>!enemy.boss);
      const initial=enemies.slice();
      let frame=0,firstKill=null;
      const defeated=new Set();
      for(;frame<120*60&&!gameOver;frame++){
       if(region===9?challengeRun?.phase==='result':defeated.size===initial.length)break;
       const target=enemies.filter(e=>e.hp>0&&!e.returning&&(!challengeRun?.shield||!e.boss))
        .sort((a,b)=>dist(p,a)-dist(p,b))[0];
       joy.dx=joy.dy=0;
       if(p.hp<p.max*.65&&potionCD===0){
        const drug=Object.keys(potions).find(key=>potions[key]>0);
        if(drug)usePotion(drug);
       }
       if(target){
        const distance=dist(p,target);
        const reach=playerJob==='遊俠'?315:playerJob==='武者'?150:81;
        const escaping=target.warn>0&&distance<enemyHeavyRadius(target)+20;
        const signX=target.x>=p.x?1:-1;
        p.face=signX;
        if(escaping){joy.dy=p.y>390?-1:1;if(target.warn<.17&&p.dodgeT===0)dodge();}
        else if(distance>reach){
         joy.dx=(target.x-p.x)/distance;joy.dy=(target.y-p.y)/distance;
        }else if(p.attT<=0&&p.dodgeT<=0){
         if(!castSecondary())skill();
         if(p.attT<=0)attack();
        }
       }
       update(1/60);
       for(const enemy of initial)if(enemy.hp<=0)defeated.add(enemy);
       if(firstKill===null&&defeated.size)firstKill=Number((frame/60).toFixed(2));
      }
      return {firstKill,seconds:Number((frame/60).toFixed(2)),damage,medicine:startMedicine-medicine(),deaths:Number(gameOver),
       status:gameOver?'倒下':frame===120*60?'逾時':'通關'};
     };
     try{
      reset(8);
      const start=itemSummary();
      const field=manual(8),advanced=manual(9);
      reset(8);
      if(!startOfflineHunt(1000))throw Error('offline unavailable for this checkpoint');
      const offline=currentOfflineRewards(3601000);
      cancelOfflineHunt();cancelOfflineHunt();
      if(!startAutoHunt())throw Error('online unavailable for this checkpoint');
      for(let frame=0;frame<180*60&&huntSession;frame++)update(1/60);
      if(huntSession)stopAutoHunt('量測結束');
      return {start,field,advanced,online:{...lastHunt,damage,deaths:Number(gameOver)},
       offline:{medicine:offline.kills,kills:offline.kills,exp:offline.exp,silver:offline.silver,ore:offline.ore,items:offline.items.length}};
     }finally{Math.random=random;hurtPlayer=originalHurt;}
    });
    console.log(JSON.stringify({job:checkpoint.job,...result}));
   }finally{await context.close();}
  }
 }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
