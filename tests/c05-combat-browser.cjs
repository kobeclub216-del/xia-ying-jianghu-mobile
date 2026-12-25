const assert=require('node:assert/strict');
const {chromium}=require('playwright');

async function run(){
 const browser=await chromium.launch({executablePath:process.env.GAME_TEST_CHROMIUM||undefined});
 try{
  for(const [job,basic,skillId] of [['劍俠','sword','yude'],['遊俠','bow','rapid'],['武者','spear','sweep']]){
   const context=await browser.newContext({
    viewport:{width:Number(process.env.GAME_TEST_WIDTH||844),height:Number(process.env.GAME_TEST_HEIGHT||390)},hasTouch:true,isMobile:true
   });
   try{
    const page=await context.newPage();
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>1;});
    await page.goto(new URL('a4-59-playtest.html',process.env.GAME_TEST_URL||'http://127.0.0.1:8765').href);
    await page.locator('#homeNew').tap();
    await page.getByRole('button',{name:'建立角色',exact:true}).first().tap();
    await page.locator('button[data-job="'+job+'"]').tap();
    await page.locator('#startBtn').tap();
    const box=await page.locator('#game').boundingBox();
    const tap=(x,y)=>page.touchscreen.tap(box.x+x*box.width/1280,box.y+y*box.height/720);
    const check=code=>page.evaluate(code);
    await check(`(()=>{
     enterHuntingMap(7);p.x=500;p.y=410;p.face=1;
     window.prepareCombat=()=>{
      enemies=[makeHuntingEnemy('sentinel',580,410,14),makeHuntingEnemy('sentinel',415,410,14)];
      enemies.forEach(enemy=>{enemy.down=20});
      cancelPlayerAttack();p.attT=0;skillCD=0;sweepCD=0;projectiles=[];rapidBurst=null;
     };
     martialPoints=3;
     if(playerJob==='遊俠')learnRapid();
     if(playerJob==='武者')learnSweep();
     prepareCombat();
    })()`);
    await tap(1100,570);
    const noImmediate=()=>check('enemies.every(enemy=>enemy.hp===enemy.max)&&projectiles.length===0');
    assert.equal(await noImmediate(),true);
    await check('resolvePlayerAttack(playerAttackTiming.'+basic+'.active-.001)');
    assert.equal(await noImmediate(),true);
    await check('resolvePlayerAttack(.002);advanceProjectiles(.2)');
    assert.deepEqual(await check('enemies.map(enemy=>enemy.hp<enemy.max)'),[true,false]);
    const hp=await check('enemies[0].hp');
    await check('resolvePlayerAttack(.25);advanceProjectiles(.25)');
    assert.equal(await check('enemies[0].hp'),hp);
    await check('prepareCombat()');
    await tap(1030,450);
    assert.equal(await noImmediate(),true);
    await check('resolvePlayerAttack(playerAttackTiming.'+skillId+'.active+.001);advanceProjectiles(.2)');
    assert.deepEqual(await check('enemies.map(enemy=>enemy.hp<enemy.max)'),[true,false]);
    await check('prepareCombat()');
    await tap(1100,570);
    await check('dodge();resolvePlayerAttack(.3);advanceProjectiles(.3)');
    assert.equal(await noImmediate(),true);
    await check('p.dodgeT=0;prepareCombat();');
    await tap(1100,570);
    await check('enterHuntingMap(8);resolvePlayerAttack(1)');
    assert.equal(await check('playerAttackEvent===null&&projectiles.length===0'),true);
    const collision=await check(`(()=>{
     const inside=projectileEntry(50,400,500,0,{x:220,y:400},20);
     p.x=530;p.y=460;invuln=0;
     const hp=p.hp;
     projectiles=[{x:300,y:460,dx:1,dy:0,speed:1200,life:.5,dmg:30,enemy:true}];
     advanceProjectiles(.4);
     return [inside,p.hp<hp,projectiles.length];
    })()`);
    assert.deepEqual(collision,[.3,true,0]);
    if(job==='劍俠'){
     const moves=await check(`(()=>{
      enterHuntingMap(8);
      p.x=500;p.y=410;p.hp=p.max;invuln=0;
      const slash=makeHuntingEnemy('bandit',440,410,13);
      startEnemyMove(slash,'slash');
      const windup=enemyActions.get(slash);
      const hp=p.hp;
      advanceEnemyMove(slash,windup,.20);
      const held=p.hp===hp&&enemySpecialPreview(slash)===null;
      p.x=380;
      advanceEnemyMove(slash,windup,.2);
      const dodgedByPosition=p.hp===hp;
      p.x=560;
      const spear=makeHuntingEnemy('sentinel',430,410,15);
      startEnemyMove(spear,'pike');
      advanceEnemyMove(spear,enemyActions.get(spear),.49);
      const spearHit=p.hp<hp;
      const guard=makeHuntingEnemy('moonGuard',500,410,22);
      p.x=570;startEnemyMove(guard,'counter');
      const defended=enemyGuardDamage(guard,100)===63;
      p.x=430;
      const flanked=enemyGuardDamage(guard,100)===100;
      const boss=makeHuntingEnemy('moonBoss',500,410,25);
      startEnemyMove(boss,'bossSlash');
      const plain=enemySpecialPreview(boss)===null;
      startEnemyMove(boss,'bossHeavy');
      const special=enemySpecialPreview(boss)?.id==='bossHeavy';
      startEnemyMove(boss,'bossCharge');
      const radii=[];
      const drawArc=ctx.arc;
      ctx.arc=(x,y,radius)=>radii.push(radius);
      try{drawSpecialEnemyPreview(boss);}finally{ctx.arc=drawArc;}
      const chargeRadius=radii.length===2&&radii.every(radius=>radius===enemyMoves.bossCharge.radius);
      resetEnemyAttacks([boss,guard]);
      const cleared=!enemyActions.has(boss)&&boss.warn===0;
      const scout=makeHuntingEnemy('raider',500,410,13);
      p.x=560;p.hp=p.max;invuln=0;
      startEnemyMove(scout,'quick');
      const quick=enemyActions.get(scout);
      advanceEnemyMove(scout,quick,.3);
      const afterFirst=p.hp;
      invuln=0;
      advanceEnemyMove(scout,quick,.37);
      const secondHit=afterFirst<p.max&&p.hp<afterFirst;
      const healthy=chooseEnemyMove(boss,270,2)==='bossCharge';
      boss.hp=boss.max/2;
      const phaseVolley=chooseEnemyMove(boss,270,2)==='bossVolley';
      return {held,dodgedByPosition,spearHit,defended,flanked,plain,special,chargeRadius,cleared,secondHit,healthy,phaseVolley};
     })()`);
     assert.ok(Object.values(moves).every(Boolean),JSON.stringify(moves));
     console.log('AI lock, pike, double slash, guard flank, boss warning policy and phases passed');
    }
    assert.deepEqual(errors,[]);
    console.log(job+' windup, one directional hit, skill, dodge, transition and swept collision passed');
   }finally{await context.close();}
  }
 }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
