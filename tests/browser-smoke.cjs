const assert = require('node:assert/strict');
const {chromium} = require('playwright');

async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.GAME_TEST_CHROMIUM || undefined
  });
  const context = await browser.newContext({
    viewport: {width: 844, height: 390}, isMobile: true, hasTouch: true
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
    assert.equal(await value('jianghuGame.snapshot().playerName'), '回歸劍俠');

    // Seed deterministic combat and late-game positions in an isolated browser context.
    await value('enemies=[makeHuntingEnemy("bandit",p.x+40,p.y,5)]; enemies[0].down=10');
    const hp = await value('enemies[0].hp');
    await tap(1100, 570);
    assert.ok(await value('enemies[0].hp') < hp, 'basic attack damages the target');
    assert.ok(await value('inventory.includes(equipped)'), 'starter weapon is equipped');
    const armor = await value('createItem("寒霧護腕")');
    assert.ok(armor);
    await value('equipItem(' + JSON.stringify(armor) + ')');
    assert.ok(await value('Object.values(gear).includes(' + JSON.stringify(armor) + ')'), 'armor equips');

    // Exercise the actual portal, NPC dialogue and quest list through touch.
    await value('enterHuntingMap(2); p.x=100; p.y=410; enemies=[]');
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchStart', touchPoints: [await point(150, 560)]
    });
    await page.waitForFunction(() => window.jianghuGame.snapshot().mapId === 3, null, {timeout: 5000});
    await touch.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
    await value('p.x=1050; p.y=300');
    await tap(1050, 250);
    assert.equal(await value('npcDialogue?.id'), 'traveler');
    await tap(910, 460);
    await tap(910, 460);
    assert.ok(await value('questOpen && questNPC==="traveler"'));
    const pineIndex = await value('questRows().findIndex(row => row.id === "pineRegion")');
    assert.ok(pineIndex >= 0);
    for (let i = 0; i < Math.floor(pineIndex / 3); i++) await tap(925, 535);
    const pineRow = 230 + (pineIndex % 3) * 100;
    await tap(645, pineRow);
    assert.ok(await value('Boolean(questStates.pineRegion)'));
    await value('for (let i=0;i<20;i++) questEvent("kill","raider",6)');
    await tap(645, pineRow);
    assert.ok(await value('questStates.pineRegion.claimed'));
    const silver = await value('jianghuGame.snapshot().silver');
    await tap(645, pineRow);
    assert.equal(await value('jianghuGame.snapshot().silver'), silver);
    await tap(965, 140);
    await tap(1210, 57);
    await tap(928, 57);
    await page.locator('#dialogConfirm').tap();
    await page.locator('#a459Slots').waitFor({state: 'visible'});
    await page.reload();
    await page.locator('#homeContinue').tap();
    await page.getByRole('button', {name: '進入江湖', exact: true}).tap();
    await page.locator('#game').waitFor({state: 'visible'});
    const save = await value('jianghuGame.snapshot()');
    assert.equal(save.mapId, 3);
    assert.ok(save.questStates.pineRegion.claimed);
    assert.ok(Object.values(save.gear).includes(armor));
    assert.equal(await page.evaluate(key => localStorage.getItem(key), legacyKey), 'legacy-fixture');
    assert.deepEqual(errors, []);
    console.log('Browser passed: create, combat, equipment, village portal, traveler, quest, save/reload');
  } catch (error) {
    await page.screenshot({path: 'browser-failure.png'}).catch(() => {});
    throw error;
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
