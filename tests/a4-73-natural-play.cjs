// Optional pacing check. Reads Canvas state for observation and uses touch for gameplay.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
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
const surveys=fullMoon&&process.env.GAME_TEST_SURVEYS==='1';
const checkpointFile=process.env.GAME_TEST_CHECKPOINT;
const resume=process.env.GAME_TEST_RESUME==='1';
const stopAt=process.env.GAME_TEST_STOP_AT;
const stopReached=Symbol('checkpoint reached');
const phases=['village','first-pine','regional','frost','frost-return','moon','moon-field'];
assert.ok(!stopAt || (checkpointFile && fullMoon && phases.includes(stopAt)), 'stopping requires a checkpoint file and the moon route');
assert.ok(!resume || (checkpointFile && fullMoon), 'resume requires a checkpoint file and the moon route');
const phaseSeconds=Number(process.env.GAME_TEST_PHASE_SECONDS || 480);
assert.ok(Number.isSafeInteger(phaseSeconds)&&phaseSeconds>0,'phase time must be a positive integer');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.GAME_TEST_CHROMIUM || undefined});
  try{
    const saved=resume?JSON.parse(await fs.readFile(checkpointFile,'utf8')):null;
    if(saved){
      assert.equal(saved.version,1);
      assert.equal(saved.job,profile.job);
      assert.equal(saved.route,route);
      assert.equal(Boolean(saved.surveys),surveys);
      assert.ok(phases.includes(saved.phase),'unknown checkpoint phase');
    }
    const context=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,storageState:saved?.storage});
    const page=await context.newPage(), touch=await context.newCDPSession(page);
    const url=new URL('a4-59-playtest.html',process.env.GAME_TEST_URL||saved?.storage.origins[0]?.origin||'http://127.0.0.1:8765');
    if(saved)assert.ok(saved.storage.origins.some(entry=>entry.origin===url.origin),'checkpoint and game URL must have the same origin');
    await page.goto(url.href);
    if(saved){
      await page.locator('#homeContinue').tap();
      await page.getByRole('article').filter({hasText:'自然'+profile.job})
        .getByRole('button',{name:'進入江湖',exact:true}).tap();
    }else{
    await page.locator('#homeNew').tap();
    await page.getByRole('button',{name:'建立角色',exact:true}).first().tap();
    await page.locator('#nameInput').fill('自然'+profile.job);
    await page.locator('button[data-job="'+profile.job+'"]').tap();
    await page.locator('#startBtn').tap();
    }
    await page.locator('#game').waitFor({state:'visible'});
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
      x:p.x,y:p.y,face:p.face,hp:p.hp,max:p.max,level,mapId,stage,win,gameOver,skillCD,sweepCD,rapid:bowPath.rapid,sweep:spearPath.sweep,att:p.attT,
      enemies:enemies.filter(e=>e.hp>0&&!e.returning).map(e=>({x:e.x,y:e.y,monsterId:e.monsterId,boss:monsterProfile(e).rank==='Boss'})),
      loot:loot&&!loot.picked?{x:loot.x,y:loot.y}:null,
      potions:potions['金創藥'],elixir:potions['回春丹'],silver,potionCD,portals:worldMaps[mapId].portals,
      activeRoute:activeQuestRoute()?.next, pine:questStates.pineRegion?.progress, cliff:questStates.cliffRegion?.progress,
      cliffBoss:questStates.cliffRegion?.bossDone, frost:questStates.frostRegion?.progress,
      frostElite:questStates.dailyEliteFrost?.progress, frostBoss:questStates.dailyBossFrost?.progress,
      moon:questStates.moonRegion?.progress,moonBoss:questStates.moonRegion?.bossDone,
      progress:questStates.firstPineCommission?.progress,
      patrol:questStates.patrol?.progress, training:questStates.training?.progress,
      exp, weapons:inventory.filter(id=>itemDef(id)?.type===jobProfile().type).map(baseName),
      martial:Object.fromEntries(Object.entries(martialGrowth).filter(([key])=>isLearnedMartial(key))
        .map(([key,g])=>[key,{level:g.level,proficiency:g.proficiency}])),
      exploration:Object.keys(openedChests), armor:Object.values(gear).map(baseName),
      equipped:baseName(equipped), reward:questStates.firstPineCommission?.rewardId
    }));
    const approach=async(s,x,y)=>move(x-s.x,(y-s.y)/.72,Math.max(55,Math.min(290,Math.hypot(x-s.x,y-s.y)*3.4)));
    let deaths=saved?.deaths ?? 0,lastStage,finishingLevel=saved?.early?.finishingLevel;
    const startedAt=Date.now()-(saved?.elapsedMs ?? 0);
    const totals=saved?.totals ?? {silverEarned:0,silverSpent:0,potionsUsed:0,elixirUsed:0};
    await page.evaluate(totals=>{
      window.runTotals=totals;
      const earn=addSilver, buy=buyPotion, use=usePotion;
      addSilver=n=>{const before=silver;earn(n);runTotals.silverEarned+=silver-before};
      buyPotion=(name,quantity)=>{const before=silver;const result=buy(name,quantity);runTotals.silverSpent+=before-silver;return result};
      usePotion=name=>{
        const before=potions[name];
        const result=use(name);
        if(name==='金創藥')runTotals.potionsUsed+=before-potions[name];
        if(name==='回春丹')runTotals.elixirUsed+=before-potions[name];
        return result;
      };
    },totals);
    const savePhase=async (phase,postPine,early)=>{
      if(!checkpointFile||!fullMoon)return;
      assert.equal(await page.evaluate(()=>gameHome.persist()),true,'natural checkpoint save');
      const payload={version:1,job:profile.job,route,surveys,phase,deaths,elapsedMs:Date.now()-startedAt,
        postPine,early,totals:await page.evaluate(()=>runTotals),storage:await context.storageState()};
      const pending=checkpointFile+'.pending';
      await fs.writeFile(pending,JSON.stringify(payload),{mode:0o600});
      await fs.rename(pending,checkpointFile);
      console.log(JSON.stringify({job:profile.job,savedPhase:phase}));
      if(phase===stopAt)throw stopReached;
    };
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
      if(fullMoon&&dx*s.face>0&&((s.rapid&&s.skillCD<=0&&Math.abs(dx)<320&&Math.abs(dy)<48)||
        (s.sweep&&s.sweepCD<=0&&Math.hypot(dx,dy)<170))){await tap(1030,450);return}
      if(Math.abs(dx)<(fullMoon&&profile===profiles.bow?380:profile.range)&&Math.abs(dy)<profile.vertical){await tap(1100,570);return}
      await approach(s,enemy.x,enemy.y);
    };
    let deadline=Date.now()+(fullMoon?phaseSeconds*1000:route==='direct'?170000:250000);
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
      const next=await page.evaluate(({from,to})=>nextQuestPortal(from,to),{from:s.mapId,to:destination});
      const portal=s.portals.find(p=>p.to===next);
      assert.ok(portal,'no route from map '+s.mapId+' to '+destination);
      await approach(s,portal.x,portal.y);
    });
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
    let early=saved?.early;
    if(!saved){
      await until(s=>s.mapId===2,async s=>{
        if(lastStage!==s.stage){lastStage=s.stage;console.log('Stage',s.stage,'level',s.level)}
        if(s.win){finishingLevel=s.level;await tap(640,555);return}
        if(s.enemies.length)await fight(s);
        else if(s.loot)await approach(s,s.loot.x,s.loot.y);
        else await approach(s,1210,330);
      });
      await travel(3);
      await savePhase('village',null,{finishingLevel});
    }
    if(!saved||saved.phase==='village'){
      if(fullMoon)deadline=Date.now()+phaseSeconds*1000;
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
      if(fullMoon&&profile!==profiles.sword){
        if(!await page.evaluate(()=>combatMenuExpanded))await tap(1210,57);
        await tap(1022,57);
        await tap(770,profile===profiles.bow?350:320);
        assert.ok(await page.evaluate(()=>bowPath.rapid||spearPath.sweep));
        await tap(1022,57);
      }
      for(const map of [2,4,5,6])await travel(map);
      const arrival=await read();
      early={finishingLevel,arrivalLevel:arrival.level,arrivalExp:arrival.exp,armor:arrival.armor,deathsBeforePine:deaths,supplies};
      await savePhase('first-pine',null,early);
    }
    if(!saved||saved.phase==='village'||saved.phase==='first-pine'){
      if(fullMoon)deadline=Date.now()+phaseSeconds*1000;
      await until(s=>s.progress===3,async s=>{
        if(s.mapId===6)await fight(s);
        else {
          const portal=s.portals?.find(exit=>exit.to===6);
          assert.ok(portal,'keep the hunt in or next to 赤松林');
          await approach(s,portal.x,portal.y);
        }
      });
      const huntEnd=await read();
      if(early.supplies)early.supplies.potionsAtClear=huntEnd.potions;
      early.clearLevel=huntEnd.level;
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
      early.reward=reward;
      await savePhase('regional',null,early);
      await talk();
      assert.ok(await page.evaluate(()=>questRows().some(quest=>quest.id==='pineRegion')));
    }
    let postPine=saved?.postPine;
    const phase=['village','first-pine','regional'].includes(saved?.phase)?null:saved?.phase;
    if(saved?.phase==='regional')await talk();
    if(continueToCliff){
      const segmentStart=Date.now(), deathsAtReward=deaths;
      deadline=segmentStart+(fullPine?600000:120000);
      const elapsed=()=>Math.round((Date.now()-segmentStart)/1000);
      const checkpoint=s=>({level:s.level,exp:s.exp,hp:s.hp,maxHp:s.max,deaths:deaths-deathsAtReward,seconds:elapsed()});
      postPine??={reward:checkpoint(await read())};
      const mark=async label=>{
        const state=await read();
        postPine[label]={...checkpoint(state),seconds:Math.round((Date.now()-startedAt)/1000),deaths,
          armor:state.armor,weapons:state.weapons,martial:state.martial,exploration:state.exploration,
          potions:state.potions,elixir:state.elixir,silver:state.silver,totals:await page.evaluate(()=>runTotals)};
        console.log(JSON.stringify({job:profile.job,[label]:postPine[label]}));
      };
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
      const restock=async (quantity=1)=>{
        const martial=profile===profiles.sword?{key:'yude',row:260}:profile===profiles.bow?{key:'rapid',row:350}:{key:'sweep',row:320};
        if(fullMoon&&await page.evaluate(key=>canBreakthrough(key),martial.key)){
          if(!await page.evaluate(()=>combatMenuExpanded))await tap(1210,57);
          await tap(1022,57);
          await tap(770,martial.row);
          assert.equal(await page.evaluate(key=>martialGrowth[key].level,martial.key),6);
          await tap(1022,57);
        }
        await openVillageNPC('merchant');
        assert.ok(await page.evaluate(()=>shopOpen));
        if(fullMoon&&await page.evaluate(()=>inventory.length>=52)){
          await tap(475,205);
          while(await page.evaluate(()=>inventory.length>35)){
            const item=await page.evaluate(weapon=>{
              const rows=shopRows();
              const index=rows.findIndex(id=>qualityOf(id).tier<=1&&baseName(id)!==weapon&&enhanceLevel(id)===0);
              return index<0?null:{index,price:shopSellPrice(rows[index])};
            },profile.weapon);
            if(!item)break;
            const before=await read();
            const destination=Math.floor(item.index/4);
            let pageIndex=await page.evaluate(()=>shopPage);
            while(pageIndex!==destination){
              await tap(pageIndex<destination?460:340,550);
              const next=await page.evaluate(()=>shopPage);
              assert.notEqual(next,pageIndex);
              pageIndex=next;
            }
            await tap(650,255+66*(item.index%4));
            await tap(850,550);
            assert.equal(await page.evaluate(()=>shopNotice),'出售成功');
            assert.equal((await read()).silver,before.silver+item.price);
          }
          await tap(330,205);
        }
        const before=await read();
        for(const y of [255,320]){
          await tap(650,y);
          await tap(quantity===3?925:850,550);
          assert.equal(await page.evaluate(()=>shopNotice),'購買成功');
        }
        await tap(965,140);
        const after=await read();
        assert.equal(after.silver,before.silver-50*quantity);
        assert.equal(after.potions,before.potions+quantity);
        assert.equal(after.elixir,before.elixir+quantity);
        return checkpoint(after);
      };
      const claimAndRestock=async (id,back)=>{
        await followSteps(back);
        await talk();
        const claim=checkpoint(await claimVerified(id));
        await tap(950,145);
        return {claim,restock:await restock(fullMoon?3:1)};
      };
      const cache=async id=>{
        const {x,y}=await page.evaluate(id=>chestCatalog.find(a=>a.id===id),id);
        await until(s=>!s.gameOver&&Math.hypot(s.x-x,s.y-y)<=75,s=>approach(s,x,y));
        assert.equal(await page.evaluate(()=>nearbyChest()?.id),id);
        await tap(640,180);
      };
      if(!phase){
        await selectQuest('pineRegion');
        await selectQuest('cliffRegion');
        if(fullCliff)await selectQuest('frostRegion');
        if(fullMoon)await selectQuest('moonRegion');
        if(surveys){await selectQuest('frostSurvey');await selectQuest('moonSurvey');}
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
          deadline=Date.now()+phaseSeconds*1000;
          await followRoute('frostRegion',[2,4,5,6,7,8]);
          await mark('frostArrival');
          await savePhase('frost',postPine,early);
        }
      }
      if(fullCliff&&(!phase||phase==='frost')){
        deadline=Date.now()+phaseSeconds*1000;
        if(phase){
          assert.equal((await read()).mapId,8);
          const missingBounties=fullFrost?await page.evaluate(()=>{
            refreshDailyQuests();
            return ['dailyEliteFrost','dailyBossFrost'].filter(id=>!questStates[id]);
          }):[];
          if(missingBounties.length){
            for(const next of [7,6,5,4,2,3])await travel(next);
            await talk();
            for(const id of missingBounties)await selectQuest(id);
            await followRoute('frostRegion',[2,4,5,6,7,8]);
          }else{
            if(!await page.evaluate(()=>combatMenuExpanded))await tap(1210,57);
            await tap(740,57);
            await followRoute('frostRegion',[]);
          }
        }
        if(!await page.evaluate(()=>openedChests.frostCache))await cache('frostCache');
        assert.ok(await page.evaluate(()=>openedChests.frostCache));
        assert.ok(await page.evaluate(()=>inventory.some(id=>baseName(id)==='寒霧護腕')));
        if(fullMoon&&!(await read()).armor.includes('寒霧護腕'))await equipArmor('寒霧護腕');
        if(surveys){
          for(const id of ['frostTrailMarker','frostWatchMarker']){
            if(!await page.evaluate(id=>openedChests[id],id))await cache(id);
          }
        }
        if(!await page.evaluate(()=>openedChests.frostEncounter)){
          await cache('frostEncounter');
          const scroll=await page.evaluate(()=>({level,opened:!!openedChests.frostEncounter,notice:chestNotice}));
          if(scroll.level<18){
            assert.equal(scroll.opened,false);
            assert.equal(scroll.notice,'需要 Lv.18 才能參悟');
          }else assert.equal(scroll.opened,true);
          postPine.frostExploration={...checkpoint(await read()),scroll};
        }
        if(fullFrost){
          if(!postPine.frost30){
            await until(s=>s.frost>=30,s=>huntInRegion(s,8,huntRegulars));
            await mark('frost30');
            await savePhase('frost',postPine,early);
          }
          await until(s=>s.frostElite>=5,s=>huntInRegion(s,8,state=>fight(state,'frostArcher')));
          await until(s=>s.frostBoss>=1,s=>huntInRegion(s,8,state=>fight(state,'frostBoss')));
          await mark('frostBoss');
          await savePhase('frost',postPine,early);
          await tap(740,57);
          await followRoute('dailyEliteFrost',[7,6,5,4,2,3]);
          await talk();
          const beforeBounties=checkpoint(await read());
          for(const id of ['dailyEliteFrost','dailyBossFrost'])await claimVerified(id);
          const afterBounties=checkpoint(await read());
          if(surveys)await claimVerified('frostSurvey');
          postPine.frostBounties={beforeBounties,afterBounties};
          await tap(950,145);
          if(fullMoon)await restock(3);
          await mark('frostDeparture');
          await savePhase('frost-return',postPine,early);
        }
      }
      if(fullFrost&&phase!=='moon'&&phase!=='moon-field'){
          deadline=Date.now()+phaseSeconds*1000;
          if(!await page.evaluate(()=>combatMenuExpanded))await tap(1210,57);
          await tap(740,57);
          await followRoute('frostRegion',[2,4,5,6,7,8]);
          await until(s=>s.level>=18,s=>huntInRegion(s,8,huntRegulars));
          if(!await page.evaluate(()=>openedChests.frostEncounter))await cache('frostEncounter');
          assert.ok(await page.evaluate(()=>openedChests.frostEncounter));
          await followSteps([7,6,5,4,2,3]);
          await talk();
          await claimVerified('frostRegion');
          await mark('frostClaim');
          await savePhase('moon',postPine,early);
      }
      if(fullMoon){
        deadline=Date.now()+phaseSeconds*1000;
        if(await page.evaluate(()=>questOpen))await tap(950,145);
        if(phase!=='moon-field')await restock(3);
        if(!await page.evaluate(()=>combatMenuExpanded))await tap(1210,57);
        await tap(740,57);
        await followRoute('moonRegion',phase==='moon-field'?[]:[2,4,5,6,7,8,9]);
        if(phase!=='moon-field'){
          await mark('moonArrival');
          await cache('moonCache');
          await equipArmor('玄月戰靴');
          if(surveys){await cache('moonBridgeMarker');await cache('moonRoadMarker');}
          await savePhase('moon-field',postPine,early);
        }
        await until(s=>s.level>=22,s=>huntInRegion(s,9,huntRegulars));
        if(!await page.evaluate(()=>openedChests.moonEncounter))await cache('moonEncounter');
        assert.ok(await page.evaluate(()=>openedChests.moonEncounter));
        await savePhase('moon-field',postPine,early);
        const count=await page.evaluate(()=>questCatalog.find(q=>q.id==='moonRegion').count);
        await until(s=>s.moon>=count,s=>huntInRegion(s,9,huntRegulars));
        await mark('moonHunt');
        await savePhase('moon-field',postPine,early);
        await until(s=>s.moonBoss,s=>huntInRegion(s,9,state=>fight(state,'moonBoss')));
        await mark('moonBoss');
        await savePhase('moon-field',postPine,early);
        await travel(3);
        await talk();
        await claimVerified('moonRegion');
        if(surveys)await claimVerified('moonSurvey');
        await mark('moonClaim');
        postPine.moonDeaths=deaths-postPine.moonArrival.deaths;
        postPine.moonSeconds=postPine.moonClaim.seconds-postPine.moonArrival.seconds;
      }
    }
    console.log(JSON.stringify({job:profile.job,route,surveys,...early,deaths,postPine,seconds:Math.round((Date.now()-startedAt)/1000)}));
  }finally{await browser.close()}
})().catch(e=>{if(e!==stopReached){console.error(e);process.exitCode=1}});
