// Controlled late-game loadout. No wall-clock or natural-progression claim.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function run(){
 const browser=await chromium.launch({executablePath:process.env.GAME_TEST_CHROMIUM||undefined});
 try{
  for(const job of ['劍俠','遊俠','武者']){
   const context=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
   const page=await context.newPage();
   await page.goto(new URL('a4-59-playtest.html',process.env.GAME_TEST_URL||'http://127.0.0.1:8765').href);
   await page.locator('#homeNew').tap();
   await page.getByRole('button',{name:'建立角色',exact:true}).first().tap();
   await page.locator('#nameInput').fill('養成取樣');
   await page.locator('button[data-job="'+job+'"]').tap();
   await page.locator('#startBtn').tap();
   await page.locator('#game').waitFor({state:'visible'});
   const result=await page.evaluate(()=>{
    const originalRandom=Math.random;
    let seed=202604;
    Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32);
    try{
     level=28;
     p.max=430;p.hp=p.max;
     stats={strength:24,vitality:30,agility:24,inner:20};
     martialPoints=4;
     if(playerJob==='遊俠')learnRapid();
     if(playerJob==='武者')learnSweep();
     const key=realmManuals[playerJob].skill;
     martialGrowth[key].level=5;
     equipped=createItem(frostWeapons[playerJob],{tier:4,atk:0,def:0,special:null});
     for(const name of ['寒霧戰冠','寒霧戰衣','寒霧護腕','玄月戰靴']){
      const item=itemData[name];
      gear[item.slot]=createItem(name,{tier:item.tier,atk:0,def:0,special:null});
     }
     enterHuntingMap(11);p.x=510;p.y=408;
     questStates.starPass={progress:12,bossDone:true,claimed:true};
     const medicine={'金創藥':24,'回春丹':12};
     potions={...medicine};
     huntSettings={radius:460,health:50,pickup:3};
     const before=new Set(inventory);
     if(!startOfflineHunt(1000))throw Error('offline economy fixture failed to start');
     const offlineSeconds=offlineRecord.seconds;
     const offline=currentOfflineRewards(3601000);
     cancelOfflineHunt();
     cancelOfflineHunt();
     if(offlineRecord)throw Error('offline fixture failed to cancel and save');
     if(!startAutoHunt())throw Error('online economy fixture failed to start');
     for(let frame=0;frame<27000&&huntSession;frame++)update(1/30);
     if(huntSession)stopAutoHunt('測量結束');
     const goods=inventory.filter(id=>!before.has(id));
     const spent=Object.entries(medicine).reduce((s,[name,count])=>s+(count-potions[name])*potionCatalog[name].price,0);
     const offlineCost=Math.min(offline.kills,medicine['金創藥'])*15+Math.max(0,offline.kills-medicine['金創藥'])*35;
     const online={...lastHunt,spent,level,mastery:{...martialGrowth[key]},tiers:goods.map(id=>itemData[baseName(id)].tier),
      saleValue:goods.reduce((sum,id)=>sum+shopSellPrice(id),0)};
     seed=202604;
     level=28;exp=0;p.max=430;p.hp=p.max;potionCD=0;
     martialGrowth[key].proficiency=0;
     potions={...medicine};
     enterHuntingMap(10);
     realmDifficulty=0;
     if(!startFieldChallenge())throw Error('manual fixture failed to enter the realm');
     const limit=150*30;
     let frame=0;
     for(;frame<limit&&challengeRun?.phase!=='result'&&!gameOver;frame++){
      if(p.hp<p.max*.55&&potionCD===0)usePotion('回春丹');
      const run=challengeRun;
      const target=enemies.filter(enemy=>enemy.hp>0&&(!run.shield||!enemy.boss))
       .sort((a,b)=>dist(p,a)-dist(p,b))[0];
      const warning=run.ring&&dist(p,run.ring)<run.config.ringRadius+30?run.ring:
       target?.warn>0&&dist(p,target)<enemyHeavyRadius(target)+30?target:null;
      joy.dx=joy.dy=0;
      if(warning){
       joy.dx=p.x>=warning.x?1:-1;
       if(p.x>1020)joy.dx=-1;
       if(p.x<240)joy.dx=1;
       if(warning.seconds!==undefined&&warning.seconds<.35)dodge();
      }else if(target){
       const distance=dist(p,target);
       const reach=playerJob==='遊俠'?360:playerJob==='武者'?145:80;
       p.face=target.x>=p.x?1:-1;
       if(distance>reach){
        joy.dx=(target.x-p.x)/distance;
        joy.dy=(target.y-p.y)/distance;
       }else if(p.attT<=0&&p.dodgeT<=0){
        skill();
        if(p.attT<=0)attack();
       }
      }
      update(1/30);
     }
     const manual={seconds:Math.round(frame/30),status:gameOver?'倒下':challengeRun?.phase==='result'?'通關':'逾時',
      hp:Math.round(p.hp),potions:medicine['回春丹']-potions['回春丹'],proficiency:martialGrowth[key].proficiency};
     return {online,manual,offline:{...offline,cost:offlineCost,secondsPerKill:offlineSeconds},
      counts:{maps:Object.keys(worldMaps).length,quests:questCatalog.length,npcs:villageNPCs.length,
       monsterProfiles:Object.keys(monsterCatalog).length,bosses:Object.values(monsterCatalog).filter(m=>m.rank==='Boss').length,
       gear:Object.keys(itemData).length}};
    }finally{Math.random=originalRandom;}
   });
   assert.ok(result.online.kills>0&&result.online.seconds>0);
   assert.ok(result.online.tiers.every(tier=>tier===2));
   assert.ok(result.offline.kills<=36);
   console.log(JSON.stringify({job,...result}));
   await context.close();
  }
 }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
