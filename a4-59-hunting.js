// Field hunting uses the normal combat loop. Session state intentionally stays out of saves.
const automaticLootTier = 2;
const huntRadii = [280, 460, 700];
const huntHealthThresholds = [35, 50, 65];
const huntPickupModes = ['全部一般裝備', '只撿良品與精品', '不拾取', '只撿精品'];
const huntStatKeys=['seconds','kills','exp','silver','ore','items','potions'];
let lastHunt=null;
const huntBounds = {left:175,right:1105,top:185,bottom:555};
let huntSettings = {radius:460,health:50,pickup:0};
let huntSession = null;
let huntPanel = false;
let huntNotice = '';

function restoreHuntReport(raw){
 if(!raw||!isHuntingMap(raw.map)||typeof raw.reason!=='string'||
  huntStatKeys.some(key=>!Number.isSafeInteger(raw[key])||raw[key]<0))return null;
 return {map:raw.map,reason:raw.reason.slice(0,48),...Object.fromEntries(huntStatKeys.map(key=>[key,raw[key]]))};
}
function recordHuntKill(exp,silver,ore){
 if(!huntSession)return;
 const stats=huntSession.stats;
 stats.kills++;stats.exp+=exp;stats.silver+=silver;stats.ore+=ore;
}
function huntSummary(stats){
 return '擊殺 '+stats.kills+'｜EXP '+stats.exp+'｜銀兩 '+stats.silver+
  '｜裝備 '+stats.items+'｜藥 '+stats.potions;
}
function restoreHuntSettings(raw){
 return {
  radius:huntRadii.includes(raw?.radius)?raw.radius:460,
  health:huntHealthThresholds.includes(raw?.health)?raw.health:50,
  pickup:Number.isInteger(raw?.pickup)&&huntPickupModes[raw.pickup]?raw.pickup:0
 };
}
function ordinaryHuntTarget(enemy){
 const rank=monsterCatalog[enemy.monsterId]?.rank;
 return (rank==='普通'||rank==='精英')&&rareBase(enemy.monsterId)===enemy.monsterId;
}
function automaticGearAllowed(name,quality){
 const item=itemData[name];
 return Boolean(item&&item.tier<=automaticLootTier&&quality?.tier===item.tier&&
  equipmentFamilies.some(family=>family[item.tier]===name));
}
function autoHuntContains(point){
 return point.x>=huntBounds.left&&point.x<=huntBounds.right&&point.y>=huntBounds.top&&
  point.y<=huntBounds.bottom&&dist(point,huntSession.anchor)<=huntSession.radius+.01;
}
function canDamageHuntTarget(enemy){
 return !huntSession||(ordinaryHuntTarget(enemy)&&autoHuntContains(enemy));
}
function autoHuntPickup(drop){
 return automaticGearAllowed(drop.name,drop.quality)&&huntSettings.pickup!==2&&
  drop.quality.tier>=Math.min(automaticLootTier,huntSettings.pickup)&&autoHuntContains(drop);
}
function huntModalOpen(){
 return win||gameOver||bagOpen||statsOpen||martialOpen||worldMapOpen||npcDialogue||shopOpen||questOpen||sectOpen;
}
function clearHuntAttacks(){
 rapidBurst=null;
 finishRapidCast();
 projectiles=projectiles.filter(projectile=>projectile.enemy);
 resetJoy();
}
function stopAutoHunt(reason){
 if(!huntSession)return;
 lastHunt={...huntSession.stats,seconds:Math.floor(huntSession.elapsed),map:huntSession.map,reason};
 huntSession=null;
 clearHuntAttacks();
 huntNotice=reason;
}
function startAutoHunt(){
 if(!isHuntingMap(mapId)||offlineRecord||challengeRun||challengePanel||huntModalOpen()||p.hp<=0||document.hidden)return false;
 if(!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<huntBounds.left||p.x>huntBounds.right){
  huntNotice='請離開傳送口，再開始狩獵';
  return false;
 }
 if(!Object.values(potions).some(count=>count>0)||inventory.length>=BAG_CAPACITY){
  huntNotice='請先補藥並清出背包空間';
  return false;
 }
 clearHuntAttacks();
 huntSession={map:mapId,anchor:{x:p.x,y:p.y},radius:huntSettings.radius,patrol:null,elapsed:0,
  target:null,scanAt:0,progressAt:0,lastDistance:Infinity,lastHp:Infinity,skipped:new WeakMap(),
  stats:{kills:0,exp:0,silver:0,ore:0,items:0,potions:0}
 };
 huntPanel=false;
 huntNotice='';
 return true;
}
function selectHuntTarget(session){
 const now=session.elapsed;
 let target=session.target;
 const eligible=enemy=>enemy&&enemy.hp>0&&!enemy.returning&&canDamageHuntTarget(enemy)&&
  (session.skipped.get(enemy)??0)<=now;
 if(eligible(target)){
  const distance=dist(p,target);
  if(distance<session.lastDistance-12||target.hp<session.lastHp){
   session.lastDistance=distance;session.lastHp=target.hp;session.progressAt=now;
  }
  if(now-session.progressAt<4)return target;
  session.skipped.set(target,now+3);
 }
 session.target=null;
 if(now<session.scanAt)return null;
 session.scanAt=now+.2;
 let distance=Infinity;
 for(const candidate of enemies){
  if(!eligible(candidate))continue;
  const candidateDistance=dist(p,candidate);
  if(candidateDistance<distance){target=candidate;distance=candidateDistance;}
 }
 if(distance===Infinity)return null;
 session.target=target;session.lastDistance=distance;session.lastHp=target.hp;session.progressAt=now;
 return target;
}
function nearbyHuntDrop(){
 let nearest=null,distance=155;
 for(const drop of groundDrops){
  if(!drop.picked&&autoHuntPickup(drop)){
   const candidate=dist(p,drop);
   if(candidate>48&&candidate<distance){nearest=drop;distance=candidate;}
  }
 }
 return nearest;
}
function huntStep(dt){
 huntSession.elapsed+=dt;
 if(huntSession.map!==mapId||document.hidden||huntPositionInvalid()){
  stopAutoHunt('狩獵已停止：離開狩獵範圍');
  return;
 }
 if(p.hp<=0||huntModalOpen()){
  stopAutoHunt(p.hp<=0?'角色倒下，狩獵停止':'已開啟其他操作，狩獵停止');
  return;
 }
 if(inventory.length>=BAG_CAPACITY||!Object.values(potions).some(count=>count>0)){
  stopAutoHunt(inventory.length>=BAG_CAPACITY?'背包已滿，狩獵停止':'補給耗盡，狩獵停止');
  return;
 }
 if(p.hp*100<=p.max*huntSettings.health&&potionCD===0){
  const available=Object.keys(potionCatalog).filter(name=>potions[name]>0);
  const missing=p.max-p.hp;
  const medicine=available.find(name=>potionCatalog[name].heal>=missing)||available.at(-1);
  if(usePotion(medicine))huntSession.stats.potions++;
 }
 const target=selectHuntTarget(huntSession);
 if(target){
  huntSession.patrol=null;
  const dx=target.x-p.x,dy=target.y-p.y,distance=Math.hypot(dx,dy);
  const tab=jobProfile().tab;
  if(p.attT>0||p.dodgeT>0)return;
  if(Math.abs(dx)>6)p.face=dx<0?-1:1;
  const skillReady=tab==='sword'?skillCD<=0&&distance<185:
   tab==='bow'?bowPath.rapid&&equippedBow==='rapid'&&skillCD<=0&&distance<310&&Math.abs(dy)<53:
   spearPath.sweep&&equippedSpear==='sweep'&&sweepCD<=0&&distance<175;
  if(skillReady){skill();return;}
  const secondaryInRange=tab==='sword'?distance<300:
   tab==='bow'?distance<420&&Math.abs(dy)<42:distance<260&&Math.abs(dy)<48;
  if(secondaryInRange&&castSecondary())return;
  const inRange=tab==='bow'?distance<315:Math.abs(dx)<(tab==='spear'?165:88)&&Math.abs(dy)<65;
  if(inRange){attack();return;}
  return target;
 }
 // Move away from a corpse so the field's normal respawn clearance can be met.
 const drop=nearbyHuntDrop();
 if(drop)return drop;
 const patrol=huntSession.patrol;
 if(patrol&&dist(p,patrol)>14)return patrol;
 const {anchor,radius}=huntSession;
 const corners=[{x:anchor.x-radius*.85,y:anchor.y},{x:anchor.x+radius*.85,y:anchor.y},
  {x:anchor.x,y:anchor.y-140},{x:anchor.x,y:anchor.y+140}]
  .map(point=>({x:clamp(point.x,huntBounds.left,huntBounds.right),y:clamp(point.y,huntBounds.top,huntBounds.bottom)}));
 huntSession.patrol=corners.reduce((far,point)=>dist(p,point)>dist(p,far)?point:far);
 return huntSession.patrol;
}
function huntPositionInvalid(){
 return !Number.isFinite(p.x)||!Number.isFinite(p.y)||!autoHuntContains(p);
}
function autoHuntDirection(dt){
 const destination=huntStep(dt);
 if(!destination)return [0,0];
 const dx=destination.x-p.x,dy=(destination.y-p.y)/.72;
 const length=Math.max(1,Math.hypot(dx,dy));
 return [dx/length,dy/length];
}
function keepAutoHuntInBounds(){
 if(!huntSession)return;
 p.x=clamp(p.x,huntBounds.left,huntBounds.right);
 p.y=clamp(p.y,huntBounds.top,huntBounds.bottom);
 const distance=dist(p,huntSession.anchor);
 if(distance<=huntSession.radius)return;
 const scale=huntSession.radius/distance;
 p.x=huntSession.anchor.x+(p.x-huntSession.anchor.x)*scale;
 p.y=huntSession.anchor.y+(p.y-huntSession.anchor.y)*scale;
}
function huntButtonHit(point){
 return point.x>=850&&point.x<=1000&&point.y>=168&&point.y<=214;
}
function huntTouch(point){
 if(challengeRun||challengePanel)return false;
 if(huntSession){
  stopAutoHunt('已切回手動');
  return huntButtonHit(point);
 }
 if(huntPanel){
  if(point.y>=200&&point.y<=253&&point.x>=350&&point.x<=925)
   huntSettings.radius=huntRadii[(huntRadii.indexOf(huntSettings.radius)+1)%huntRadii.length];
  if(point.y>=268&&point.y<=321&&point.x>=350&&point.x<=925)
   huntSettings.health=huntHealthThresholds[(huntHealthThresholds.indexOf(huntSettings.health)+1)%huntHealthThresholds.length];
  if(point.y>=336&&point.y<=389&&point.x>=350&&point.x<=925)
   huntSettings.pickup=(huntSettings.pickup+1)%huntPickupModes.length;
  if(point.y>=418&&point.y<=485){
   if(point.x>=350&&point.x<=590){huntPanel=false;resetJoy();}
   if(point.x>=610&&point.x<790)startAutoHunt();
   if(point.x>=790&&point.x<=925)startOfflineHunt();
  }
  return true;
 }
 if(!isHuntingMap(mapId)||huntModalOpen()||!huntButtonHit(point))return false;
 huntNotice='';
 huntPanel=true;
 resetJoy();
 return true;
}
function drawHuntPanel(){
 if(!isHuntingMap(mapId)||challengeRun||challengePanel||huntModalOpen())return;
 ctx.save();
 ctx.textAlign='center';
 ctx.fillStyle='#fff1d6';
 ctx.font='bold 18px sans-serif';
 hudPanel(850,168,150,46,Boolean(huntSession));
 ctx.fillStyle='#fff1d6';
 ctx.fillText(huntSession?'停止狩獵':'在線狩獵',925,197,144);
 if(!huntPanel&&(huntNotice||huntSession)){
  const message=huntSession?huntSummary(huntSession.stats):huntNotice;
  ctx.fillText(message,1010,247,350);
 }
 if(huntPanel){
  ctx.fillStyle='#000b';ctx.fillRect(0,0,W,H);
  hudPanel(320,126,640,438,true);
  ctx.fillStyle='#fff1d6';ctx.fillText('在線狩獵｜普通與一般精英',640,169);
  for(const [y,label] of [[200,'狩獵半徑　'+huntSettings.radius],[268,'回血門檻　'+huntSettings.health+'%'],
   [336,'拾取　'+huntPickupModes[huntSettings.pickup]]]){
   hudPanel(350,y,575,53,false);
   ctx.fillStyle='#fff1d6';ctx.fillText(label,638,y+34,540);
  }
  for(const [x,width,label] of [[350,240,'關閉'],[610,170,'在線狩獵'],[790,135,'離線狩獵']]){
   hudPanel(x,418,width,53,false);ctx.fillStyle='#fff1d6';ctx.fillText(label,x+width/2,451,width-16);
  }
  ctx.fillStyle='#f4ddb0';
  ctx.fillText(lastHunt?'上次 '+lastHunt.seconds+' 秒｜'+huntSummary(lastHunt):'只拾取一般裝備，探索與頭目保留手動',640,513,570);
  if(huntNotice||lastHunt)ctx.fillText(huntNotice||lastHunt.reason,640,541,570);
 }
 ctx.restore();
}
