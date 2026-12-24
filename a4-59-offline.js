// Local departures account for elapsed time without running the background combat loop.
const offlineTimeLimit=2*60*60*1000;
const offlineSkillKeys=['yude','peidao','rapid','sweep'];
let offlineRecord=null;
let offlineNotice='';
let offlineConfirm=false;

function restoreOfflineRecord(raw,area){
 if(!raw||raw.map!==area||!Object.hasOwn(areaSpawns,area)||!Number.isSafeInteger(raw.started)||raw.started<=0||
  !Number.isInteger(raw.seconds)||raw.seconds<120||raw.seconds>360||
  (raw.skill!==null&&!offlineSkillKeys.includes(raw.skill)))return null;
 return {map:raw.map,started:raw.started,seconds:raw.seconds,skill:raw.skill};
}
function offlinePracticeSkill(){
 if(playerJob==='劍俠')return equippedSword==='peidao'&&isLearnedMartial('peidao')?'peidao':'yude';
 if(playerJob==='遊俠'&&equippedBow==='rapid'&&isLearnedMartial('rapid'))return 'rapid';
 if(playerJob==='武者'&&equippedSpear==='sweep'&&isLearnedMartial('sweep'))return 'sweep';
 return null;
}
function startOfflineHunt(now=Date.now()){
 if(offlineRecord||huntSession||challengeRun||challengePanel||huntModalOpen()||!Object.hasOwn(areaSpawns,mapId)||
  p.hp<=0||document.hidden||!Number.isSafeInteger(now)||now<=0)return false;
 if(inventory.length>=BAG_CAPACITY||!Object.values(potions).some(count=>count>0)){
  huntNotice='請先補藥並清出背包空間';
  return false;
 }
 const areaLevel=areaSpawns[mapId][0][3];
 const ability=level*2+clamp(atkBonus()+levelAtk(),0,60)*2;
 offlineRecord={map:mapId,started:now,seconds:clamp(Math.ceil(240+areaLevel*4-ability),120,360),skill:offlinePracticeSkill()};
 if(!persistCurrentCharacter()){
  offlineRecord=null;
  huntNotice='存檔失敗，未開始離線狩獵';
  return false;
 }
 clearHuntAttacks();
 huntPanel=false;
 offlineConfirm=false;
 offlineNotice='';
 return true;
}
function planOfflineHunt(record,now,space,medicine,starter){
 if(!record||!Number.isSafeInteger(now)||now<record.started)return null;
 const elapsed=Math.min(offlineTimeLimit,now-record.started);
 const available=Math.min(Math.floor(elapsed/(record.seconds*1000)),Object.values(medicine).reduce((a,b)=>a+b,0));
 const profiles=areaSpawns[record.map].filter(([monsterId])=>ordinaryHuntTarget({monsterId})).map(([id])=>monsterCatalog[id]);
 const rewards={elapsed,kills:0,exp:0,silver:0,ore:0,items:[]};
 if(!profiles.length)return rewards;
 for(let i=0;i<available;i++){
  if(rewards.items.length>=space)break;
  const profile=profiles[i%profiles.length];
  if((i+1)%5===0){
   const tier=Math.floor((i+1)/5)% (automaticLootTier+1);
   const item=namedDrop(starter,tier);
   if(!automaticGearAllowed(item,{tier}))break;
   rewards.items.push(item);
   rewards.ore++;
  }
  rewards.kills++;
  rewards.exp+=profile.exp;
  rewards.silver+=Math.max(1,Math.floor(profile.exp/2));
 }
 return rewards;
}
function currentOfflineRewards(now=Date.now()){
 return planOfflineHunt(offlineRecord,now,BAG_CAPACITY-inventory.length,potions,jobProfile().starter);
}
function settleOfflineHunt(now=Date.now()){
 if(!offlineRecord||huntSession||challengeRun)return false;
 const reward=currentOfflineRewards(now);
 if(!reward){offlineNotice='系統時間早於出發時間';return false;}
 if(!reward.kills){offlineNotice='尚未完成一趟，或已無補給／背包空間';return false;}
 const before={offlineRecord,potions:{...potions},silver,forgeOre,exp,level,statPoints,martialPoints,hp:p.hp,max:p.max,
  shake,fxLength:fx.length,nextItemId,skill:offlineRecord.skill};
 const growth=before.skill?{...martialGrowth[before.skill]}:null;
 const priorYude=swordPath.yude;
 const items=[];
 for(const name of reward.items)items.push(createItem(name,{tier:itemData[name].tier,atk:0,def:0,special:null},'offline'));
 const first=Math.min(reward.kills,potions['金創藥']);
 potions['金創藥']-=first;
 potions['回春丹']-=reward.kills-first;
 addSilver(reward.silver);gainExp(reward.exp);
 forgeOre=Math.min(999,forgeOre+reward.ore);
 if(before.skill&&isLearnedMartial(before.skill))addProficiency(before.skill,reward.kills);
 offlineRecord=null;
 if(!persistCurrentCharacter()){
  for(const id of items.reverse())undoRewardItem(id,before.nextItemId);
  ({offlineRecord,potions,silver,forgeOre,exp,level,statPoints,martialPoints,shake,nextItemId}=before);
  p.hp=before.hp;p.max=before.max;fx.length=before.fxLength;swordPath.yude=priorYude;
  if(growth)Object.assign(martialGrowth[before.skill],growth);
  offlineNotice='存檔失敗，結算已撤回';
  return false;
 }
 huntNotice='離線結算：'+reward.kills+' 趟';
 offlineNotice='';offlineConfirm=false;
 return true;
}
function cancelOfflineHunt(){
 if(!offlineConfirm){offlineConfirm=true;offlineNotice='再次點放棄，結束本次離線狩獵';return;}
 const previous=offlineRecord;
 offlineRecord=null;
 if(!persistCurrentCharacter()){
  offlineRecord=previous;offlineNotice='存檔失敗，離線記錄已保留';return;
 }
 offlineConfirm=false;offlineNotice='';huntNotice='已放棄本次離線狩獵';
}
function offlineTouch(point){
 if(!offlineRecord)return false;
 if(point.y>=416&&point.y<=478){
  if(point.x>=350&&point.x<=530)cancelOfflineHunt();
  else if(point.x>=545&&point.x<=740)settleOfflineHunt();
  else if(point.x>=755&&point.x<=930)window.gameHome?.requestReturnToSelection();
 }
 return true;
}
function drawOfflineHunt(){
 if(!offlineRecord)return;
 const reward=currentOfflineRewards();
 ctx.save();
 ctx.fillStyle='#000b';ctx.fillRect(0,0,W,H);
 hudPanel(320,142,640,405,true);
 ctx.textAlign='center';ctx.fillStyle='#fff1d6';ctx.font='bold 28px sans-serif';
 ctx.fillText('離線狩獵｜'+worldMaps[offlineRecord.map].name,640,195,595);
 ctx.font='18px sans-serif';
 ctx.fillText('上限 2 小時｜每 '+offlineRecord.seconds+' 秒消耗 1 份回血藥｜一般裝備',640,247,595);
 ctx.fillText(reward?'完成 '+reward.kills+' 趟｜EXP '+reward.exp+'｜銀兩 '+reward.silver+'｜裝備 '+reward.items.length:'系統時間早於出發時間',640,309,595);
 if(reward){
  const remaining=offlineTimeLimit-reward.elapsed;
  const next=offlineRecord.seconds-Math.floor(reward.elapsed/1000)%offlineRecord.seconds;
  const medicine=potions['金創藥']+potions['回春丹'];
  const limit=remaining===0?'已達時間上限':reward.kills>=medicine?'本次補給可結算趟數已滿':
   reward.items.length>=BAG_CAPACITY-inventory.length?'背包容量已滿':'距下一趟 '+next+' 秒';
  ctx.fillText('強化石 '+reward.ore+'｜預扣藥 '+reward.kills+'／'+medicine+'｜'+limit,640,370,595);
 }
 for(const [x,label] of [[350,'放棄'],[545,'結算並返回'],[755,'返回選角']]){
  hudPanel(x,416,175,62,false);ctx.fillStyle='#fff1d6';ctx.fillText(label,x+87,454,165);
 }
 ctx.fillText(offlineNotice,640,521,595);
 ctx.restore();
}
