// Realm encounters share the field challenge loop and use its transactional settlement.
const realmDifficulties=[
 {title:'霜印秘境・尋幽',minLevel:25,waves:[['frostBlade','frostArcher'],['realmSeal','moonGuard']],
  boss:'realmKeeper',seals:1,ringRadius:125,ringDamage:65,ringDelay:1.35,
  exp:700,silver:320,ore:6,jade:1,manualChance:.18,chance:.12,prize:'霜印佩',source:'frost-realm'},
 {title:'霜印秘境・險境',minLevel:28,waves:[['moonGuard','frostArcher','frostBlade'],['realmSeal','moonCaptain','frostArcher']],
  boss:'realmKeeper',seals:2,ringRadius:152,ringDamage:86,ringDelay:1.15,
  exp:850,silver:400,ore:8,jade:2,manualChance:.25,chance:.06,prize:'秘境玄衣',source:'frost-realm'}
];
itemData['霜印佩']={slot:'頸部',def:11,tier:4,color:'#ffc35c',id:'realm-frost-pendant'};
itemData['秘境玄衣']={slot:'身體',def:16,tier:5,color:'#ff7777',id:'realm-frost-coat'};
let realmDifficulty=0;

function isRealmMap(){
 return mapId===10;
}
function realmUnlocked(){
 return questStates.starPass?.claimed===true;
}
function realmBossDamage(enemy,damage){
 const run=challengeRun;
 if(!run?.config.seals||enemy.monsterId!==run.config.boss)return damage;
 if(run.shield)return 0;
 // A single high-damage hit cannot bypass the seal stage.
 if(!run.reserve)return Math.min(damage,enemy.hp-Math.floor(enemy.max*.6));
 return damage;
}
function updateRealmBoss(run,boss,dt){
 const config=run.config;
 if(!run.reserve&&boss.hp<=Math.floor(boss.max*.6)){
  run.reserve=true;
  run.shield=true;
  boss.warn=boss.chargeWarn=boss.chargeT=0;
  for(let i=0;i<config.seals;i++)enemies.push(makeHuntingEnemy('realmSeal',540+i*380,480-i*190,config.minLevel));
  fx.push({x:W/2,y:170,t:1.6,max:1.6,map:true,name:'霜印護體｜先擊破護衛'});
 }
 if(run.shield){
  if(enemies.some(enemy=>enemy.monsterId==='realmSeal'&&enemy.hp>0))return;
  run.shield=false;
  boss.down=1.6;
  run.ringWait=2.4;
 }
 if(!run.reserve)return;
 if(run.ring){
  run.ring.seconds-=dt;
  if(run.ring.seconds>0)return;
  if(dist(run.ring,p)<=config.ringRadius&&invuln<=0)hurtPlayer(config.ringDamage,.55);
  fx.push({x:run.ring.x,y:run.ring.y,t:.32,max:.32,heavy:true});
  run.ring=null;
  boss.down=Math.max(boss.down,1.15);
  run.ringWait=4.5;
  return;
 }
 run.ringWait-=dt;
 if(run.ringWait<=0){
  run.ring={x:p.x,y:p.y,seconds:config.ringDelay};
  boss.warn=boss.chargeWarn=boss.chargeT=0;
 }
}
function drawRealmWarning(){
 const run=challengeRun;
 if(!run?.ring)return;
 const {x,y,seconds}=run.ring;
 ctx.save();
 ctx.fillStyle='#753efa55';ctx.strokeStyle='#ddbbff';ctx.lineWidth=5;
 ctx.beginPath();ctx.arc(x,y,run.config.ringRadius,0,Math.PI*2);ctx.fill();ctx.stroke();
 ctx.font='bold 22px sans-serif';ctx.textAlign='center';ctx.fillStyle='#fff';
 ctx.fillText('寒印爆裂 '+seconds.toFixed(1),x,y-35);
 ctx.restore();
}
