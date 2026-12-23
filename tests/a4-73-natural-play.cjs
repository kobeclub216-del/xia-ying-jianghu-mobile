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
const route=process.env.GAME_TEST_ROUTE || 'direct';
const buySupplies=process.env.GAME_TEST_SUPPLIES === '1';
const fullMoon=process.env.GAME_TEST_POST_PINE === 'moon';
const fullFrost=fullMoon || process.env.GAME_TEST_POST_PINE === 'frost';
const fullCliff=fullFrost || process.env.GAME_TEST_POST_PINE === 'cliff';
const fullPine=fullCliff || process.env.GAME_TEST_POST_PINE === 'full';
const continueToCliff=fullPine || process.env.GAME_TEST_POST_PINE === '1';
assert.ok(['direct','training','shared'].includes(route),'GAME_TEST_ROUTE must be direct, training or shared');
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
      enemies:enemies.filter(e=>e.hp>0&&!e.returning).map(e=>({x:e.x,y:e.y,monsterId:e.monsterId,boss:monsterProfile(e).rank==='Boss'})),
      loot:loot&&!loot.picked?{x:loot.x,y:loot.y}:null,
      potions:potions['金創藥'],elixir:potions['回春丹'],silver,potionCD,portals:worldMaps[mapId].portals,
      activeRoute:activeQuestRoute()?.next, pine:questStates.pineRegion?.progress, cliff:questStates.cliffRegion?.progress,
      cliffBoss:questStates.cliffRegion?.bossDone, frost:questStates.frostRegion?.progress,
      frostElite:questStates.dailyEliteFrost?.progress, frostBoss:questStates.dailyBossFrost?.progress,
      moon:questStates.moonRegion?.progress,moonBoss:questStates.moonRegion?.bossDone,
      progress:questStates.firstPineCommission?.progress,
      patrol:questStates.patrol?.progress, training:questStates.training?.progress,
      exp, armor:Object.values(gear).map(baseName),
      equipped:baseName(equipped), reward:questStates.firstPineCommission?.rewardId
    }));
    const approach=async(s,x,y)=>move(x-s.x,(y-s.y)/.72,Math.max(55,Math.min(290,Math.hypot(x-s.x,y-s.y)*3.4)));
    let deaths=0,lastStage,finishingLevel;
    const startedAt=Date.now();
    const fight=async (s,target)=>{
      if(s.hp<=s.max-75&&s.elixir&&!s.potionCD){await tap(1190,125);return}
      if(s.hp<s.max-30&&s.potions&&!s.potionCD){await tap(1080,125);return}
      if(s.att>0){await new Promise(resolve=>setTimeout(resolve,80));return}
      const ordered=s.enemies.sort((a,b)=>Math.hypot(a.x-s.x,a.y-s.y)-Math.hypot(b.x-s.x,b.y-s.y));
      const enemy=(target&&ordered.find(e=>e.monsterId===target))||ordered[0];
      if(!enemy)return;
      const dx=enemy.x-s.x,dy=enemy.y-s.y;
      if(Math.abs(dx)>12&&Math.sign(dx)!==s.face){await move(dx,0,65);return}
      if(profile===profiles.sword&&s.skillCD<=0&&dx*s.face>=0&&Math.hypot(dx,dy)<190){await tap(1030,450);return}
      if(Math.abs(dx)<profile.range&&Math.abs(dy)<profile.vertical){await tap(1100,570);return}
      await approach(s,enemy.x,enemy.y);
    };
    let deadline=Date.now()+(route==='direct'?170000:250000);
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
    const openVillageNPC=async (id)=>{
      const npc=await page.evaluate(id=>villageNPCs.find(n=>n.id===id),id);
      await until(s=>Math.hypot(s.x-npc.x,s.y-npc.y)<85,async s=>approach(s,npc.x,npc.y+30));
      await tap(npc.x,npc.y);
      await tap(910,460);
      await tap(910,460);
    };
    const talk=async (id='traveler')=>{
      await openVillageNPC(id);
      if(id==='mentor')await tap(410,490);
      assert.ok(await page.evaluate(id=>questOpen&&questNPC===id,id),'open '+id+' quests');
    };
    const equipArmor=async name=>{
      const itemIndex=await page.evaluate(name=>inventory.findIndex(id=>baseName(id)===name),name);
      assert.ok(itemIndex>=0,name);
      if(!await page.evaluate(()=>combatMenuExpanded))await tap(1210,57);
      await tap(1116,57);
      const targetPage=Math.floor(itemIndex/4);
      while(await page.evaluate(()=>bagPage)!==targetPage){
        const current=await page.evaluate(()=>bagPage);
        await tap(current<targetPage?802:475,251);
        assert.notEqual(await page.evaluate(()=>bagPage),current,'bag pagination');
      }
      await tap(620,295+itemIndex%4*62);
      await tap(980,475);
      await tap(1116,57);
      assert.ok((await read()).armor.includes(name));
    };
    const trainingStages=[
      {npc:'elder',quest:'patrol',map:2,monster:'bandit',waitX:830,armor:'青紋衣'},
      {npc:'mentor',quest:'training',map:4,monster:'guard',waitX:360,armor:'玄鐵冠'}
    ];
    const acceptTraining=async ({npc,quest})=>{
      await talk(npc);
      assert.equal(await page.evaluate(()=>questRows()[0].id),quest);
      await tap(910,230);
      await tap(950,145);
    };
    const huntTraining=async ({quest,map,monster,waitX})=>{
      await until(s=>s[quest]===3,async s=>{
        if(s.mapId!==map){
          const next=s.mapId===3?2:map;
          const portal=s.portals?.find(exit=>exit.to===next);
          assert.ok(portal,'return to the training area');
          await approach(s,portal.x,portal.y);
        }else if(s.enemies.some(e=>e.monsterId===monster)||s.enemies.some(e=>Math.hypot(e.x-s.x,e.y-s.y)<135)){
          await fight(s,monster);
        }else if(Math.hypot(s.x-waitX,s.y-480)>25){
          await approach(s,waitX,480);
        }else await new Promise(resolve=>setTimeout(resolve,250));
      });
    };
    const collectTraining=async ({npc,quest,armor})=>{
      await talk(npc);
      await tap(910,230);
      assert.ok(await page.evaluate(id=>questStates[id].claimed,quest));
      await tap(950,145);
      await equipArmor(armor);
      const s=await read();
      console.log(JSON.stringify({training:quest,level:s.level,exp:s.exp,deaths}));
    };
    await talk();
    assert.equal(await page.evaluate(()=>questRows()[0].id),'firstPineCommission');
    await tap(910,230);
    await tap(950,145);
    if(route==='training'){
      for(const step of trainingStages){
        await acceptTraining(step);
        for(const to of step.map===2?[2]:[2,4])await travel(to);
        await huntTraining(step);
        for(const to of step.map===2?[3]:[2,3])await travel(to);
        await collectTraining(step);
      }
    }else if(route==='shared'){
      for(const step of trainingStages)await acceptTraining(step);
      for(const step of trainingStages){
        await travel(step.map);
        await huntTraining(step);
      }
      for(const to of [2,3])await travel(to);
      for(const step of trainingStages)await collectTraining(step);
    }
    let supplies;
    if(buySupplies){
      const before=await read();
      assert.ok(before.silver>=15,'the chosen route funds a 金創藥 without extra grinding');
      await openVillageNPC('merchant');
      assert.equal(await page.evaluate(()=>shopOpen),true);
      await tap(650,255);
      await tap(850,550);
      assert.equal(await page.evaluate(()=>shopNotice),'購買成功');
      await tap(965,140);
      const after=await read();
      assert.equal(after.silver,before.silver-15);
      assert.equal(after.potions,before.potions+1);
      supplies={silverBefore:before.silver,silverAfter:after.silver,potionsBefore:before.potions,potionsAfter:after.potions};
    }
    for(const map of [2,4,5,6])await travel(map);
    const arrival=await read();
    const arrivalLevel=arrival.level;
    const deathsBeforePine=deaths;
    await until(s=>s.progress===3,async s=>{
      if(s.mapId===6)await fight(s);
      else {
        const portal=s.portals?.find(exit=>exit.to===6);
        assert.ok(portal,'keep the hunt in or next to 赤松林');
        await approach(s,portal.x,portal.y);
      }
    });
    const huntEnd=await read();
    const clearLevel=huntEnd.level;
    if(supplies)supplies.potionsAtClear=huntEnd.potions;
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
    let postPine;
    if(continueToCliff){
      const segmentStart=Date.now(), deathsAtReward=deaths;
      deadline=segmentStart+(fullPine?600000:120000);
      const elapsed=()=>Math.round((Date.now()-segmentStart)/1000);
      const checkpoint=s=>({level:s.level,exp:s.exp,hp:s.hp,maxHp:s.max,deaths:deaths-deathsAtReward,seconds:elapsed()});
      postPine={reward:checkpoint(await read())};
      const selectQuest=async id=>{
        const index=await page.evaluate(id=>questRows().findIndex(q=>q.id===id),id);
        assert.ok(index>=0,id);
        const current=await page.evaluate(()=>questPage);
        const destination=Math.floor(index/3);
        for(let i=current;i!==destination;i+=Math.sign(destination-current))await tap(destination>current?925:750,535);
        await tap(910,230+(index%3)*100);
      };
      const followRoute=async (id,maps)=>{
        await selectQuest(id);
        assert.equal(await page.evaluate(()=>trackedQuestId),id);
        await tap(950,145);
        await followSteps(maps);
      };
      const followSteps=async maps=>{
        for(const next of maps){
          assert.equal((await read()).activeRoute,next);
          await travel(next);
        }
      };
      const huntInRegion=async (s,area,step)=>{
        if(s.mapId===area){await step(s);return;}
        const portal=s.portals?.find(exit=>exit.to===s.activeRoute);
        assert.ok(portal,'tracked route returns to the hunting area');
        await approach(s,portal.x,portal.y);
      };
      const huntRegulars=async s=>{
        const targets=s.enemies.filter(e=>!e.boss);
        if(targets.length)await fight({...s,enemies:targets});
        else await approach(s,s.x<640?950:280,s.y<390?500:290);
      };
      const claimVerified=async id=>{
        const before=await read();
        await selectQuest(id);
        assert.ok(await page.evaluate(id=>questStates[id].claimed,id));
        const claim=await read();
        const rewardSilver=await page.evaluate(id=>questRewards[id].silver,id);
        assert.equal(claim.silver,before.silver+rewardSilver);
        await selectQuest(id);
        assert.equal((await read()).silver,claim.silver,'repeat claim does not pay again');
        return claim;
      };
      const claimAndRestock=async (id,back)=>{
        await followSteps(back);
        await talk();
        const claim=await claimVerified(id);
        await tap(950,145);
        await openVillageNPC('merchant');
        assert.ok(await page.evaluate(()=>shopOpen));
        for(const y of [255,320]){
          await tap(650,y);
          await tap(850,550);
          assert.equal(await page.evaluate(()=>shopNotice),'購買成功');
        }
        await tap(965,140);
        const restocked=await read();
        assert.equal(restocked.silver,claim.silver-50);
        assert.equal(restocked.potions,claim.potions+1);
        assert.equal(restocked.elixir,claim.elixir+1);
        return {claim:checkpoint(claim),restock:checkpoint(restocked)};
      };
      await selectQuest('pineRegion');
      await selectQuest('cliffRegion');
      if(fullCliff)await selectQuest('frostRegion');
      if(fullMoon)await selectQuest('moonRegion');
      if(fullFrost){
        await selectQuest('dailyEliteFrost');
        await selectQuest('dailyBossFrost');
      }
      const accepted=await read();
      assert.equal(accepted.pine,0);
      assert.equal(accepted.cliff,0);
      await followRoute('pineRegion',[2,4,5,6]);
      const pineKill=await until(s=>s.pine>=1,s=>huntInRegion(s,6,fight));
      postPine.pineKill=checkpoint(pineKill);
      if(fullPine){
        const count=await page.evaluate(()=>questCatalog.find(q=>q.id==='pineRegion').count);
        assert.equal(count,20);
        const huntEnd=await until(s=>s.pine>=count,s=>huntInRegion(s,6,huntRegulars));
        postPine.pineComplete=checkpoint(huntEnd);
        console.log(JSON.stringify({job:profile.job,pineComplete:postPine.pineComplete}));
        const {claim,restock}=await claimAndRestock('pineRegion',[5,4,2,3]);
        postPine.pineClaim=claim;
        postPine.restock=restock;
      }
      await tap(740,57);
      await followRoute('cliffRegion',fullPine?[2,4,5,6,7]:[7]);
      postPine.cliffArrival=checkpoint(await read());
      console.log(JSON.stringify({job:profile.job,cliffArrival:postPine.cliffArrival}));
      const cliffKill=await until(s=>s.cliff>=1,s=>huntInRegion(s,7,fight));
      postPine.cliffKill=checkpoint(cliffKill);
      assert.equal(cliffKill.equipped,profile.weapon);
      if(fullCliff){
        deadline=Date.now()+300000;
        const cliffCount=await page.evaluate(()=>questCatalog.find(q=>q.id==='cliffRegion').count);
        assert.equal(cliffCount,25);
        postPine.cliff25=checkpoint(await until(s=>s.cliff>=cliffCount,s=>huntInRegion(s,7,huntRegulars)));
        console.log(JSON.stringify({job:profile.job,cliff25:postPine.cliff25}));
        const boss=await until(s=>s.cliffBoss,s=>huntInRegion(s,7,state=>fight(state,'cliffBoss')));
        postPine.cliffBoss=checkpoint(boss);
        console.log(JSON.stringify({job:profile.job,cliffBoss:postPine.cliffBoss}));
        const {claim,restock}=await claimAndRestock('cliffRegion',[6,5,4,2,3]);
        postPine.cliffClaim=claim;
        postPine.cliffRestock=restock;
        await tap(740,57);
        if(fullFrost){
          deadline=Date.now()+300000;
          // Observe genuine combat events so kills after the capped 30/30 remain measurable.
          await page.evaluate(()=>{
            const original=questEvent;
            window.frostKills=0;
            questEvent=(kind,target,area)=>{
              original(kind,target,area);
              if(kind==='kill'&&area===8&&monsterCatalog[target]?.rank!=='Boss')window.frostKills++;
            };
          });
        }
        await followRoute('frostRegion',[2,4,5,6,7,8]);
        postPine.frostArrival=checkpoint(await read());
        console.log(JSON.stringify({job:profile.job,frostArrival:postPine.frostArrival}));
        const cache=async id=>{
          const {x,y}=await page.evaluate(id=>chestCatalog.find(a=>a.id===id),id);
          await until(s=>Math.hypot(s.x-x,s.y-y)<=75,s=>approach(s,x,y));
          assert.equal(await page.evaluate(()=>nearbyChest()?.id),id);
          await tap(640,180);
        };
        await cache('frostCache');
        assert.ok(await page.evaluate(()=>openedChests.frostCache));
        assert.ok(await page.evaluate(()=>inventory.some(id=>baseName(id)==='寒霧護腕')));
        if(fullMoon)await equipArmor('寒霧護腕');
        const afterCache=await read();
        await tap(640,180);
        assert.equal((await read()).silver,afterCache.silver,'cache pays once');
        await cache('frostEncounter');
        const scroll=await page.evaluate(()=>({level,opened:!!openedChests.frostEncounter,notice:chestNotice}));
        if(scroll.level<18){
          assert.equal(scroll.opened,false);
          assert.equal(scroll.notice,'需要 Lv.18 才能參悟');
        }else assert.equal(scroll.opened,true);
        postPine.frostExploration={...checkpoint(await read()),scroll};
        if(fullFrost){
          postPine.frost30=checkpoint(await until(s=>s.frost>=30,s=>huntInRegion(s,8,huntRegulars)));
          console.log(JSON.stringify({job:profile.job,frost30:postPine.frost30}));
          await until(s=>s.frostElite>=5,s=>huntInRegion(s,8,state=>fight(state,'frostArcher')));
          postPine.frostBoss=checkpoint(await until(s=>s.frostBoss>=1,s=>huntInRegion(s,8,state=>fight(state,'frostBoss'))));
          const killsBeforeBounties=await page.evaluate(()=>window.frostKills);
          await tap(740,57);
          await followRoute('dailyEliteFrost',[7,6,5,4,2,3]);
          await talk();
          const beforeBounties=checkpoint(await read());
          for(const id of ['dailyEliteFrost','dailyBossFrost'])await claimVerified(id);
          const afterBounties=checkpoint(await read());
          await tap(950,145);
          await tap(740,57);
          await followRoute('frostRegion',[2,4,5,6,7,8]);
          await until(s=>s.level>=18,s=>huntInRegion(s,8,huntRegulars));
          if(!scroll.opened)await cache('frostEncounter');
          assert.ok(await page.evaluate(()=>openedChests.frostEncounter));
          const totalKills=await page.evaluate(()=>window.frostKills);
          postPine.frostGate={...checkpoint(await read()),killsBeforeBounties,totalKills,beforeBounties,afterBounties};
          await followSteps([7,6,5,4,2,3]);
          await talk();
          postPine.frostClaim=checkpoint(await claimVerified('frostRegion'));
          if(fullMoon){
            deadline=Date.now()+420000;
            await tap(950,145);
            await tap(740,57);
            await followRoute('moonRegion',[2,4,5,6,7,8,9]);
            const moonDeaths=deaths;
            const moonStart=Date.now();
            postPine.moonArrival=checkpoint(await read());
            console.log(JSON.stringify({job:profile.job,moonArrival:postPine.moonArrival}));
            await cache('moonCache');
            await equipArmor('玄月戰靴');
            await until(s=>s.level>=22,s=>huntInRegion(s,9,huntRegulars));
            await cache('moonEncounter');
            assert.ok(await page.evaluate(()=>openedChests.moonEncounter));
            const count=await page.evaluate(()=>questCatalog.find(q=>q.id==='moonRegion').count);
            postPine.moonHunt=checkpoint(await until(s=>s.moon>=count,s=>huntInRegion(s,9,huntRegulars)));
            postPine.moonBoss=checkpoint(await until(s=>s.moonBoss,s=>huntInRegion(s,9,state=>fight(state,'moonBoss'))));
            await followSteps([8,7,6,5,4,2,3]);
            await talk();
            postPine.moonClaim=checkpoint(await claimVerified('moonRegion'));
            postPine.moonDeaths=deaths-moonDeaths;
            postPine.moonSeconds=Math.round((Date.now()-moonStart)/1000);
          }
        }
      }
    }
    console.log(JSON.stringify({job:profile.job,route,finishingLevel,arrivalLevel,arrivalExp:arrival.exp,armor:arrival.armor,clearLevel,deaths,deathsBeforePine,reward,supplies,postPine,seconds:Math.round((Date.now()-startedAt)/1000)}));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
