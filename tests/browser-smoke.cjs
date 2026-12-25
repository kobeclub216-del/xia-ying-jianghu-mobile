const assert = require('node:assert/strict');
const {chromium} = require('playwright');

async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.GAME_TEST_CHROMIUM || undefined
  });
  const context = await browser.newContext({
    viewport: {width:Number(process.env.GAME_TEST_WIDTH||844),height:Number(process.env.GAME_TEST_HEIGHT||390)}, isMobile: true, hasTouch: true
  });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const touch = await context.newCDPSession(page);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const base = process.env.GAME_TEST_URL || 'http://127.0.0.1:8765';
  const open = path => page.goto(new URL(path, base).href);
  const point = async (x, y) => {
    const box = await page.locator('#game').boundingBox();
    return {x: box.x + x * box.width / 1280, y: box.y + y * box.height / 720};
  };
  const tap = async (x, y) => {
    const target = await point(x, y);
    await page.touchscreen.tap(target.x, target.y);
  };
  const value = expression => page.evaluate(expression);
  const holdJoystick = async (x, y, destination) => {
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchStart', touchPoints: [await point(x, y)]
    });
    await page.waitForFunction(id => window.jianghuGame.snapshot().mapId === id, destination, {timeout: 5000});
    await touch.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
  };
  const returnToSlots = async () => {
    if (!await value('combatMenuExpanded')) await tap(1210, 57);
    await tap(928, 57);
    await page.locator('#dialogConfirm').tap();
    await page.locator('#a459Slots').waitFor({state: 'visible'});
  };
  const chooseQuest = async (id, x=645) => {
    const rowIndex = await page.evaluate(key => questRows().findIndex(row => row.id === key), id);
    assert.ok(rowIndex >= 0, id);
    const targetPage = Math.floor(rowIndex / 3);
    let current = await value('questPage');
    while (current !== targetPage) {
      await tap(current < targetPage ? 925 : 750, 535);
      const next = await value('questPage');
      assert.notEqual(next, current, 'quest page changes on touch');
      current = next;
    }
    await tap(x, 230 + (rowIndex % 3) * 100);
  };
  const checkBossLoot = async (bossId, weapon, tier, chance) => {
    for (const [roll, drops] of [[chance, false], [chance - 0.001, true]]) {
      const dropped = await page.evaluate(({bossId, weapon, roll}) => {
        const original = Math.random;
        Math.random = () => roll;
        try {
          const boss = makeHuntingEnemy(bossId, p.x + 40, p.y, 25);
          enemies = [boss];
          boss.hp = 1;
          damageEnemy(boss, 30, 0, 0);
          const item = groundDrops.find(drop => drop.name === weapon);
          pickupGroundDrops();
          return {dead: boss.hp <= 0, tier: item?.quality.tier, picked: inventory.some(id => baseName(id) === weapon)};
        } finally {
          Math.random = original;
        }
      }, {bossId, weapon, roll});
      assert.equal(dropped.dead, true);
      assert.equal(dropped.tier, drops ? tier : undefined, weapon);
      assert.equal(dropped.picked, drops, weapon);
    }
  };
  try {
    for (const name of ['storage', 'progress', 'bridge']) {
      await open('a4-59-' + name + '-tests.html');
      const result = await page.locator('#summary').innerText();
      const counts = result.match(/(\d+)\s*\/\s*(\d+)/);
      assert.ok(counts && Number(counts[1]) > 0 && counts[1] === counts[2], name + ': ' + result);
      console.log(name + ': ' + result);
    }
    await open('a4-59-playtest.html');
    const legacyKey = 'xiaying-jianghu-mobile:save';
    await page.evaluate(key => localStorage.setItem(key, 'legacy-fixture'), legacyKey);
    await page.locator('#homeNew').tap();
    await page.getByRole('button', {name: '建立角色', exact: true}).first().tap();
    await page.locator('#nameInput').fill('回歸劍俠');
    await page.locator('#startBtn').tap();
    await page.locator('#game').waitFor({state: 'visible'});
    await page.waitForFunction(() => Boolean(window.jianghuGame));
    const catalogErrors = await value(`(() => {
      const errors=[];
      const check=(ok,entry)=>{if(!ok)errors.push(entry)};
      const reachable=new Set([2]);
      for(const id of reachable)for(const portal of worldMaps[id].portals||[]){
        check(Boolean(worldMaps[portal.to]),'unknown portal '+id+'→'+portal.to);
        if(!worldMaps[portal.to])continue;
        check(Boolean(worldMaps[portal.to].portals?.some(edge=>edge.to===id)),'no return portal '+id+'→'+portal.to);
        reachable.add(portal.to);
      }
      const chestIds=new Set();
      for(const chest of chestCatalog){
        check(!chestIds.has(chest.id),'duplicate chest '+chest.id);
        chestIds.add(chest.id);
        check(reachable.has(chest.map),'unreachable chest '+chest.id);
        check(!chest.item||Object.hasOwn(itemData,chest.item),'unknown chest item '+chest.id);
      }
      const questIds=new Set();
      for(const quest of questCatalog){
        check(!questIds.has(quest.id),'duplicate quest '+quest.id);
        questIds.add(quest.id);
        check(villageNPCs.some(npc=>npc.id===quest.npc),'unknown quest NPC '+quest.id);
        check(quest.map===undefined||reachable.has(quest.map),'unreachable quest '+quest.id);
        check(quest.kind!=='kill'||Object.hasOwn(monsterCatalog,quest.target),'unknown quest kill target '+quest.id);
        check(!quest.boss||monsterCatalog[quest.boss]?.rank==='Boss','invalid quest Boss '+quest.id);
        check((quest.checks||[]).every(id=>chestCatalog.some(chest=>chest.id===id&&chest.map===quest.map)),'unknown or misplaced exploration '+quest.id);
        if(quest.requires){
          const parent=questCatalog.find(entry=>entry.id===quest.requires);
          const sameArea=parent?.map===quest.map;
          const gatedArea=quest.requiresClaimed&&worldMaps[parent?.map]?.portals?.some(
            portal=>portal.to===quest.map&&portal.requires===quest.requires);
          check(Boolean(parent&&(sameArea||gatedArea)),'invalid prerequisite '+quest.id);
        }
        check(quest.kind!=='survey'||quest.checks.every(id=>chestCatalog.some(chest=>chest.id===id&&chest.survey===quest.id)),'invalid survey landmark '+quest.id);
        const reward=questRewards[quest.id];
        check(quest.id===firstCommissionId||Boolean(reward),'missing quest reward '+quest.id);
        check(!reward?.item||Object.hasOwn(itemData,reward.item),'unknown reward item '+quest.id);
      }
      for(const [id,map] of Object.entries(worldMaps)){
        if(map.kind!=='hunting')continue;
        check(reachable.has(Number(id)),'unreachable hunting area '+id);
        for(const enemy of makeHuntingArea(Number(id)))check(Object.hasOwn(monsterCatalog,enemy.monsterId),'unknown monster '+enemy.monsterId+' in '+id);
      }
      for(const [job,profile] of Object.entries(jobProfiles)){
        check(itemData[profile.starter]?.type===profile.type,'invalid starter '+job);
        const reward=itemData[a460BossWeapon(job)];
        check(reward?.type===profile.type&&reward?.tier===1,'invalid first commission weapon '+job);
      }
      return errors;
    })()`);
    assert.deepEqual(catalogErrors, [], 'world, encounter, quest and equipment references');
    console.log('World catalog references passed');
    assert.equal(await value('jianghuGame.snapshot().playerName'), '回歸劍俠');
    const trainingHints=await page.evaluate(() => {
      const savedLevel=level;
      const savedQuests=questStates;
      try {
        level=4;
        questStates={firstPineCommission:{progress:0}};
        const hints=[firstCommissionTrainingHint()];
        questStates.patrol={progress:1};
        hints.push(firstCommissionTrainingHint());
        questStates.patrol.progress=3;
        hints.push(firstCommissionTrainingHint());
        questStates.patrol.claimed=true;
        hints.push(firstCommissionTrainingHint());
        questStates.training={progress:3,claimed:true};
        hints.push(firstCommissionTrainingHint());
        level=11;
        hints.push(firstCommissionTrainingHint());
        level=4;
        questStates.firstPineCommission.progress=3;
        hints.push(firstCommissionTrainingHint());
        return hints;
      } finally {
        level=savedLevel;
        questStates=savedQuests;
      }
    });
    assert.match(trainingHints[0],/林伯.*山寨巡查/);
    assert.match(trainingHints[1],/山寨外圍.*1\/3/);
    assert.match(trainingHints[2],/向林伯交付/);
    assert.match(trainingHints[3],/周師傅.*實戰磨練/);
    assert.match(trainingHints[4],/黑風洞/);
    assert.deepEqual(trainingHints.slice(5),['','']);
    assert.deepEqual(await page.evaluate(() => {
      const savedQuests=questStates,savedMap=mapId;
      try {
        mapId=3;
        questStates={firstPineCommission:{progress:0}};
        const hints=[firstCommissionTrainingHint()];
        questStates.patrol={progress:3};
        questStates.training={progress:2};
        hints.push(firstCommissionTrainingHint());
        questStates.training.progress=3;
        hints.push(firstCommissionTrainingHint());
        return hints.map((hint,index)=>[
          /林伯.*山寨巡查.*周師傅.*實戰磨練/,
          /黑風山道.*2\/3.*一起回報/,
          /林伯與周師傅一起交付/
        ][index].test(hint));
      } finally {
        questStates=savedQuests;
        mapId=savedMap;
      }
    }), [true,true,true]);
    const growth=await page.evaluate(() => {
      const savedLevel=level;
      try {
        const detour = 3*(monsterCatalog.bandit.exp+monsterCatalog.guard.exp)+questRewards.patrol.exp+questRewards.training.exp;
        level=4;
        const initialExp=23;
        const nextLevelCost=expNeed();
        const remaining=Array.from({length:7},(_,index)=>{level=index+4;return expNeed()})
          .reduce((total,cost)=>total+cost,0)-initialExp-detour;
        return {detour,expAfterLevelUp:initialExp+detour-nextLevelCost,remaining};
      } finally {
        level=savedLevel;
      }
    });
    assert.deepEqual(growth,{detour:237,expAfterLevelUp:60,remaining:2330});
    console.log('Onboarding guidance and existing training rewards passed');

    await page.evaluate(() => {
      npcDialogue = null;
      enemies = [makeHuntingEnemy('bandit', p.x + 60, p.y, 5)];
      enemies[0].down = 10;
    });
    await returnToSlots();
    const hiddenTime = await value('enemies[0].down');
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.equal(await value('enemies[0].down'), hiddenTime, 'game pauses behind character selection');
    await page.getByRole('button', {name: '進入江湖', exact: true}).tap();

    // Seed deterministic combat and late-game positions in an isolated browser context.
    await value('enemies=[makeHuntingEnemy("bandit",p.x+40,p.y,5)]; enemies[0].down=10');
    const hp = await value('enemies[0].hp');
    await tap(1100, 570);
    await page.waitForFunction(before=>enemies[0].hp<before,hp);
    assert.ok(await value('inventory.includes(equipped)'), 'starter weapon is equipped');
    const damage = await page.evaluate(() => {
      const before = p.hp;
      hurtPlayer(19, 0.5);
      return {lost: before - p.hp, shown: fx.findLast(effect => effect.playerDamage)?.value};
    });
    assert.ok(damage.lost > 0);
    assert.equal(damage.shown, damage.lost, 'player damage text matches actual HP loss');

    // Exercise the actual portal, NPC dialogue and quest list through touch.
    await value('enterHuntingMap(2); p.x=100; p.y=410; enemies=[]');
    await holdJoystick(150, 560, 3);
    // Start with a controlled wallet and use the same shop controls as players.
    const supplyState = () => value('({silver, potions: {...potions}, hp: p.hp})');
    await value('p.x=620; p.y=385; silver=50; potions={"金創藥":0,"回春丹":0}');
    await tap(620, 385);
    await tap(910, 460);
    await tap(910, 460);
    assert.equal(await value('shopOpen'), true);
    const shopLabels = await page.evaluate(() => {
      const labels = {};
      const fillText = ctx.fillText;
      ctx.fillText = (label) => { labels[label] = ctx.fillStyle; };
      try { drawShop(); } finally { ctx.fillText = fillText; }
      return labels;
    });
    for (const label of ['購買', '金創藥', '回春丹', '回血 30｜持有 0', '回血 75｜持有 0', '15 兩', '35 兩']) {
      assert.equal(shopLabels[label], '#fff1cf', label + ' uses visible text on the shop cards');
    }

    const beforePurchase = await supplyState();
    await tap(650, 255);
    await tap(650, 550);
    assert.deepEqual(await supplyState(), beforePurchase, 'cancel does not purchase the potion');
    await tap(650, 255);
    await tap(850, 550);
    await tap(650, 320);
    await tap(850, 550);
    assert.equal(await value('shopNotice'), '購買成功');
    assert.deepEqual(await supplyState(), {silver: 0, potions: {'金創藥': 1, '回春丹': 1}, hp: beforePurchase.hp});
    await tap(650, 320);
    await tap(850, 550);
    assert.equal(await value('shopNotice'), '銀兩不足');
    const bought = await supplyState();
    assert.equal(bought.potions['回春丹'], 1);
    assert.equal(bought.silver, 0);
    await value('silver=100; forgeOre=10; enhancement[equipped]=6;');
    await value('silver=45');
    await tap(650,255);
    await tap(980,550);
    assert.equal(await value('shopNotice'),'購買成功');
    assert.equal((await supplyState()).potions['金創藥'],4);
    assert.equal((await supplyState()).silver,0);
    await tap(650,320);
    await tap(925,550);
    assert.equal(await value('shopNotice'),'銀兩不足');
    assert.equal((await supplyState()).potions['回春丹'],1);
    await value('silver=100; potions["金創藥"]=98');
    await tap(650,255);
    await tap(925,550);
    assert.equal(await value('shopNotice'),'已達攜帶上限');
    assert.equal((await supplyState()).silver,100);
    assert.equal((await supplyState()).potions['金創藥'],98);
    await value('potions["金創藥"]=1');
    const forgeSnapshot = () => value('JSON.parse(JSON.stringify(jianghuGame.snapshot()))');
    // A rejected save must not destroy the currently equipped weapon.
    const beforeForge = await forgeSnapshot();
    await value('silver=1000; window.originalForgeRandom=Math.random; Math.random=()=>0.99');
    await tap(620,205);
    const forgeSlot=await value('shopRows().indexOf(equipped)');
    assert.ok(forgeSlot>=0);
    for(let page=0;page<Math.floor(forgeSlot/4);page++)await tap(460,550);
    const forgeY=255+66*(forgeSlot%4);
    await tap(650,forgeY);
    await page.evaluate(()=>{
      window.originalForgeWrite=Storage.prototype.setItem;
      Storage.prototype.setItem=()=>{throw new Error('forge write denied')};
    });
    try {
      await tap(850,550);
      assert.equal(await value('shopNotice'),'存檔失敗，交易已撤回');
      const after=await forgeSnapshot();
      for(const key of ['inventory','equipped','enhancement','itemInstances','itemQuality','nextItemId','forgeOre']){
        assert.deepEqual(after[key],beforeForge[key],key);
      }
      assert.equal(after.silver,1000);
    } finally {
      await page.evaluate(()=>{
        Storage.prototype.setItem=window.originalForgeWrite;
        Math.random=window.originalForgeRandom;
      });
    }
    await value('delete enhancement[equipped]');
    await tap(650,forgeY);
    await tap(850,550);
    assert.equal(await value('shopNotice'),'強化成功 +1');
    assert.equal(await value('enhancement[equipped]'),1);
    assert.equal(await value('silver'),970);
    assert.equal(await value('forgeOre'),9);
    await value('delete enhancement[equipped];silver=0;forgeOre=0');
    await tap(965, 140);

    await value('p.hp = p.max');
    await tap(1080, 125);
    assert.equal(await value('potionBlockReason("金創藥")'), '生命值已滿');
    assert.equal(await value('potions["金創藥"]'), 1);
    const hurtHP = await value('p.hp = p.max - 50');
    await tap(1080, 125);
    assert.equal(await value('p.hp'), hurtHP + 30);
    assert.equal(await value('potions["金創藥"]'), 0);
    await tap(1190, 125);
    assert.match(await value('potionBlockReason("回春丹")'), /^冷卻 /);
    assert.equal(await value('potions["回春丹"]'), 1, 'both medicines share the same cooldown');

    if (!await value('combatMenuExpanded')) await tap(1210, 57);
    await tap(1116, 57);
    await tap(640, 200);
    assert.equal(await value('bagTab'), 'potion');
    await tap(800, 292);
    assert.equal(await value('bagNotice'), '藥品已用完');
    await page.waitForFunction(() => potionCD === 0, null, {timeout: 6500});
    await tap(800, 354);
    assert.equal(await value('bagNotice'), '已使用 回春丹');
    assert.ok(await value('p.hp === p.max && potions["回春丹"] === 0'));
    await tap(1116, 57);
    assert.equal(await value('bagOpen'), false);
    const remainingSupplies = await value('({...potions})');
    console.log('village supplies: shop text, cancel, purchase, insufficient funds, quick heal, shared cooldown and bag heal passed');

    await value('p.x=900; p.y=385');
    await tap(900, 385);
    await tap(910, 460);
    await tap(910, 460);
    assert.equal(await value('sectOpen'), true);
    await tap(400, 490);
    assert.ok(await value('questOpen && questNPC==="mentor" && questRows().some(q=>q.id==="training")'));
    await tap(965, 140);

    await value('p.x=1050; p.y=300');
    await tap(1050, 250);
    assert.equal(await value('npcDialogue?.id'), 'traveler');
    await tap(910, 460);
    await tap(910, 460);
    assert.ok(await value('questOpen && questNPC==="traveler"'));
    await chooseQuest('pineRegion');
    await chooseQuest('dailyPine');
    const npcQuestPage = await value('questPage');
    await chooseQuest('dailyPine',900);
    assert.ok(await value('worldMapOpen && activeQuestRoute().destination===6 && mapId===3'));
    await tap(780,145);
    assert.ok(await value('questOpen && questNPC==="traveler" && !worldMapOpen'));
    assert.equal(await value('questPage'), npcQuestPage, 'the NPC list returns to its original page');
    assert.equal(await value('questStates.dailyPine.progress'), 0, 'opening the route leaves progress unchanged');
    assert.ok(await value('Boolean(questStates.pineRegion)'));
    assert.ok(await value('Boolean(questStates.dailyPine)'));
    await tap(965, 140);
    if(!await value('combatMenuExpanded'))await tap(1210,57);
    await tap(740,57);
    await chooseQuest('dailyPine',900);
    assert.ok(await value('worldMapOpen && trackedQuestId==="dailyPine"'));
    assert.equal(await value('nextQuestPortal(mapId,questMapDestination(questCatalog.find(q=>q.id===trackedQuestId)))'),2);
    await tap(900,408);
    assert.equal(await value('mapId'),3,'quest map does not teleport the character');
    await tap(780,145);
    assert.ok(await value('questOpen && trackedQuestId==="dailyPine"'));
    await tap(965,140);
    assert.equal(await value('activeQuestRoute().next'),2);
    await value('p.x=1170; p.y=410');
    await holdJoystick(190,560,2);
    assert.equal(await value('activeQuestRoute().next'),4);
    await tap(834,57);
    await tap(835,145);
    assert.equal(await value('trackedQuestId'),null);
    await tap(950,145);
    await page.evaluate(() => {
      enterHuntingMap(6);
      enemies = [makeHuntingEnemy('raider', p.x + 35, p.y, 10)];
      enemies[0].hp = 1;
      enemies[0].down = 10;
    });
    await tap(740,57);
    await chooseQuest('pineRegion',900);
    assert.equal(await value('questRouteHint(activeQuestRoute())'),'赤松除患 0/20');
    await tap(950,145);
    await tap(1100, 570);
    await page.waitForFunction(()=>questStates.pineRegion?.progress===1);
    assert.equal(await value('questRouteHint(activeQuestRoute())'),'赤松除患 1/20');
    const hudQuestLabel = await page.evaluate(() => {
      let label;
      const fillText = ctx.fillText;
      ctx.fillText = (message,x,y,maxWidth) => {
        if(x===403&&y===124)label={message,color:ctx.fillStyle,maxWidth};
      };
      try { drawCombatHUD(activeQuestRoute()); } finally { ctx.fillText = fillText; }
      return label;
    });
    assert.deepEqual(hudQuestLabel,{message:'› 赤松除患 1/20',color:'#fff2d6',maxWidth:376});
    assert.equal(await value('questStates.pineRegion.progress'), 1);
    assert.equal(await value('questStates.dailyPine.progress'), 1);
    await page.evaluate(() => {
      for (let i = 0; i < 19; i++) questEvent('kill', 'raider', 6);
    });
    await tap(740,57);
    await chooseQuest('pineRegion',900);
    assert.equal(await value('questMapDestination(questCatalog.find(q=>q.id===trackedQuestId))'),3);
    assert.equal(await value('nextQuestPortal(6,3)'),5);
    assert.equal(await value('questRouteHint(activeQuestRoute())'),'赤松除患｜可回報 › 黑風洞');
    assert.equal(await value('nextQuestPortal(6,6)'),null);
    assert.equal(await value('Boolean(questStates.pineRegion.claimed)'),false);
    const routeState = await page.evaluate(() => {
      const old=trackedQuestId,day=questStates.dailyPine.day;
      try {
        trackedQuestId='dailyPine';
        questStates.dailyPine.day='2000-01-01';
        return activeQuestRoute();
      } finally {
        questStates.dailyPine.day=day;
        trackedQuestId=old;
      }
    });
    assert.equal(routeState,null,'expired daily route clears');

    await tap(950,145);
    await page.evaluate(() => {
      enterVillage();
      p.x = 1050;
      p.y = 300;
    });
    await tap(1050, 250);
    await tap(910, 460);
    await tap(910, 460);
    const beforeDeniedReward = await value('jianghuGame.snapshot()');
    await page.evaluate(() => {
      window.originalSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = () => {throw new Error('C01 write denied');};
    });
    try {
      await chooseQuest('dailyPine');
      assert.match(await value('questNotice'), /存檔失敗/);
      const afterDeniedReward = await value('jianghuGame.snapshot()');
      for (const key of ['questStates', 'bountyReputation', 'inventory', 'silver', 'exp', 'level', 'forgeOre']) {
        assert.deepEqual(afterDeniedReward[key], beforeDeniedReward[key], key);
      }
    } finally {
      await page.evaluate(() => {Storage.prototype.setItem = window.originalSetItem;});
    }
    await chooseQuest('pineRegion');
    await chooseQuest('dailyPine');
    assert.ok(await value('questStates.pineRegion.claimed'));
    assert.ok(await value('questStates.dailyPine.claimed'));
    assert.equal(await value('bountyReputation'), 5);
    const silver = await value('jianghuGame.snapshot().silver');
    await chooseQuest('pineRegion');
    await chooseQuest('dailyPine');
    assert.equal(await value('jianghuGame.snapshot().silver'), silver);
    await tap(965, 140);
    await returnToSlots();
    await page.reload();
    await page.locator('#homeContinue').tap();
    await page.getByRole('button', {name: '進入江湖', exact: true}).tap();
    await page.locator('#game').waitFor({state: 'visible'});
    const save = await value('jianghuGame.snapshot()');
    assert.equal(await value('trackedQuestId'),null,'route is a session choice');

    assert.equal(save.mapId, 3);
    assert.equal(save.silver, silver, 'wallet survives reloading the active character');
    assert.deepEqual(save.potions, remainingSupplies, 'potion consumption survives reloading');

    assert.ok(save.questStates.pineRegion.claimed);
    assert.ok(save.questStates.dailyPine.claimed);
    assert.equal(save.bountyReputation, 5);
    // Tap the independent quest entry on the restored character.
    await tap(1210, 57);
    await tap(740, 57);
    assert.ok(await value('questOpen && questNPC === null && !worldMapOpen'));
    assert.ok(await value('questRows().some(q=>q.id==="dailyPine")'));
    assert.deepEqual(await value(`(() => {
      const byId=id=>questCatalog.find(q=>q.id===id);
      const saved=questStates;
      try {
        questStates={
          patrol:{progress:3},training:{progress:1},dailyPine:{progress:2},
          rep100:{progress:0},firstPineCommission:{progress:3}
        };
        return ['patrol','training','dailyPine','rep100','firstPineCommission']
          .map(id=>questTrackerLocation(byId(id)));
      } finally {
        questStates=saved;
      }
    })()`), ['竹林村・林伯','黑風山道','赤松林','委託人・秦遠','竹林村・秦遠']);
    const priorReputation = await value('bountyReputation');
    await tap(905, 232);
    assert.equal(await value('bountyReputation'), priorReputation);

    await tap(965, 140);
    assert.equal(await value('questOpen'), false);
    await page.evaluate(() => {
      for (const id of ['patrol','supplies','training','cliffRegion','frostRegion'])
        questStates[id]={progress:0};
    });
    await tap(740,57);
    await tap(925,535);
    assert.equal(await value('questPage'),1);
    const visibleRoute=await value('questRows().slice(questPage*3,questPage*3+3).find(questMapDestination).id');
    await chooseQuest(visibleRoute,900);
    await tap(780,145);
    assert.equal(await value('questPage'),1,'return from the map restores the tracker page');
    const mapClues = await page.evaluate(() => {
      const fillText = ctx.fillText;
      try {
        return ['cliffRegion','frostRegion'].map(id => {
          let clue;
          ctx.fillText = (message,x,y) => {
            if(x===310&&y===586)clue=message;
          };
          const quest=questCatalog.find(q=>q.id===id);
          drawWorldMap({quest,destination:quest.map,next:2,progress:'0/'+quest.count});
          return clue;
        });
      } finally { ctx.fillText = fillText; }
    });
    assert.equal(mapClues[0],'擊敗斷崖狂刀');
    assert.match(mapClues[1],/^開啟隱藏寶箱、參悟雪中遺卷（Lv\.18｜差 \d+ EXP）$/);
    await chooseQuest('frostRegion',900);
    assert.ok(await value('worldMapOpen && activeQuestRoute().quest.id==="frostRegion"'));
    const renderedBounties = await page.evaluate(() => {
      const labels=[];
      const fillText=ctx.fillText;
      ctx.fillText=(message,x,y)=>{
        if(x===310&&y>=600)labels.push(message);
      };
      try {drawWorldMap(activeQuestRoute());} finally {ctx.fillText=fillText;}
      return labels;
    });
    assert.deepEqual(renderedBounties,[
      '每日・寒霧精英　找秦遠接取｜300 EXP',
      '每日・寒霧刀尊　找秦遠接取｜400 EXP',
      '寒霧踏查　找秦遠接取｜180 EXP'
    ]);
    const bountyStates = await page.evaluate(() => {
      const frost=questCatalog.find(q=>q.id==='frostRegion');
      const day=bountyDay();
      questStates.dailyEliteFrost={day,progress:2};
      questStates.dailyBossFrost={day,progress:1};
      try {
        const current=relatedDailyHints(frost);
        questStates.dailyBossFrost.claimed=true;
        const claimed=relatedDailyHints(frost);
        questStates.dailyBossFrost.day='2000-01-01';
        const expired=relatedDailyHints(frost);
        return {current,claimed,expired};
      } finally {
        delete questStates.dailyEliteFrost;
        delete questStates.dailyBossFrost;
      }
    });
    assert.deepEqual(bountyStates.current,[
      '每日・寒霧精英　2/5｜300 EXP',
      '每日・寒霧刀尊　可回報｜400 EXP'
    ]);
    assert.deepEqual(bountyStates.claimed,['每日・寒霧精英　2/5｜300 EXP']);
    assert.match(bountyStates.expired[1],/找秦遠接取/);
    await tap(780,145);
    await tap(965,140);
    await page.evaluate(() => {
      for (const id of ['patrol','supplies','training','cliffRegion','frostRegion'])
        delete questStates[id];
    });
    await tap(1210, 57);
    await page.evaluate(() => {
      enterHuntingMap(8);
      enemies.forEach(enemy => { enemy.down = 30; });
      p.x = 300;
      p.y = 200;
    });
    await tap(640, 180);
    assert.equal(await value('openedChests.frostCache'), true);
    await page.evaluate(() => {
      level = 17;
      exp = 904;
      questStates.frostRegion={progress:30};
      p.x=520;
      p.y=540;
    });
    const frostQuest = 'questCatalog.find(q=>q.id==="frostRegion")';
    assert.equal(await value('questRemainingObjectives('+frostQuest+')'),'參悟雪中遺卷（Lv.18｜差 316 EXP）');
    assert.equal(await value('experienceToLevel(22)'),6096);
    const encounterPrompt = await page.evaluate(() => {
      const labels=[];
      const fillText = ctx.fillText;
      ctx.fillText = (message,x,y) => { if(x===640&&y>=155&&y<=205)labels.push(message); };
      try { drawChestAction(); } finally { ctx.fillText = fillText; }
      return labels;
    });
    assert.deepEqual(encounterPrompt,['參悟奇遇：雪中遺卷（需 Lv.18）','還差 316 EXP']);
    const frostSilver = await value('silver');
    await tap(640,180);
    assert.equal(await value('chestNotice'),'需要 Lv.18 才能參悟');
    assert.equal(await value('silver'),frostSilver);
    assert.equal(await value('questReady('+frostQuest+',questStates.frostRegion)'),false);
    await value('level=18');
    await tap(640,180);
    assert.equal(await value('openedChests.frostEncounter'),true);
    assert.equal(await value('silver'),frostSilver+180);
    assert.equal(await value('questRemainingObjectives('+frostQuest+')'),'');
    assert.equal(await value('questReady('+frostQuest+',questStates.frostRegion)'),true);
    await tap(640,180);
    assert.equal(await value('silver'),frostSilver+180);
    await checkBossLoot('frostBoss', '寒霧凝霜劍', 4, 0.12);
    await page.evaluate(() => { p.x = 1170; p.y = 410; });
    await holdJoystick(190, 560, 9);
    await page.evaluate(() => {
      enemies.forEach(enemy => { enemy.down = 30; });
      p.x = 650;
      p.y = 540;
    });
    const readActiveSave = () => page.evaluate(() => {
      const prefix = JianghuCharacterProgress.PREFIX;
      return Object.keys(localStorage).filter(key => key.startsWith(prefix))
        .map(key => JSON.parse(localStorage.getItem(key)).progress)
        .find(save => save.playerName === playerName);
    });
    assert.equal((await readActiveSave()).mapId, 9, 'portal saves the arrival');
    await page.evaluate(()=>{
      window.qaBagFiller=[];
      while(inventory.length<BAG_CAPACITY)qaBagFiller.push(createItem('粗製鐵劍'));
    });
    await tap(640,180);
    assert.equal(await value('chestNotice'),'背包已滿');
    assert.equal(await value('openedChests.moonCache'),undefined);
    const bagHint = await page.evaluate(()=>{
      const labels=[], fillText=ctx.fillText;
      ctx.fillText=(label,x,y)=>{if(x===310&&y>=600)labels.push(label)};
      try{
        const quest=questCatalog.find(q=>q.id==='moonRegion');
        drawWorldMap({quest,destination:9,progress:'0/40'});
      }finally{ctx.fillText=fillText}
      return labels.find(label=>label.startsWith('背包剩'));
    });
    assert.match(bagHint,/背包剩 0 格.*沈掌櫃/);
    await page.evaluate(()=>{for(const id of qaBagFiller)discardItem(id)});
    const beforeCache = await value('JSON.stringify(jianghuGame.snapshot())');
    await page.evaluate(() => {
      window.originalSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = () => {throw new Error('C01 cache write denied');};
    });
    try {
      await tap(640, 180);
      assert.match(await value('chestNotice'), /存檔失敗/);
      const afterCache = await value('jianghuGame.snapshot()');
      for (const key of ['openedChests', 'inventory', 'itemInstances', 'itemQuality', 'nextItemId', 'silver', 'forgeOre']) {
        assert.deepEqual(afterCache[key], JSON.parse(beforeCache)[key], key);
      }
    } finally {
      await page.evaluate(() => {Storage.prototype.setItem = window.originalSetItem;});
    }
    await tap(640, 180);
    assert.equal(await value('openedChests.moonCache'), true);
    assert.equal((await readActiveSave()).openedChests.moonCache, true);
    await value('p.hp=0; gameOver=true;');
    await tap(640,550);
    const revived = await readActiveSave();
    assert.equal(revived.mapId, 9);
    assert.equal(revived.player.hp, revived.player.max);
    assert.equal(revived.gameOver, false);
    assert.equal(revived.openedChests.moonCache, true);
    const chestSilver = await value('silver');
    await tap(640, 180);
    assert.equal(await value('silver'), chestSilver, 'one-time chest cannot pay twice');
    await page.evaluate(() => { p.x = 320; p.y = 220; level=21; exp=1500; });
    assert.equal(await value('questRemainingObjectives(questCatalog.find(q=>q.id==="moonRegion"))'),
      '擊敗玄月戰將、參悟古道石碑（Lv.22｜差 80 EXP）');
    await tap(640, 180);
    assert.equal(await value('Boolean(openedChests.moonEncounter)'), false, 'encounter requires Lv.22');
    await page.evaluate(() => { level = 22; });
    assert.equal(await value('questRemainingObjectives(questCatalog.find(q=>q.id==="moonRegion"))'),
      '擊敗玄月戰將、參悟古道石碑');
    await tap(640, 180);
    assert.equal(await value('openedChests.moonEncounter'), true);
    await checkBossLoot('moonBoss', '玄月斬星劍', 5, 0.08);

    await page.evaluate(() => {
      ['寒霧戰衣', '寒霧戰冠', '玄月戰衣', '玄月戰冠'].forEach(name => createItem(name));
    });
    const tapEquipment = async name => {
      const index = await page.evaluate(item => inventory.findIndex(id => baseName(id) === item), name);
      assert.ok(index >= 0, name);
      let current = await value('bagPage');
      const target = Math.floor(index / 4);
      while (current !== target) {
        await tap(current < target ? 795 : 470, 250);
        const next = await value('bagPage');
        assert.notEqual(next, current, 'bag page changes on touch');
        current = next;
      }
      await tap(620, 295 + (index % 4) * 62);
      await tap(980, 475);
    };
    await tap(1210, 57);
    await tap(1116, 57);
    await tapEquipment('寒霧護腕');
    await tapEquipment('寒霧戰衣');
    assert.equal(await value('regionalBonus("guard")'), 7);
    await tapEquipment('寒霧戰冠');
    await tapEquipment('寒霧凝霜劍');
    assert.equal(await value('regionalBonus("def")'), 10);
    await tapEquipment('寒霧護腕');
    assert.equal(await value('regionalBonus("def")'), 0);
    await tapEquipment('寒霧戰衣');
    await tapEquipment('寒霧戰冠');
    assert.equal(await value('regionalBonus("guard")'), 0);
    for (const name of ['玄月戰靴', '玄月戰衣', '玄月戰冠', '玄月斬星劍']) await tapEquipment(name);
    assert.equal(await value('regionalBonus("crit")'), 8);
    assert.equal(await value('regionalBonus("critDamage")'), 20);
    await tapEquipment('玄月戰冠');
    assert.equal(await value('regionalBonus("critDamage")'), 0);
    await tapEquipment('玄月戰冠');
    await returnToSlots();
    await page.reload();
    await page.locator('#homeContinue').tap();
    await page.getByRole('button', {name: '進入江湖', exact: true}).tap();
    assert.equal(await value('openedChests.frostEncounter'), true);
    assert.equal(await value('questReady('+frostQuest+',questStates.frostRegion)'),true);
    assert.equal(await value('regionalBonus("critDamage")'), 20);
    assert.equal(await value('openedChests.moonEncounter'), true);
    await value('enterVillage(); p.x=1050; p.y=300');
    await tap(1050,250);
    await tap(910,460);
    await tap(910,460);
    const beforeFrostClaim = await value('silver');
    const frostReward = await value('questRewards.frostRegion.silver');
    await chooseQuest('frostRegion',900);
    assert.ok(await value('questStates.frostRegion.claimed && !worldMapOpen'));
    assert.equal(await value('silver'),beforeFrostClaim+frostReward);
    await chooseQuest('frostRegion',900);
    assert.equal(await value('silver'),beforeFrostClaim+frostReward);
    assert.equal(await value('questNotice'),'玄月秘聞｜Lv.22–25');
    assert.equal(await value('Boolean(questStates.moonRegion)'),false,'next commission waits for acceptance');
    assert.ok(await value('questRows().slice(questPage*3,questPage*3+3).some(q=>q.id==="moonRegion")'));
    await chooseQuest('moonRegion');
    assert.equal(await value('questStates.moonRegion.progress'),0);
    await chooseQuest('moonRegion',900);
    assert.equal(await value('activeQuestRoute().destination'),9);
    await tap(780,145);
    assert.equal(await value('questNPC'),'traveler');
    await tap(965,140);
    // Reopen the NPC page to accept both outing surveys.
    await tap(1050,250);
    await tap(910,460);
    await tap(910,460);
    await chooseQuest('frostSurvey');
    await chooseQuest('moonSurvey');
    await tap(965,140);
    await value('enterHuntingMap(8); p.x=280; p.y=510; enemies.forEach(e=>e.down=30)');
    const placeAtSurvey = id => page.evaluate(id => {
      const landmark = chestCatalog.find(entry => entry.id === id);
      p.x=landmark.x;
      p.y=landmark.y;
      enemies.forEach(enemy => enemy.down=30);
    },id);
    const enterSurvey = async id => {
      await placeAtSurvey(id);
      assert.equal(await value('nearbyChest()?.id'),id);
      await tap(640,180);
      assert.equal((await readActiveSave()).openedChests[id],true);
    };
    await page.evaluate(() => {
      window.originalSetItem=Storage.prototype.setItem;
      Storage.prototype.setItem=()=>{throw new Error('survey write denied')};
    });
    try {
      await tap(640,180);
      assert.match(await value('chestNotice'),/存檔失敗/);
      assert.equal(await value('openedChests.frostTrailMarker'),undefined);
    } finally {
      await page.evaluate(()=>{Storage.prototype.setItem=window.originalSetItem});
    }
    await enterSurvey('frostTrailMarker');
    await enterSurvey('frostWatchMarker');
    assert.equal(await value('questMapDestination(questCatalog.find(q=>q.id==="frostSurvey"))'),3);
    await value('enterHuntingMap(8); p.x=1170; p.y=410');
    await holdJoystick(190,560,9);
    await enterSurvey('moonBridgeMarker');
    await enterSurvey('moonRoadMarker');
    await value(`for(let i=0;i<40;i++)questEvent('kill','moonGuard',9);
      enemies=[makeHuntingEnemy('moonBoss',p.x+35,p.y,25)];
      enemies[0].hp=1; enemies[0].down=10; p.face=1;`);
    await tap(1100,570);
    await page.waitForFunction(()=>questStates.moonRegion?.bossDone===true);
    assert.equal(await value('activeQuestRoute().destination'),3);
    await value('enterVillage(); p.x=1050; p.y=300');
    await tap(1050,250);
    await tap(910,460);
    await tap(910,460);
    for(const [id,reward] of [['frostSurvey',75],['moonSurvey',100]]){
      const before=await value('silver');
      await chooseQuest(id);
      assert.equal((await readActiveSave()).questStates[id].claimed,true);
      await chooseQuest(id);
      assert.equal(await value('silver'),before+reward,'survey rewards are once per character');
    }
    const moonPayBefore=await value('silver');
    await chooseQuest('moonRegion');
    assert.equal(await value('silver'),moonPayBefore+800);
    assert.equal((await readActiveSave()).questStates.moonRegion.claimed,true);
    await chooseQuest('moonRegion');
    assert.equal(await value('silver'),moonPayBefore+800);
    await tap(965,140);
    console.log('C01 Moon follow-up: seeded exploration and hunt, touch Boss and turn-in, persistent one-time reward passed');
    await returnToSlots();
    await page.getByRole('button', {name: '建立角色', exact: true}).first().tap();
    await page.locator('#nameInput').fill('獨立存檔');
    await page.locator('#startBtn').tap();
    assert.equal(await value('bountyReputation'), 0);
    assert.deepEqual(await value('Object.keys(openedChests)'), []);
    assert.deepEqual(await value('Object.keys(questStates)'), []);
    assert.equal(await value('regionalBonus("critDamage")'), 0);
    await returnToSlots();
    await page.getByRole('article').filter({hasText: '回歸劍俠'}).getByRole('button', {name: '進入江湖', exact: true}).tap();
    assert.ok(await value('questStates.frostRegion.claimed && openedChests.frostEncounter'));
    assert.equal(await value('silver'),moonPayBefore+800);
    const originalDay = await value('bountyLastDay');
    await page.clock.setFixedTime(new Date(Date.parse(originalDay + 'T16:00:01Z')));
    await tap(1210, 57);
    await tap(834, 57);
    await tap(780, 145);
    assert.equal(await value('questOpen'), true);
    await page.waitForFunction(() => !window.jianghuGame.snapshot().questStates.dailyPine, null, {timeout: 5000});
    assert.equal(await value('Boolean(questStates.dailyPine)'), false);
    assert.equal(await value('questStates.pineRegion.claimed'), true);
    assert.equal(await value('bountyReputation'), 5);
    await page.clock.setFixedTime(new Date(Date.parse(originalDay + 'T16:00:01Z') + 86400000));
    await page.reload();
    await page.locator('#homeContinue').tap();
    await page.getByRole('article').filter({hasText: '回歸劍俠'}).getByRole('button', {name: '進入江湖', exact: true}).tap();
    assert.equal(await value('bountyLastDay'), new Date(Date.parse(originalDay) + 2 * 86400000).toISOString().slice(0, 10));
    assert.equal(await value('questStates.pineRegion.claimed'), true);
    assert.equal(await value('bountyReputation'), 5);
    assert.equal(await page.evaluate(key => localStorage.getItem(key), legacyKey), 'legacy-fixture');
    // A4-73: exercise the actual canvas controls with isolated character saves.
    const first = 'firstPineCommission';
    const create = async (name, job) => {
      await page.getByRole('button', {name: '建立角色', exact: true}).first().tap();
      await page.locator('#nameInput').fill(name);
      await page.locator('.classBtn').filter({hasText: job}).tap();
      await page.locator('#startBtn').tap();
      await page.locator('#game').waitFor({state: 'visible'});
    };
    const reloadCharacter = async name => {
      await page.reload();
      await page.locator('#homeContinue').tap();
      await page.getByRole('article').filter({hasText: name}).getByRole('button', {name: '進入江湖', exact: true}).tap();
      await page.locator('#game').waitFor({state: 'visible'});
    };
    const talkToTraveler = async () => {
      await value('p.x=1050; p.y=300');
      await tap(1050, 250);
      await tap(910, 460);
      await tap(910, 460);
      assert.equal(await value('questRows()[0].id'), first);
    };
    const screenshot = async name => {
      if (!process.env.GAME_TEST_SHOTS) return;
      await value('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
      await page.screenshot({path: process.env.GAME_TEST_SHOTS + '/' + name + '.png'});
    };
    const commission = () => value('questStates.firstPineCommission');
    const wallet = () => value('[silver,exp,forgeOre,bountyReputation,martialPoints,sectContribution]');

    // Reuse the existing fresh second slot, then create the remaining two classes
    // in its place after verifying each character independently.
    await returnToSlots();
    await page.getByRole('article').filter({hasText: '獨立存檔'}).getByRole('button', {name: '進入江湖', exact: true}).tap();
    for (const [name, job, weapon, atk] of [
      ['獨立存檔', '劍俠', '青鋼長劍', 9],
      ['赤松弓', '遊俠', '青木長弓', 8],
      ['赤松槍', '武者', '精鐵長槍', 10]
    ]) {
      if (job !== '劍俠') await create(name, job);
      assert.equal(await commission(), undefined);
      const starterAtk = await value('itemStat(equipped,"atk")');
      await value('enterVillage(); questEvent("kill","raider",6)');
      await talkToTraveler();
      if (job === '劍俠') await screenshot('01-accept');
      await chooseQuest(first);
      assert.equal((await commission()).progress, 0);
      await reloadCharacter(name);
      await tap(1210, 57);
      await tap(834, 57);
      assert.equal(await value('firstCommissionNextMap()'), 2);
      if (job === '劍俠') await screenshot('02-en-route');
      await tap(950, 145);

      await value('enterHuntingMap(6); enemies=[]; questEvent("kill","raider",7); questEvent("kill","cliffBoss",6); questEvent("collect","equipment",6)');
      assert.equal((await commission()).progress, 0);
      for (const [index, id] of ['raider','marksman','rarePine'].entries()) {
        await page.evaluate(id => {
          const enemy = makeHuntingEnemy(id,p.x+35,p.y,10);
          enemies=[enemy];
          enemy.hp=1;
          enemy.down=10;
          const roll=Math.random;
          Math.random=()=>0.99;
          try { damageEnemy(enemy,30,0,0); damageEnemy(enemy,30,0,0); }
          finally { Math.random=roll; }
        }, id);
        assert.equal((await commission()).progress, index+1);
        if (job === '劍俠') await reloadCharacter(name);
      }
      assert.equal(await value('firstCommissionNextMap()'), 5);
      assert.equal(await value('firstCommissionNextMap(9)'), 8);
      if (job === '劍俠') {
        await tap(1210, 57);
        await tap(834, 57);
        await screenshot('03-return');
        await tap(950, 145);
      }
      await value('enterVillage()');
      if (job === '劍俠') {
        await value('while(inventory.length<80)createItem("粗製鐵劍"); gameHome.persist()');
        await talkToTraveler();
        await chooseQuest(first);
        assert.match(await value('questNotice'), /背包已滿/);
        await reloadCharacter(name);
        assert.equal((await commission()).claimed, false);
        assert.equal(await value('inventory.length'), 80);
        await value('discardItem(inventory.at(-1)); gameHome.persist()');
      }
      await talkToTraveler();
      if (job === '劍俠') {
        await value('window.originalStoreWrite=Storage.prototype.setItem; Storage.prototype.setItem=function(){throw Error("測試拒絕寫入")}');
        await chooseQuest(first);
        assert.match(await value('questNotice'), /存檔失敗/);
        assert.equal(await value('inventory.length'), 79);
        assert.equal((await commission()).claimed, false);
        await value('Storage.prototype.setItem=window.originalStoreWrite');
      }
      // A separate stale tab can attempt the same claim after the primary commits it.
      const stale = job === '劍俠' ? await context.newPage() : null;
      if (stale) {
        await value('createItem("青鋼長劍"); discardItem(inventory.find(id=>id!==equipped&&baseName(id)==="粗製鐵劍")); gameHome.persist()');
        await stale.goto(new URL('a4-59-playtest.html', base).href);
        await stale.locator('#homeContinue').tap();
        await stale.getByRole('article').filter({hasText: name}).getByRole('button', {name: '進入江湖', exact: true}).tap();
        await stale.locator('#game').waitFor({state: 'visible'});
      }
      const before = await wallet();
      await chooseQuest(first);
      const reward = (await commission()).rewardId;
      assert.ok(reward);
      assert.deepEqual(await wallet(), before);
      assert.deepEqual(await page.evaluate(id => [baseName(id),itemStat(id,'atk'),qualityOf(id).tier],reward), [weapon,atk,1]);
      if (stale) {
        const message = await stale.evaluate(() => {openQuests('traveler'); return claimFirstCommission('traveler')});
        assert.match(message, /存檔失敗/);
        assert.equal(await stale.evaluate('inventory.length'), 79);
        await stale.close();
      }
      await reloadCharacter(name);
      await talkToTraveler();
      if (job === '遊俠') {
        const prior = await value('JSON.stringify(jianghuGame.snapshot())');
        await tap(910, 228);
        assert.equal(await value('bagSelected'), reward);
        await tap(980, 475);
        assert.equal(await value('equipped'), reward);
        await page.evaluate(raw => {jianghuGame.restore(JSON.parse(raw)); gameHome.persist();}, prior);
        await talkToTraveler();
        await value('discardItem(questStates.firstPineCommission.rewardId)');
        await tap(910, 228);
        assert.match(await value('questNotice'), /獎勵已不在背包/);
        await reloadCharacter(name);
        assert.notEqual(await value('createItem("青木長弓")'),reward,'an issued reward ID cannot be reused after reload');
        await talkToTraveler();
        await tap(910,266);
      } else {
        await tap(910, 228);
        assert.equal(await value('bagSelected'), reward);
        assert.equal(atk-starterAtk, 6);
        if (job === '劍俠') await screenshot('04-equip');
        await tap(980, 475);
        assert.equal(await value('equipped'), reward);
      }
      await reloadCharacter(name);
      assert.equal((await commission()).finished, true);
      assert.equal((await commission()).rewardId, reward);
      assert.ok(await value('!firstCommissionVisible()'));

      const martial = {
        '劍俠': {key: 'yude', row: 260},
        '遊俠': {key: 'rapid', row: 350},
        '武者': {key: 'sweep', row: 320}
      }[job];
      await value('gainExp(expNeed()-exp)');
      const earnedPoints = await value('martialPoints');
      const proficiency = () => page.evaluate(key => martialGrowth[key].proficiency, martial.key);
      await tap(1210,57);
      await tap(1022,57);
      assert.equal(await value('martialTab'), await value('jobProfile().tab'));
      await tap(550,545);
      assert.equal(await value('martialPoints'),earnedPoints,'former test button cannot grant points');
      if (job !== '劍俠') {
        await tap(770,martial.row);
        assert.equal(await value('martialPoints'),earnedPoints-1,'class skill uses one earned point');
      }
      const beforeHit = await proficiency();
      await tap(870,martial.row);
      assert.equal(await proficiency(),beforeHit,'former test button cannot grant proficiency');
      await tap(1022,57);
      await value(`enterHuntingMap(6); enemies=[makeHuntingEnemy('raider',p.x+110,p.y,10)];
        enemies[0].down=10; enemies[0].hp=enemies[0].max=1000;`);
      await tap(1030,450);
      await page.waitForFunction(key=>martialGrowth[key].proficiency>0,martial.key);
      const afterHit = await proficiency();
      assert.ok(afterHit>beforeHit,'active class skill earns proficiency on hit');
      await reloadCharacter(name);
      assert.equal(await proficiency(),afterHit);
      assert.ok(await page.evaluate(key=>isLearnedMartial(key),martial.key));
      await page.evaluate(key=>{
        const growth=martialGrowth[key];
        growth.level=5;
        growth.proficiency=proficiencyGoal(growth);
        martialPoints=1;
      },martial.key);
      await tap(1210,57);
      await tap(1022,57);
      if(job==='劍俠'){
        await page.evaluate(()=>{
          window.originalBreakthroughWrite=Storage.prototype.setItem;
          Storage.prototype.setItem=()=>{throw new Error('breakthrough write denied')};
        });
        try {
          const before=await proficiency();
          await tap(770,martial.row);
          assert.equal(await value('martialNotice'),'存檔失敗，突破已撤回');
          assert.equal(await value('martialPoints'),1);
          assert.equal(await proficiency(),before);
        } finally {
          await page.evaluate(()=>{Storage.prototype.setItem=window.originalBreakthroughWrite});
        }
      }
      await tap(770,martial.row);
      assert.equal(await value('martialNotice'),'突破成功，武學升至 Lv.6');
      await reloadCharacter(name);
      const growth=await page.evaluate(key=>martialGrowth[key],martial.key);
      assert.equal(growth.level,6);
      assert.equal(growth.breakthrough,true);
      assert.equal(growth.proficiency,0);
      assert.equal(await value('martialPoints'),0);
      await returnToSlots();
      if (job === '劍俠') {
        const remove = page.getByRole('article').filter({hasText: name}).getByRole('button', {name:'刪除角色'});
        page.once('dialog', dialog => dialog.accept(name));
        await remove.tap();
      }
    }
    await page.getByRole('article').filter({hasText: '回歸劍俠'}).getByRole('button', {name: '進入江湖', exact: true}).tap();
    assert.equal(await commission(), undefined);
    assert.deepEqual(await value(`(() => {
      const save=JSON.parse(JSON.stringify(jianghuGame.snapshot()));
      delete save.firstCommissionEligible;
      const samples=[[3,{},{},true],[5,{},{},true],[8,{},{},false],
        [3,{pineRegion:{progress:0}},{},false],[3,{},{7:{enemies:makeHuntingArea(7),groundDrops:[]}},false]];
      return samples.map(([map,quests,regions,eligible])=>{
        jianghuGame.restore({...JSON.parse(JSON.stringify(save)),mapId:map,questStates:quests,regionStates:regions});
        return firstCommissionEligible===eligible;
      });
    })()`),[true,true,true,true,true]);
    assert.deepEqual(errors, []);
    console.log('Browser passed: save isolation, village and high-region portals, daily bounty, Boss loot, damage text, caches, gear sets and A4-73 first commission');
  } catch (error) {
    await page.screenshot({path: 'browser-failure.png'}).catch(() => {});
    throw error;
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
