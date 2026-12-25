// Manual trial instances borrow the field's visuals and combat without changing its quest state.
const trialMoonWeapons={'劍俠':'月脈斷星劍','遊俠':'月脈逐星弓','武者':'月脈破辰槍'};
for(const [job,name] of Object.entries(trialMoonWeapons)){
 const {type,atk,tier,color}=itemData[moonWeapons[job]];
 itemData[name]={type,atk,tier,color,id:'moon-trial-'+jobProfiles[job].tab};
}
const fieldChallenges=Object.freeze({
 6:{title:'赤松伏擊',minLevel:11,wave:['raider','marksman','pineWolf'],boss:'fieldBoss',
  reserve:'marksman',exp:210,silver:110,ore:3,chance:.16,prize:'銀狼之墜'},
 7:{title:'斷崖守勢',minLevel:14,wave:['sentinel','marksman','commander'],boss:'cliffBoss',
  reserve:'marksman',exp:300,silver:155,ore:4,chance:.18,weapons:cliffWeapons},
 8:{title:'寒霧刀陣',minLevel:18,wave:['frostBlade','frostArcher','moonGuard'],boss:'frostBoss',
  reserve:'frostArcher',exp:440,silver:220,ore:5,chance:.12,weapons:frostWeapons},
 9:{title:'玄月破陣',minLevel:22,wave:['moonGuard','frostArcher','moonCaptain'],boss:'moonBoss',
  reserve:'frostArcher',exp:600,silver:300,ore:6,chance:.08,source:'moon-challenge',weapons:trialMoonWeapons}
});
let challengePanel=false;
let challengeRun=null;
let challengeNotice='';
function challengePrize(config,job,random=Math.random){
 if(random()>=config.chance)return null;
 return config.weapons?.[job]||config.prize||null;
}
function challengeButtonHit(point){
 return point.x>=1010&&point.x<=1155&&point.y>=168&&point.y<=214;
}
function selectedChallenge(){
 return isRealmMap()?realmDifficulties[realmDifficulty]:fieldChallenges[mapId];
}
function spawnChallengeWave(config,index){
 const ids=config.waves?.[index]||config.wave;
 return ids.map((id,i)=>makeHuntingEnemy(id,515+170*i,300+75*(i%2),config.minLevel+1));
}
function startFieldChallenge(){
 const config=selectedChallenge();
 if(!config||offlineRecord||challengeRun||huntSession||huntModalOpen()||huntPanel||p.hp<=0||document.hidden)return false;
 if(config.seals&&!realmUnlocked()){challengeNotice='請先回報落星防線';return false;}
 if(level<config.minLevel){challengeNotice='需要 Lv.'+config.minLevel;return false;}
 clearHuntAttacks();
 resetEnemyAttacks(enemies);
 challengeRun={config,phase:'wave',waveIndex:0,reserve:false,reward:null,field:{
  x:p.x,y:p.y,enemies,groundDrops,loot,bossSpawned,bossDefeated
 }};
 challengePanel=false;
 challengeNotice='';
 p.x=260;p.y=410;p.attT=p.dodgeT=0;
 classDodgeMove=null;wolfDash=null;projectiles=[];fx=[];groundDrops=[];loot=null;
 enemies=spawnChallengeWave(config,0);
 return true;
}
function advanceFieldChallenge(dt=0){
 const run=challengeRun;
 if(!run||p.hp<=0||run.phase==='result')return;
 const config=run.config;
 if(run.phase==='boss'){
  const boss=enemies.find(enemy=>enemy.boss);
  if(config.seals&&boss?.hp>0)updateRealmBoss(run,boss,dt);
  else if(!config.seals&&!run.reserve&&boss?.hp>0&&bossPhase(boss)>=2){
   run.reserve=true;
   enemies.push(makeHuntingEnemy(config.reserve,950,470,config.minLevel+1));
  }
 }
 if(p.hp<=0||enemies.some(enemy=>enemy.hp>0))return;
 if(run.phase==='wave'){
  if(run.waveIndex+1<(config.waves?.length||1)){
   enemies=spawnChallengeWave(config,++run.waveIndex);
   projectiles=[];rapidBurst=null;finishRapidCast();
   fx.push({x:W/2,y:170,t:1.25,max:1.25,map:true,name:'第二波｜霜印援軍'});
   return;
  }
  run.phase='boss';
  enemies=[makeHuntingEnemy(config.boss,875,370,config.minLevel+2)];
  projectiles=[];rapidBurst=null;finishRapidCast();
  fx.push({x:W/2,y:170,t:1.25,max:1.25,map:true,name:'首領進場｜留意蓄力與援兵'});
  return;
 }
 run.phase='result';
 run.reward=challengePrize(config,playerJob);
 run.trainingLoot=realmTrainingLoot(config);
 projectiles=[];rapidBurst=null;finishRapidCast();resetJoy();
}
function leaveFieldChallenge(notice=''){
 cancelPlayerAttack();
 const field=challengeRun?.field;
 if(!field)return;
 ({enemies,groundDrops,loot,bossSpawned,bossDefeated}=field);
 p.x=field.x;p.y=field.y;p.attT=p.dodgeT=0;
 projectiles=[];rapidBurst=null;classDodgeMove=null;wolfDash=null;fx=[];
 finishRapidCast();
 challengeRun=null;challengePanel=false;challengeNotice=notice;
 resetJoy();
}
function claimFieldChallenge(){
 const run=challengeRun;
 if(run?.phase!=='result')return false;
 const {config,reward,trainingLoot}=run;
 const previousId=nextItemId;
 const item=reward?createItem(reward,undefined,config.source):null;
 if(reward&&!item){challengeNotice='背包已滿，請先清出空間';return false;}
 const before={exp,level,statPoints,martialPoints,silver,forgeOre,realmTraining,hp:p.hp,max:p.max,shake,length:fx.length};
 gainExp(config.exp);addSilver(config.silver);
 forgeOre=Math.min(999,forgeOre+config.ore);
 if(trainingLoot)realmTraining={...realmTraining,
  jade:Math.min(99,realmTraining.jade+trainingLoot.jade),scroll:realmTraining.scroll||trainingLoot.scroll};

 if(!persistCurrentCharacter()){
  ({exp,level,statPoints,martialPoints,silver,forgeOre,realmTraining,shake}=before);
  p.hp=before.hp;p.max=before.max;fx.length=before.length;
  if(item)undoRewardItem(item,previousId);
  challengeNotice='存檔失敗，請再次領取';
  return false;
 }
 leaveFieldChallenge(config.title+' 已結算'+(reward?'｜'+reward:'')+(trainingLoot?.scroll?'｜'+realmManuals[playerJob].name:''));
 return true;
}
function challengeTouch(point){
 if(challengeRun?.phase==='result'){
  if(bagOpen){
   if(point.y>=28&&point.y<=82&&point.x>=1085&&point.x<=1147){bagOpen=false;return true;}
   return point.y<185||point.x<425||point.x>1250;
  }
  if(point.y>=414&&point.y<=475){
   if(point.x>=540&&point.x<=830)claimFieldChallenge();
   else if(point.x>=844&&point.x<=968)leaveFieldChallenge('已放棄本次獎勵');
   else if(point.x>=350&&point.x<=535){bagOpen=true;combatMenuExpanded=true;bagTab='gear';pendingDiscard=null;return true;}
  }
  return true;
 }
 if(challengePanel){
  if(isRealmMap()&&point.y>=339&&point.y<=391&&point.x>=400&&point.x<=885){
   realmDifficulty=point.x<645?0:1;
   challengeNotice='';
   return true;
  }
  if(point.y>=400&&point.y<=468){
   if(point.x>=350&&point.x<=590)challengePanel=false;
   if(point.x>=610&&point.x<=925)startFieldChallenge();
  }
  return true;
 }
 if(!selectedChallenge()||huntModalOpen()||huntPanel||!challengeButtonHit(point))return false;
 if(challengeRun){leaveFieldChallenge('已離開挑戰');return true;}
 challengeNotice='';challengePanel=true;resetJoy();
 return true;
}
function drawFieldChallenge(){
 const config=challengeRun?.config||selectedChallenge();
 if(!config||huntModalOpen()||huntPanel||huntSession)return;
 ctx.save();
 ctx.textAlign='center';ctx.font='bold 18px sans-serif';
 hudPanel(1010,168,145,46,Boolean(challengeRun));
 ctx.fillStyle='#fff1d6';ctx.fillText(challengeRun?'離開挑戰':config.seals?'江湖秘境':'進階挑戰',1082,197,130);
 if(challengeRun&&challengeRun.phase!=='result'){
  ctx.fillText(config.title+'｜'+(challengeRun.phase==='wave'?(config.seals?'第'+(challengeRun.waveIndex+1)+'波':'前哨戰'):challengeRun.shield?'擊破霜印護衛':'首領戰'),1035,247,310);
 }
 if(challengePanel||challengeRun?.phase==='result'){
  const result=challengeRun?.phase==='result';
  ctx.fillStyle='#000b';ctx.fillRect(0,0,W,H);
  hudPanel(310,140,670,375,true);
  ctx.fillStyle='#fff1d6';ctx.font='bold 28px sans-serif';
  ctx.fillText(config.title+(result?'｜挑戰完成':'｜手動挑戰'),645,193,620);
  ctx.font='bold 20px sans-serif';
  ctx.fillText(result?'EXP '+config.exp+'｜銀兩 '+config.silver+'｜強化石 '+config.ore:'建議 Lv.'+config.minLevel+(config.seals?'｜兩波伏兵、霜印護衛與範圍攻擊':'｜前哨精英、首領與第二階段援兵'),645,256,620);
  ctx.fillText(result?(challengeRun.reward?'稀有戰利品：'+challengeRun.reward:'本次一般結算'):'稀有裝備機率 '+Math.round(config.chance*100)+'%｜可使用自己的裝備及補給',645,309,620);
  if(result&&challengeRun.trainingLoot){
   const {jade,scroll}=challengeRun.trainingLoot;
   ctx.fillText('霜印玉 '+jade+(scroll?'｜'+realmManuals[playerJob].name:''),645,365,620);
  }
  if(!result&&config.seals){
   for(const [index,label] of ['尋幽','險境'].entries()){
    const x=400+index*245;
    hudPanel(x,340,240,48,index===realmDifficulty);
    ctx.fillStyle='#fff1d6';ctx.fillText(label,x+120,370);
   }
  }
  const controls=result?[[350,175,'整理背包'],[540,290,'領取獎勵'],[844,124,'放棄']]:
   [[350,240,'返回'],[610,315,'開始挑戰']];
  for(const [x,width,label] of controls){
   hudPanel(x,414,width,56,false);ctx.fillStyle='#fff1d6';ctx.fillText(label,x+width/2,450,width-16);
  }
  ctx.fillText(challengeNotice,645,497,620);
 }else if(challengeNotice&&!challengeRun){
  ctx.fillText(challengeNotice,1035,247,310);
 }
 ctx.restore();
}
