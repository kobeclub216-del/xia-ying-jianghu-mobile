
/* A4-59-G1: avoid requesting gameplay art before the user enters the game. */
const a459DeferredImages=[];
let a459GameAssetsStarted=false;
function deferA459GameImage(image,url){
 if(a459GameAssetsStarted){image.src=url;return}
 a459DeferredImages.push([image,url]);
}
function startA459GameAssets(){
 if(a459GameAssetsStarted)return;
 a459GameAssetsStarted=true;
 for(const [image,url] of a459DeferredImages)image.src=url;
 a459DeferredImages.length=0;
}
const c=document.getElementById('game'),ctx=c.getContext('2d'),W=1280,H=720;
const wrap=document.getElementById('wrap');
let spriteAspect=1;
const spriteZoom=1.18;
function fit(){
  const viewport=window.visualViewport;
  const availableWidth=Math.min(wrap.clientWidth,viewport?.width??innerWidth);
  const availableHeight=Math.min(wrap.clientHeight,viewport?.height??innerHeight);
  if(availableWidth<=0||availableHeight<=0)return;
  const height=Math.min(availableHeight,availableWidth*H/W);
  const width=Math.min(availableWidth,height*2.35);
  const ratio=Math.min(window.devicePixelRatio||1,2.5);
  c.style.width=width+'px';c.style.height=height+'px';
  const pixelsWide=Math.max(1,Math.round(width*ratio));
  const pixelsHigh=Math.max(1,Math.round(height*ratio));
  if(c.width!==pixelsWide)c.width=pixelsWide;
  if(c.height!==pixelsHigh)c.height=pixelsHigh;
  spriteAspect=(height/H)/(width/W);
  ctx.setTransform(c.width/W,0,0,c.height/H,0,0);
}
addEventListener('resize',fit);
window.visualViewport?.addEventListener('resize',fit);
fit();
let playerName='無名俠客',playerJob='劍俠';document.querySelectorAll('.classBtn').forEach(b=>b.onclick=()=>{playerJob=b.dataset.job;document.querySelectorAll('.classBtn').forEach(x=>x.classList.toggle('sel',x===b))});document.getElementById('startBtn').onclick=()=>{let n=document.getElementById('nameInput').value.trim();playerName=n||'無名俠客';inventory=[];gear={};itemQuality={};itemInstances={};nextItemId=1;pendingDiscard=null;equipped=createItem(jobProfile().starter);bagPage=0;martialTab=jobProfile().tab;bagNotice='';gameHome.startNew()};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);let score=0,win=false,gameOver=false,loot=null,skillCD=0,invuln=0,combo=0,comboT=0,shake=0,flash=0,bossSpawned=false,bossDefeated=false,comboPop=0,stage=1,mapId=1;let fx=[],projectiles=[];let bagOpen=false,statsOpen=false,martialOpen=false,inventory=[],equipped=null;let level=1,exp=0;let stats={strength:10,vitality:10,agility:10,inner:10},statPoints=0,martialPoints=0;let swordPath={yude:1,peidao:0,qidi:0};let martialTab='sword',bowPath={basic:1,rapid:0},equippedBow='basic',rapidBurst=null;let spearPath={sweep:0},equippedSpear=null,sweepCD=0;let lightPath={water:0,wolf:0},equippedLight=null,wolfDash=null;function wolfEquipped(){return lightPath.wolf>0&&equippedLight==='wolf'}function learnWolf(){if(!lightPath.water||lightPath.wolf||martialPoints<=0)return;martialPoints--;lightPath.wolf=1}function toggleWolf(){if(lightPath.wolf){equippedLight=wolfEquipped()?null:'wolf';wolfDash=null}}function waterEquipped(){return lightPath.water>0&&equippedLight==='water'}function learnWater(){if(lightPath.water||martialPoints<=0)return;martialPoints--;lightPath.water=1}function toggleWater(){if(lightPath.water){equippedLight=waterEquipped()?null:'water';wolfDash=null}}let equippedSword='yude',secondarySkill=null,secondaryCD=0;function swordName(){return equippedSword==='peidao'?'培道劍法':'育德劍法'}function equipSword(k){if(jobProfile().tab!=='sword')return;if(k==='yude'||(k==='peidao'&&swordPath.peidao))equippedSword=k}function learnRapid(){if(jobProfile().tab!=='bow')return;if(bowPath.rapid||martialPoints<=0)return;martialPoints--;bowPath.rapid=1;equippedBow='rapid';addItem('獵戶短弓')}function activeSkillLabel(){if(weaponType()==='長槍')return spearPath.sweep&&equippedSpear==='sweep'?'橫掃':'槍道';return weaponType()==='弓'?(bowPath.rapid&&equippedBow==='rapid'?'連射':'弓術'):swordName().slice(0,2)+'\n劍法'}function learnSweep(){if(jobProfile().tab!=='spear')return;if(spearPath.sweep||martialPoints<=0)return;martialPoints--;spearPath.sweep=1;equippedSpear='sweep';addItem('木柄長槍')}function sweep(){if(jobProfile().tab!=='spear')return;if(weaponType()!=='長槍'||sweepCD>0||p.attT>0||p.dodgeT>0||win||gameOver||bagOpen||statsOpen||martialOpen)return;if(!spearPath.sweep||equippedSpear!=='sweep'){fx.push({x:p.x,y:p.y-80,t:.8,max:.8,message:'請先學習並裝備橫掃'});return}const face=p.face;sweepCD=3.8;p.attT=.58;spearmanSweep=true;spearmanAttackFace=face;combo=0;comboT=0;shake=Math.max(shake,10);fx.push({x:p.x,y:p.y,t:.55,max:.55,sweep:true,face});const dmg=sectSkillDamage('sweep',32+atkBonus()+levelAtk()+spearStatAtk());let hits=0;enemies.forEach(e=>{let dx=(e.x-p.x)*face,dy=e.y-p.y;if(e.hp>0&&canDamageHuntTarget(e)&&Math.hypot(dx,dy)<=260&&Math.abs(Math.atan2(dy,dx))<=1.3){damageEnemy(e,dmg,face*110,.65);hits++}});gainProficiency('sweep',hits)}function fireRapidArrow(b){projectiles.push({x:p.x+b.face*32,y:p.y-8,dx:b.face,dy:0,speed:720,life:1.05,dmg:sectSkillDamage('rapid',b.dmg),rapidHits:rapidCastHits});fx.push({x:p.x+35*b.face,y:p.y-8,t:.18,max:.18,bow:true})}function rapidShot(){if(jobProfile().tab!=='bow'||weaponType()!=='弓')return;if(!bowPath.rapid||equippedBow!=='rapid'){fx.push({x:p.x,y:p.y-80,t:.8,max:.8,message:'請先學習並裝備連射'});return}if(p.attT>0)return;skillCD=4;p.attT=.56;rangerRapid=true;rangerShotFace=p.face;combo=0;comboT=0;rapidCastHits=new Set();rapidBurst={face:p.face,dmg:9+atkBonus()+levelAtk()+agiAtk(),left:2,t:.14};fireRapidArrow(rapidBurst)}function expNeed(atLevel=level){const table=[0,100,130,160,200,240,290,350,420,500];return table[atLevel]||Math.round(500+(atLevel-9)*90)}
function experienceToLevel(targetLevel){
 if(targetLevel<=level)return 0;
 let needed=-exp;
 for(let atLevel=level;atLevel<targetLevel;atLevel++)needed+=expNeed(atLevel);
 return Math.max(0,needed);
}const itemData={'粗製鐵劍':{type:'劍',atk:3,color:'#ffd95a'},'青鋼長劍':{type:'劍',atk:8,color:'#6de0ff'},'獵戶短弓':{type:'弓',atk:2,color:'#9ee58f'},'木柄長槍':{type:'長槍',atk:4,color:'#e4c18a'},'青木長弓':{type:'弓',atk:7,color:'#6de0ff'},'精鐵長槍':{type:'長槍',atk:9,color:'#6de0ff'},'布帽':{slot:'頭部',def:1,color:'#ddd'},'粗布衣':{slot:'身體',def:2,color:'#ddd'},'皮護腕':{slot:'手部',def:1,color:'#ddd'},'布鞋':{slot:'腳部',def:1,color:'#ddd'},'麻布腰帶':{slot:'腰部',def:1,color:'#ddd'},'木珠項鍊':{slot:'頸部',atk:1,color:'#ddd'},'銅戒':{slot:'戒指',atk:1,color:'#ddd'}};function atkBonus(){return itemStat(equipped,'atk')+gearBonus('atk')}function levelAtk(){return (level-1)*2}function strAtk(){return Math.floor((stats.strength-10)*.6)}function agiAtk(){return Math.floor((stats.agility-10)*.6)}function spearStatAtk(){return Math.floor((stats.strength-10)*.35+(stats.agility-10)*.25)}function innerAtk(){return Math.floor((stats.inner-10)*.7)}const jobProfiles={
  '劍俠':{type:'劍',starter:'粗製鐵劍',tab:'sword',label:'劍道'},
  '遊俠':{type:'弓',starter:'獵戶短弓',tab:'bow',label:'弓術'},
  '武者':{type:'長槍',starter:'木柄長槍',tab:'spear',label:'槍道'}
};
let bagNotice='', gear={}, bagPage=0, itemQuality={};
const qualityTiers=[{label:'凡品',color:'#ddd',bonus:0},{label:'良品',color:'#79d58a',bonus:1},{label:'精品',color:'#72b8ff',bonus:2},{label:'珍品',color:'#c395ff',bonus:3},{label:'極品',color:'#ffc35c',bonus:4},{label:'神品',color:'#ff7777',bonus:5}];
const equipmentFamilies=[["粗製鐵劍","青鋼長劍","流雲劍","紫霄劍","玄天劍","太虛斬天劍"],["獵戶短弓","青木長弓","追風弓","落月弓","逐日弓","九霄射日弓"],["木柄長槍","精鐵長槍","破陣槍","龍牙槍","霸王槍","蒼龍破天槍"],["布帽","青玉冠","玄鐵冠","紫金冠","九龍冠","九霄神冠"],["粗布衣","青紋衣","流雲袍","紫霞戰衣","天蠶寶衣","太虛玄龍袍"],["皮護腕","青皮護腕","玄鐵護腕","紫金護腕","龍鱗護腕","天罡神腕"],["布鞋","青紋靴","踏風靴","紫雲靴","追星靴","凌霄神靴"],["麻布腰帶","青玉腰帶","玄鐵腰帶","紫金腰帶","盤龍腰帶","乾坤神帶"],["木珠項鍊","青玉墜","凝心墜","紫晶墜","龍魂墜","無極神墜"],["銅戒","白玉戒","聚靈戒","紫晶戒","乾坤戒","無極天戒"]];
for(const [i,family] of equipmentFamilies.entries()){const base=itemData[family[0]];family.forEach((name,tier)=>{itemData[name]={...base,...itemData[name],tier,id:'gear-'+i+'-'+tier};if(base.type&&tier>=2)itemData[name].atk=itemData[family[1]].atk+(tier-1)*2})}
const blackWindWeapons={'劍俠':'黑風斷岳劍','遊俠':'黑風追魂弓','武者':'黑風裂山槍'};
const blackWindArmor=['黑風戰冠','黑風戰衣','黑風戰靴'];
for(const [job,name] of Object.entries(blackWindWeapons))itemData[name]={type:jobProfiles[job].type,atk:itemData[namedDrop(jobProfiles[job].starter,4)].atk+1,tier:4,color:'#ffc35c',set:'blackWind',id:'blackwind-'+job};
for(const [i,name] of blackWindArmor.entries())itemData[name]={slot:['頭部','身體','腳部'][i],def:[3,5,3][i],tier:3,color:'#c395ff',set:'blackWind',id:'blackwind-armor-'+i};
const cliffWeapons={'劍俠':'斷崖破雲劍','遊俠':'斷崖穿雲弓','武者':'斷崖裂雲槍'};
for(const [job,name] of Object.entries(cliffWeapons))itemData[name]={type:jobProfiles[job].type,atk:itemData[namedDrop(jobProfiles[job].starter,4)].atk+3,tier:4,color:'#ffc35c'};
const frostWeapons={'劍俠':'寒霧凝霜劍','遊俠':'寒霧追雪弓','武者':'寒霧破冰槍'};
const moonWeapons={'劍俠':'玄月斬星劍','遊俠':'玄月落星弓','武者':'玄月貫星槍'};
for(const [pool,tier,bonus] of [[frostWeapons,4,4],[moonWeapons,5,6]])for(const [job,name] of Object.entries(pool))itemData[name]={type:jobProfiles[job].type,atk:itemData[namedDrop(jobProfiles[job].starter,tier)].atk+bonus,tier,color:tier===5?'#ff7777':'#ffc35c'};
itemData['赤松護腕']={slot:'手部',def:5,tier:3,color:'#c395ff'};
itemData['斷崖戰衣']={slot:'身體',def:8,tier:4,color:'#ffc35c'};
const regionalSets={pine:{name:'赤松',pieces:['赤松護腕','赤松戰衣','赤松戰靴'],effects:'2件暴擊+5% / 3件吸血+3%'},cliff:{name:'斷崖',pieces:['斷崖戰衣','斷崖戰冠','斷崖戰靴'],effects:'2件減傷+5% / 4件攻擊+8'},frost:{name:'寒霧',pieces:['寒霧護腕','寒霧戰衣','寒霧戰冠'],effects:'2件減傷+7% / 4件防禦+10'},moon:{name:'玄月',pieces:['玄月戰靴','玄月戰衣','玄月戰冠'],effects:'2件暴擊+8% / 4件暴傷+20%'}};
for(const [name,slot,def,tier,set] of [['赤松戰衣','身體',6,3,'pine'],['赤松戰靴','腳部',4,3,'pine'],['斷崖戰冠','頭部',6,4,'cliff'],['斷崖戰靴','腳部',6,4,'cliff']])itemData[name]={slot,def,tier,set,color:tier===3?'#c395ff':'#ffc35c'};
itemData['赤松護腕'].set='pine';itemData['斷崖戰衣'].set='cliff';for(const name of Object.values(cliffWeapons))itemData[name].set='cliff';
for(const [set,pool] of [['frost',frostWeapons],['moon',moonWeapons]])for(const name of Object.values(pool))itemData[name].set=set;
function regionalCount(set,weapon=equipped,armor=gear){return new Set([weapon,...Object.values(armor)].filter(id=>inventory.includes(id)&&itemDef(id)?.set===set)).size}
function regionalBonus(key,weapon=equipped,armor=gear){const pine=regionalCount('pine',weapon,armor),cliff=regionalCount('cliff',weapon,armor);const frost=regionalCount('frost',weapon,armor),moon=regionalCount('moon',weapon,armor);return (key==='crit'&&pine>=2?5:0)+(key==='leech'&&pine>=3?3:0)+(key==='guard'&&cliff>=2?5:0)+(key==='atk'&&cliff>=4?8:0)+(key==='guard'&&frost>=2?7:0)+(key==='def'&&frost>=4?10:0)+(key==='crit'&&moon>=2?8:0)+(key==='critDamage'&&moon>=4?20:0)}
itemData['渡潮束帶']={slot:'腰部',def:11,tier:3,color:'#c395ff',id:'tidekeeper-belt'};
itemData['落星玄符']={slot:'頸部',def:14,tier:5,color:'#ff7777',id:'star-pass-talisman'};
itemData['銀狼之墜']={slot:'頸部',def:5,tier:3,color:'#c395ff'};
itemData['玄甲之戒']={slot:'戒指',def:7,tier:4,color:'#ffc35c'};
function rareVariant(id,random=Math.random){return id==='pineWolf'&&random()<.05?'rarePine':id==='cliffGuard'&&random()<.05?'rareCliff':id}
function rareBase(id){return id==='rarePine'?'pineWolf':id==='rareCliff'?'cliffGuard':id}
function rareLoot(e){const name=e.monsterId==='rarePine'?'銀狼之墜':'玄甲之戒';return {x:e.x,y:e.y,name,quality:{tier:itemData[name].tier,atk:0,def:1,special:{key:e.monsterId==='rarePine'?'leech':'guard',value:e.monsterId==='rarePine'?4:6}},boss:false,picked:false}}
function regionalDrop(map,random=Math.random){const pool=regionalSets[({6:'pine',7:'cliff',8:'frost',9:'moon'})[map]].pieces;return pool[Math.floor(random()*pool.length)]}
function namedDrop(name,tier){const family=equipmentFamilies.find(f=>f.includes(name));return family?family[tier]:name}
function rollQuality(random=Math.random){const n=random();const tier=n<.80?0:n<.95?1:n<.98?2:n<.995?3:n<.999?4:5;return {tier,atk:tier&&random()<.5?1+Math.floor(random()*tier):0,def:0}}
function rollItemQuality(random=Math.random){const q=rollQuality(random);if(q.tier&&!q.atk)q.def=1+Math.floor(random()*q.tier);return q}
function validQuality(q){return q&&Number.isInteger(q.tier)&&q.tier>=0&&q.tier<qualityTiers.length&&['atk','def'].every(k=>Number.isInteger(q[k])&&q[k]>=0&&q[k]<=q.tier)&&!(q.atk&&q.def)&&validSpecial(q.special,q.tier)}
const specialLabels={crit:'暴擊率',leech:'吸血率',guard:'減傷率'};
function validSpecial(a,tier){return a===undefined||a===null||tier>=2&&Object.hasOwn(specialLabels,a.key)&&Number.isInteger(a.value)&&a.value>=1&&a.value<=tier*2}
function rollSpecial(tier,random=Math.random){if(tier<2||random()>=.45)return null;const keys=Object.keys(specialLabels);return {key:keys[Math.floor(random()*keys.length)],value:1+Math.floor(random()*tier*2)}}
function specialText(id){const a=qualityOf(id).special;return a?specialLabels[a.key]+' +'+a.value+'%':'無特殊詞條'}
function specialTotal(key){const cap={crit:35,leech:12,guard:25}[key]||0;return Math.min(cap,regionalBonus(key)+[...new Set([equipped,...Object.values(gear)])].filter(id=>inventory.includes(id)).reduce((sum,id)=>{const a=qualityOf(id).special;return sum+(a?.key===key?a.value:0)},0))}
function combatCrit(dmg,random=Math.random){return specialTotal('crit')>0&&random()*100<specialTotal('crit')?Math.round(dmg*(1.5+regionalBonus('critDamage')/100)):dmg}
const BAG_CAPACITY=80;
let itemInstances={},nextItemId=1;
function baseName(id){return Object.hasOwn(itemInstances,id)?itemInstances[id]:id}
function itemDef(id){const name=baseName(id);return Object.hasOwn(itemData,name)?itemData[name]:undefined}
function createItem(name,q,source='legacy'){if(source!=='restore'&&(!rewardAllowed(name,'equipment',source)||(['online','offline'].includes(source)&&!automaticGearAllowed(name,q))))return null;if(!Object.hasOwn(itemData,name)||inventory.length>=BAG_CAPACITY)return null;let id;do{id='item-'+nextItemId++}while(Object.hasOwn(itemInstances,id));itemInstances[id]=name;inventory.push(id);if(validQuality(q)&&q.tier===itemData[name].tier)itemQuality[id]={...q,special:q.special===undefined?rollSpecial(q.tier):q.special};else if(q===undefined&&itemData[name].tier>=2)itemQuality[id]={tier:itemData[name].tier,atk:0,def:0,special:rollSpecial(itemData[name].tier)};return id}
function qualityOf(name){return Object.hasOwn(itemQuality,name)&&validQuality(itemQuality[name])&&itemQuality[name].tier===itemDef(name)?.tier?itemQuality[name]:{tier:itemDef(name)?.tier||0,atk:0,def:0}}
let enhancement={},forgeOre=0;
function enhanceLevel(id){return enhancement[id]||0}
function restoreEnhancement(raw){return Object.fromEntries(inventory.filter(id=>Number.isInteger(raw?.[id])&&raw[id]>0&&raw[id]<=10).map(id=>[id,raw[id]]))}
function forgeCost(id){const n=enhanceLevel(id)+1;return {ore:n,silver:30*n}}
function enhanceSafe(id){return itemDef(id)?.type?6:4}
function enhanceChance(id){return (enhanceSafe(id)===6?[100,100,100,100,100,100,60,45,30,15]:[100,100,100,100,60,50,40,30,20,10])[enhanceLevel(id)]||0}
function destroyEnhanced(id){const wasWeapon=equipped===id;if(wasWeapon)equipped=null;for(const slot of Object.keys(gear))if(gear[slot]===id)delete gear[slot];discardItem(id);if(wasWeapon)normalizeEquippedWeapon()}
function enhanceItem(id,random=Math.random){if(!inventory.includes(id)||!itemDef(id))return '裝備不存在';if(enhanceLevel(id)>=10)return '已達強化上限';const cost=forgeCost(id);if(forgeOre<cost.ore)return '強化石不足';if(silver<cost.silver)return '銀兩不足';forgeOre-=cost.ore;silver-=cost.silver;if(enhanceChance(id)<100&&random()*100>=enhanceChance(id)){const name=enhancedName(id);destroyEnhanced(id);return '強化失敗！'+name+' 已永久損毀'}enhancement[id]=enhanceLevel(id)+1;return '強化成功 +'+enhancement[id]}
function awardOre(rank,random=Math.random){if(forgeOre>=999)return false;const n=rank==='Boss'?5:rank==='首領'?2:rank==='精英'?(random()<.5?1:0):(random()<.2?1:0);forgeOre=Math.min(999,forgeOre+n);return n>0}
function itemStat(name,key){const d=itemDef(name);if(!d)return 0;const q=qualityOf(name);return (d[key]||0)+q[key]+(d[key]?qualityTiers[q.tier].bonus+enhanceLevel(name):0)}
function qualityScore(q){return q.tier*10+q.atk+q.def}
function collectQuality(name,q){if(!Object.hasOwn(itemData,name)||!validQuality(q)||q.tier!==itemData[name].tier)return;if(qualityScore(q)>qualityScore(qualityOf(name)))itemQuality[name]={...q}}
function restoreQuality(saved){return Object.fromEntries(Object.entries(saved||{}).filter(([name,q])=>inventory.includes(name)&&Object.hasOwn(itemData,name)&&validQuality(q)&&q.tier===itemData[name].tier))}
function blackWindCount(weapon=equipped,armor=gear){return new Set([weapon,...Object.values(armor)].filter(id=>inventory.includes(id)&&itemDef(id)?.set==='blackWind')).size}
function blackWindBonus(count,key){return key==='def'?(count>=2?3:0):key==='atk'?(count>=4?6:0):0}
function gearBonus(key){return Object.values(gear).reduce((n,name)=>n+itemStat(name,key),0)+blackWindBonus(blackWindCount(),key)+regionalBonus(key)}
function restoreGear(saved){return Object.fromEntries(Object.entries(saved||{}).filter(([slot,name])=>inventory.includes(name)&&itemDef(name)?.slot===slot))}
function equipItem(name){if(!inventory.includes(name))return;const d=itemDef(name);if(!d)return;if(!d.slot){equipWeapon(name);return}if(gear[d.slot]===name)delete gear[d.slot];else gear[d.slot]=name;bagNotice=''}
let pendingDiscard=null;
function isWorn(id){return equipped===id||Object.values(gear).includes(id)}
function sortBag(){inventory.sort((a,b)=>Number(isWorn(b))-Number(isWorn(a))||qualityOf(b).tier-qualityOf(a).tier||baseName(a).localeCompare(baseName(b),'zh-Hant')||itemStat(b,'atk')-itemStat(a,'atk')||itemStat(b,'def')-itemStat(a,'def'));bagPage=0;pendingDiscard=null;bagNotice='已整理背包'}
function requestDiscard(id){if(!inventory.includes(id)||isWorn(id)){pendingDiscard=null;bagNotice='請先卸下裝備';return}pendingDiscard=id;bagNotice='確定丟棄 '+baseName(id)+'？'}
function confirmDiscard(){const id=pendingDiscard;pendingDiscard=null;if(id&&inventory.includes(id))discardItem(id)}
function discardItem(id){if(equipped===id||Object.values(gear).includes(id)){bagNotice='請先卸下裝備';return}inventory=inventory.filter(x=>x!==id);delete itemInstances[id];delete itemQuality[id];delete enhancement[id];if(bagSelected===id)bagSelected=null;bagPage=Math.min(bagPage,Math.max(0,Math.ceil(inventory.length/4)-1));bagNotice='已丟棄裝備'}
function restoreInventory(save){const oldInventory=[...save.inventory],oldGear=save.gear||{},oldEquipped=save.equipped;inventory=[];itemInstances={};itemQuality={};const issued=Number.isSafeInteger(save.nextItemId)&&save.nextItemId>0&&save.nextItemId<=1e12?save.nextItemId:1;
const reserved=questStates[firstCommissionId]?.rewardId;
const reservedNext=reserved?Number(reserved.slice(5))+1:1;
nextItemId=Math.max(issued,reservedNext<=1e12?reservedNext:1);const migrated=Object.create(null);for(const old of oldInventory){const name=save.itemInstances?.[old]||old;if(!Object.hasOwn(itemData,name))continue;const q=save.itemQuality?.[old];const target=validQuality(q)?namedDrop(name,Math.max(itemData[name].tier,q.tier)):name;let id;if(/^item-[1-9][0-9]*$/.test(old)&&!Object.hasOwn(itemInstances,old)&&inventory.length<BAG_CAPACITY&&Number.isSafeInteger(Number(old.slice(5)))&&Number(old.slice(5))<1e12){id=old;itemInstances[id]=target;inventory.push(id);nextItemId=Math.max(nextItemId,Number(id.slice(5))+1);if(validQuality(q))itemQuality[id]={...q,tier:itemData[target].tier}}else{id=createItem(target,validQuality(q)?{...q,tier:itemData[target].tier,special:q.special??null}:null,'restore')}if(id)migrated[old]=id}equipped=migrated[oldEquipped]||null;gear=restoreGear(Object.fromEntries(Object.entries(oldGear).map(([slot,id])=>[slot,migrated[id]])));}
let bagTab='gear',bagSelected=null;
const bagTabs=[['gear','裝備'],['potion','消耗品'],['material','材料']];
function bagTabAt(q){if(q.y<185||q.y>218||q.x<425||q.x>=855)return null;return bagTabs[Math.floor((q.x-425)/144)]?.[0]||null}
function supplyRows(tab){return tab==='potion'?Object.keys(potionCatalog).map(n=>({name:n,count:potions[n],detail:'恢復 '+potionCatalog[n].heal+' 點生命｜共用冷卻 3 秒'})):tab==='material'?[{name:'強化石',count:forgeOre,detail:'用於沈掌櫃的裝備強化，最高 +10'}]:[]}
function supplyTap(q){
  const i=Math.floor((q.y-270)/62),a=supplyRows(bagTab)[i];
  if(q.x<425||q.x>855||q.y<270||!a||(q.y-270)%62>=52)return;
  bagSelected=a.name;
  if(bagTab==='potion'&&q.x>=775){
    bagNotice=usePotion(a.name)?'已使用 '+a.name:potionBlockReason(a.name);
  }else bagNotice=a.detail;
}
const forgeOreIcon=new Image();forgeOreIcon.src='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACUAAAAoCAMAAABO3sPvAAAAkFBMVEUWX9oSnOBbVuEHDSGdafKj3fZe4/YOFism2PMGCyBZovLT3vAhK1cxL5liWqUIDSEjOt0WZ6tDNrAOFFKWqfOUn7VZO8XHgv4Kg7daYnUgTmtqan/Cff8Af39+hZOBWbEAAAAHxez2+/kTOc4JueZKTPkMFTIDhccAADEOFDECBhmR9PnQ9/iIp/cGDSQSG0pRXoLyAAAAMHRSTlP8/Pxf/f39If2h/Pv9+/zT/fr7Cf37/f37/f4E/QL5/QD9/P39/P39BS76/f39+/7EeaAJAAACc0lEQVR42o3U6ZaiMBAF4CwkEGQRUUe7ZwHEsIjh/d9ubhK0tbeZ+uM5+p2bSoFFqv8p8tmXfTWEqH+oKsy11qr/SvV99co5H7OtOIzq66xSGXPcrRpBX0Ze9Z+pkHOlQVC0o0k+VOV7hX6VeTnurGlEV9CDVmH/rPpKjckxczlNM9GiO7TF7cy3rCE/gkyTQ6I7HLoWZ/KnrL7i42oSi5lkUdC2pfHsz7xnhSpZCSktulwm9N7WUIUfB7nfTu9ELOXUCCDR0dqpGPfsH9R4XF2vUsJcRCOBvCqMDu9qyPVKxNfYoss0wVgEFWemvCue7BB19aiRPgmKsWzE8yTLY0HrW6cE+o9qMGrVngWJGRYVah/lJyFqq1raImof/BkXNSAKSVvh5y5rzyK2Z+xH5hUGqn+7KDvQiLYycsyh4KaqV5U3SMLoY0yTglkXoan9g1ImWwkhJCUoyyKwSAYMUTcVcrPDrCjpOuJZW0spL9sgALoprrNtbH+myOpQFKddZGwJUJAar5jLoC31qK0jGZOTUz+DTTI+KIoI6lEt6el0IsyhVN+ymItyyn5EFp0Qtg02mxTvq+0eiiEqwu1t4A2t1wGSNolx7wT3ilA38ge0ZizdpCZ3KlQ6s4rQ6A2t14ScrZotslP9BeZu6SZOb+YMtVn+Hnb2g9FORZi4Q85Ylc6qWv4deNoz9WHSo/N5UTOiyrvShQ+jazuoheBAo+57osT7NTtVkwWx8zmdUc8bINSFPbMlHpF01nrEhgqfNtOQuzB0RUiKFCv4x40ZauPjUmPGRfR9/17xQekEnWg+DMtS/HT7DtxV+e2OLt8W2cf6C2DGix6yI310AAAAAElFTkSuQmCC';
function drawOreIcon(x,y,size){if(forgeOreIcon.complete&&forgeOreIcon.naturalWidth){ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(forgeOreIcon,x,y,size*37/40,size);ctx.restore();return true}return false}
function drawSupplyRows(){for(const [i,a] of supplyRows(bagTab).entries()){const y=270+i*62;hudPanel(425,y,430,52,bagSelected===a.name);ctx.fillStyle='#f4ddb0';ctx.font='bold 20px sans-serif';const left=a.name==='強化石'&&drawOreIcon(435,y+6,40)?485:445;ctx.fillText(a.name+' ×'+a.count,left,y+22);ctx.font='15px sans-serif';ctx.fillText(a.detail,left,y+43,Math.min(320,850-left));if(bagTab==='potion'){hudPanel(775,y+5,75,42,false);ctx.fillStyle=potionBlockReason(a.name)?'#d0c3a4':'#fff1cf';ctx.fillText('使用',795,y+31)}}}
function enhancedName(id){return (baseName(id)||'無')+(enhanceLevel(id)?' +'+enhanceLevel(id):'')}
function compareGear(id){const d=itemDef(id);if(!inventory.includes(id)||!d)return null;const current=d.slot?gear[d.slot]:equipped;const active=current===id,compatible=!!d.slot||canEquipWeapon(id),before=blackWindCount(),next=active&&d.slot?null:id,after=compatible?blackWindCount(d.slot?equipped:next,d.slot?{...gear,[d.slot]:next}:gear):before;return {current,compatible,active,atk:compatible?itemStat(next,'atk')-itemStat(current,'atk')+blackWindBonus(after,'atk')-blackWindBonus(before,'atk')+regionalBonus('atk',d.slot?equipped:next,d.slot?{...gear,[d.slot]:next}:gear)-regionalBonus('atk'):0,def:compatible?itemStat(next,'def')-itemStat(current,'def')+blackWindBonus(after,'def')-blackWindBonus(before,'def')+regionalBonus('def',d.slot?equipped:next,d.slot?{...gear,[d.slot]:next}:gear)-regionalBonus('def'):0,before,after}}
function signedStat(n){return (n>0?'+':'')+n}
function drawGearDetail(){const a=compareGear(bagSelected);if(!a)return;ctx.save();hudPanel(905,270,345,245,true);ctx.textAlign='left';ctx.fillStyle='#f4ddb0';ctx.font='bold 20px sans-serif';const first=questStates[firstCommissionId];
 if(first?.claimed&&!first.finished&&first.rewardId===bagSelected){
  drawCommissionWeaponIcon(itemDef(bagSelected).type,925,281);
  ctx.fillText(enhancedName(bagSelected),958,300,265);
 }else ctx.fillText(enhancedName(bagSelected),925,300,300);ctx.font='16px sans-serif';ctx.fillText('目前：'+enhancedName(a.current),925,322,300);ctx.font='13px sans-serif';ctx.fillText(specialText(bagSelected)+'｜目前 '+specialText(a.current),925,343,305);ctx.font='16px sans-serif';ctx.fillText('攻擊 '+itemStat(bagSelected,'atk')+'　防禦 '+itemStat(bagSelected,'def'),925,363);ctx.fillStyle=a.atk>0?'#79d58a':a.atk<0?'#ff9999':'#ddd';ctx.fillText('攻擊差異 '+signedStat(a.atk),925,393);ctx.fillStyle=a.def>0?'#79d58a':a.def<0?'#ff9999':'#ddd';ctx.fillText('防禦差異 '+signedStat(a.def),925,421);ctx.fillStyle='#f4ddb0';ctx.font='14px sans-serif';const set=itemDef(bagSelected)?.set,rs=regionalSets[set];ctx.fillText(rs?rs.name+' '+regionalCount(set)+'→'+(a.compatible?regionalCount(set,itemDef(bagSelected).slot?equipped:bagSelected,itemDef(bagSelected).slot?{...gear,[itemDef(bagSelected).slot]:a.active?null:bagSelected}:gear):regionalCount(set))+'/'+(set==='pine'?3:4)+'｜'+rs.effects:'黑風套裝 '+a.before+'/4 → '+a.after+'/4｜2件防+3 / 4件攻+6',925,443,305);hudPanel(925,450,305,48,false);ctx.fillStyle=a.compatible?'#f4ddb0':'#aaa';ctx.fillText(!a.compatible?'職業不符':a.active?(itemDef(bagSelected).slot?'卸下裝備':'已裝備'):'確認裝備',950,480);ctx.restore()}
function bagItems(){return inventory.slice(bagPage*4,bagPage*4+4)}
function normalDrop(){const pool=Object.keys(itemData).filter(n=>itemData[n].tier===0&&(itemData[n].slot||itemData[n].type===jobProfile().type));return pool.length?pool[Math.floor(Math.random()*pool.length)]:jobProfile().starter}
function jobProfile(){return jobProfiles[playerJob]}
function canEquipWeapon(name){return itemDef(name)?.type===jobProfile().type}
function normalizeEquippedWeapon(){
  if(inventory.includes(equipped)&&canEquipWeapon(equipped))return;
  const {starter}=jobProfile();
  equipped=inventory.find(canEquipWeapon)||createItem(starter);
}
function equipWeapon(name){
  if(!inventory.includes(name))return;
  if(!canEquipWeapon(name)){
    bagNotice=playerJob+'只能裝備'+jobProfile().type;
    return;
  }
  equipped=name;
  bagNotice='';
}
function weaponType(){return equipped?(itemDef(equipped)?.type||'徒手'):'徒手'}function addItem(name){return createItem(name)}function gainExp(n){exp+=n;fx.push({x:p.x,y:p.y-75,t:.8,max:.8,exp:true,value:n});while(exp>=expNeed()){exp-=expNeed();level++;statPoints+=3;martialPoints+=1;p.max+=10;p.hp=p.max;fx.push({x:p.x,y:p.y-105,t:1.2,max:1.2,levelup:true,value:level});shake=8}}
const p={x:310,y:390,hp:100,max:100,face:1,speed:260,attT:0,dodgeT:0};function addStat(k){if(statPoints<=0)return;statPoints--;stats[k]++;if(k==='vitality'){p.max+=3;p.hp+=3}}const baseProficiency=[40,60,80,100,120,150,180,220,260,300];
const martialTiers={
  basic:{label:'初階',multiplier:1},
  advanced:{label:'進階',multiplier:1.25},
  high:{label:'高階',multiplier:1.5}
};
function createGrowth(tab,tier,trial,level=1){
  return {tab,tier,trial,level,proficiency:0,breakthrough:false,trialPending:false};
}
const martialGrowth={
  yude:createGrowth('sword','basic','劍心試煉',swordPath.yude),
  peidao:createGrowth('sword','advanced','雙劍合一'),
 qidi:createGrowth('sword','high','啟滌試煉'),cloud:createGrowth('bow','high','穿雲試煉'),thrust:createGrowth('spear','high','破陣試煉'),
  rapid:createGrowth('bow','advanced','百步穿楊'),
  sweep:createGrowth('spear','advanced','橫掃千軍')
};
function isLearnedMartial(key){
  const growth=martialGrowth[key];
  if(!growth||growth.tab!==jobProfile().tab)return false;
  return (key==='cloud'&&!!bowPath.cloud)||(key==='thrust'&&!!spearPath.thrust)||(key==='qidi'&&!!swordPath.qidi)||key==='yude'||(key==='peidao'&&!!swordPath.peidao)||
    (key==='rapid'&&!!bowPath.rapid)||(key==='sweep'&&!!spearPath.sweep);
}
function proficiencyGoal(growth){
  return Math.ceil(baseProficiency[growth.level-1]*martialTiers[growth.tier].multiplier);
}
function gainProficiency(key,hits){
  if(hits>0)addProficiency(key,hits>1?7:5);
}
function addProficiency(key,amount){
  if(!isLearnedMartial(key)||amount<=0)return;
  const growth=martialGrowth[key];
  growth.proficiency+=amount;
  while(growth.proficiency>=proficiencyGoal(growth)){
    const goal=proficiencyGoal(growth);
    if(growth.level===5||growth.level===10){
      growth.proficiency=goal;
      growth.trialPending=growth.level===10;
      return;
    }
    growth.proficiency-=goal;
    growth.level++;
    if(key==='yude')swordPath.yude=Math.max(swordPath.yude,Math.min(3,growth.level));
  }
}
function canBreakthrough(key){
  if(!isLearnedMartial(key)||martialPoints<=0)return false;
  const growth=martialGrowth[key];
  return growth.level===5&&!growth.breakthrough&&growth.proficiency>=proficiencyGoal(growth);
}
let martialNotice='';
function breakthroughMartial(key){
  if(!canBreakthrough(key)){martialNotice='需要 Lv.5 滿熟練度及 1 武學點';return}
  const growth=martialGrowth[key];
  const previous={...growth};
  martialPoints--;
  Object.assign(growth,{breakthrough:true,level:6,proficiency:0});
  if(!persistCurrentCharacter()){
    martialPoints++;
    Object.assign(growth,previous);
    martialNotice='存檔失敗，突破已撤回';
    return;
  }
  martialNotice='突破成功，武學升至 Lv.6';
}
function addSwordSkill(key){
  if(jobProfile().tab!=='sword'||martialPoints<=0)return;
  if(key==='peidao'&&swordPath.yude>=3&&!swordPath.peidao){
    swordPath.peidao=1;
    martialPoints--;
  }
}
function growthHint(growth){
  if(highTrial?.done&&martialGrowth[highTrial.skill]===growth)return '高階大圓滿｜傷害 +10%';if(sectTrial?.done&&martialGrowth[sectTrial.skill]===growth)return '大圓滿｜試煉完成';if(growth.trialPending)return '大圓滿待完成｜等待'+growth.trial;
  if(growth.level===10)return '熟練度滿後等待'+growth.trial;
  if(growth.level===5)return '突破條件｜熟練度滿＋1 武學點';
  return growth.breakthrough?'已突破｜熟練度滿自動升級':'熟練度滿自動升級';
}
function growthRows(tab){
  if(tab==='sword')return [[235,'yude'],[325,'peidao'],[415,'qidi']];
  if(tab==='bow')return [[325,'rapid'],[415,'cloud']];
  if(tab==='spear')return [[292,'sweep'],[364,'thrust']];
  return [];
}
let rapidCastHits=null;
function finishRapidCast(){
  if(!rapidCastHits)return;
  gainProficiency('rapid',rapidCastHits.size);
  rapidCastHits=null;
}
const monsterCatalog=Object.freeze({
 bandit:Object.freeze({name:'山野惡徒',kind:'近戰',rank:'普通',attack:9,defense:0,exp:12,score:10,dropRate:.7}),
 archer:Object.freeze({name:'山寨弓手',kind:'遠程',rank:'普通',attack:9,defense:0,exp:12,score:10,dropRate:.7}),
 scout:Object.freeze({name:'山賊斥候',kind:'近戰',rank:'普通',attack:8,defense:0,exp:13,score:12,dropRate:.7,hpScale:.85}),
 veteran:Object.freeze({name:'山寨精弓手',kind:'遠程',rank:'精英',attack:11,defense:1,exp:20,score:18,dropRate:.8,hpScale:1.15}),
 guard:Object.freeze({name:'山寨守衛',kind:'近戰',rank:'精英',attack:12,defense:2,exp:22,score:20,dropRate:.85,hpScale:1.25}),
 captain:Object.freeze({name:'山寨隊長',kind:'近戰',rank:'首領',attack:15,defense:3,exp:32,score:35,dropRate:1,hpScale:1.5}),
 raider:{name:'赤松刀客',kind:'近戰',rank:'普通',attack:17,defense:3,exp:38,score:40,dropRate:.75,hpScale:1.1},
 marksman:{name:'赤松弓衛',kind:'遠程',rank:'精英',attack:19,defense:4,exp:48,score:50,dropRate:.85,hpScale:1.25},
 sentinel:{name:'斷崖守衛',kind:'近戰',rank:'精英',attack:22,defense:5,exp:60,score:65,dropRate:.9,hpScale:1.5},
 commander:{name:'斷崖統領',kind:'近戰',rank:'首領',attack:25,defense:6,exp:80,score:85,dropRate:1,hpScale:1.8},
 frostBoss:{name:'寒霧刀尊',kind:'近戰',rank:'Boss',attack:46,defense:12,exp:420,score:400,dropRate:1,hpScale:4.2},
 tideRunner:{name:'蘆渡短刀手',kind:'近戰',rank:'普通',attack:46,defense:13,exp:175,score:165,dropRate:.88,hpScale:1.55},
 tideBow:{name:'渡舟弓衛',kind:'遠程',rank:'精英',attack:49,defense:14,exp:195,score:180,dropRate:.94,hpScale:1.75},
 tideKeeper:{name:'鐵索舵主',kind:'近戰',rank:'Boss',attack:63,defense:17,exp:760,score:670,dropRate:1,hpScale:4.9},
 realmSeal:{name:'霜印護衛',kind:'近戰',rank:'精英',attack:34,defense:10,exp:0,score:0,dropRate:0,hpScale:1.4},
 realmKeeper:{name:'霜印守將',kind:'近戰',rank:'Boss',attack:60,defense:15,exp:0,score:0,dropRate:0,hpScale:4.4},
 passWarden:{name:'關隘統領',kind:'近戰',rank:'Boss',attack:58,defense:16,exp:680,score:620,dropRate:1,hpScale:4.8},
 passScout:{name:'關隘巡兵',kind:'近戰',rank:'普通',attack:40,defense:12,exp:160,score:155,dropRate:.87,hpScale:1.5},
 passArcher:{name:'火臺弓衛',kind:'遠程',rank:'精英',attack:43,defense:13,exp:185,score:175,dropRate:.94,hpScale:1.7},
 moonBoss:{name:'玄月戰將',kind:'近戰',rank:'Boss',attack:54,defense:15,exp:600,score:550,dropRate:1,hpScale:4.6},
 frostBlade:{name:'寒霧刀客',kind:'近戰',rank:'普通',attack:29,defense:8,exp:90,score:90,dropRate:.8,hpScale:1.25},
 frostArcher:{name:'寒霧弓衛',kind:'遠程',rank:'精英',attack:32,defense:9,exp:110,score:110,dropRate:.9,hpScale:1.4},
 moonGuard:{name:'玄月重衛',kind:'近戰',rank:'精英',attack:38,defense:11,exp:145,score:145,dropRate:.9,hpScale:1.7},
 moonCaptain:{name:'玄月統領',kind:'近戰',rank:'首領',attack:42,defense:12,exp:180,score:180,dropRate:1,hpScale:2},
 rarePine:{name:'赤松銀狼',kind:'近戰',rank:'精英',attack:23,defense:4,exp:100,score:100,dropRate:1,hpScale:1.8},
 rareCliff:{name:'斷崖玄甲衛',kind:'近戰',rank:'首領',attack:30,defense:9,exp:160,score:160,dropRate:1,hpScale:2.3},
 pineWolf:{name:'赤松野狼',kind:'近戰',rank:'普通',attack:18,defense:2,exp:42,score:42,dropRate:.75,hpScale:.95},
 cliffGuard:{name:'斷崖鐵衛',kind:'近戰',rank:'精英',attack:24,defense:7,exp:68,score:70,dropRate:.9,hpScale:1.6},
 cliffBoss:{name:'斷崖狂刀',kind:'近戰',rank:'Boss',attack:36,defense:8,exp:260,score:240,dropRate:1,hpScale:4},
 fieldBoss:Object.freeze({name:'黑風寨主',kind:'近戰',rank:'Boss',attack:28,defense:5,exp:160,score:150,dropRate:1,hpScale:3.5}),
 boss:Object.freeze({name:'山賊頭目',kind:'近戰',rank:'Boss',attack:28,defense:0,exp:40,score:100,dropRate:1})
});
function monsterProfile(e){return Object.hasOwn(monsterCatalog,e.monsterId)?monsterCatalog[e.monsterId]:monsterCatalog[e.boss?'boss':e.archer?'archer':'bandit']}
function monsterLevel(e){return Number.isInteger(e.monsterLevel)?e.monsterLevel:e.boss?5:1}
const worldMaps=Object.freeze({1:{name:'竹林山道',kind:'story'},2:{name:'黑風山寨外圍',kind:'hunting',portals:[{x:95,y:410,to:3,arrivalX:1080,arrivalY:410,label:'返回村莊'},{x:1180,y:410,to:4,arrivalX:190,arrivalY:410,label:'前往黑風山道'}]},3:{name:'竹林村',kind:'safe',portals:[{x:1180,y:410,to:2,arrivalX:190,arrivalY:410,label:'前往山寨外圍'}]},4:{name:'黑風山道',kind:'hunting',portals:[{x:95,y:410,to:2,arrivalX:1080,arrivalY:410,label:'返回山寨外圍'},{x:1180,y:410,to:5,arrivalX:190,arrivalY:410,label:'進入黑風洞'}]},5:{name:'黑風洞',kind:'hunting',portals:[{x:95,y:410,to:4,arrivalX:1080,arrivalY:410,label:'返回黑風山道'},{x:1180,y:410,to:6,arrivalX:190,arrivalY:410,label:'前往赤松林'}]},6:{name:'赤松林',kind:'hunting',portals:[{x:95,y:410,to:5,arrivalX:1080,arrivalY:410,label:'返回黑風洞'},{x:1180,y:410,to:7,arrivalX:190,arrivalY:410,label:'前往斷崖谷'}]},7:{name:'斷崖谷',kind:'hunting',portals:[{x:95,y:410,to:6,arrivalX:1080,arrivalY:410,label:'返回赤松林'},{x:1180,y:410,to:8,arrivalX:190,arrivalY:410,label:'前往寒霧嶺'}]},8:{name:'寒霧嶺',kind:'hunting',portals:[{x:95,y:410,to:7,arrivalX:1080,arrivalY:410,label:'返回斷崖谷'},{x:1180,y:410,to:9,arrivalX:190,arrivalY:410,label:'前往玄月古道'}]},9:{name:'玄月古道',kind:'hunting',portals:[{x:95,y:410,to:8,arrivalX:1080,arrivalY:410,label:'返回寒霧嶺'},
 {x:1180,y:410,to:10,arrivalX:190,arrivalY:410,label:'前往落星隘',requires:'moonRegion'}]},
 10:{name:'落星隘',kind:'hunting',portals:[{x:95,y:410,to:9,arrivalX:1080,arrivalY:410,label:'返回玄月古道'},
  {x:1180,y:410,to:11,arrivalX:190,arrivalY:410,label:'前往蘆灣渡',requires:'starPass',lockedLabel:'回報落星隘巡關後開放'}]},
 11:{name:'蘆灣渡',kind:'hunting',portals:[{x:95,y:410,to:10,arrivalX:1080,arrivalY:410,label:'返回落星隘'}]}
});
function portalUnlocked(portal){return !portal.requires||questStates[portal.requires]?.claimed===true}
function isHuntingMap(id){return worldMaps[id]?.kind==='hunting'}
function worldPortal(id,x,y){return (worldMaps[id]?.portals||[]).find(a=>Math.hypot(x-a.x,y-a.y)<65)}
const chapterStages=[
  {name:'竹林入口',melee:5,archers:0,hp:38},
  {name:'竹林岔道',melee:4,archers:2,hp:42},
  {name:'山道伏擊',melee:5,archers:2,hp:46},
  {name:'山寨前哨',melee:5,archers:3,hp:50},
  {name:'山賊頭目'}
];
const stageExit={x:1160,y:330,halfHeight:64};
// Canvas road edges are in ground coordinates, below each actor's combat anchor.
function roadBack(x){return 361-13*Math.sin(x/W*Math.PI*.92)-11*x/W;}
function roadFront(x){return 600+11*Math.sin(x/W*Math.PI*1.35);}
function keepOnRoad(actor,footOffset,minX,maxX){
  if(mapId!==1)return;
  actor.x=clamp(actor.x,minX,maxX);
  actor.y=clamp(actor.y,roadBack(actor.x)-footOffset+5,
    Math.min(555,roadFront(actor.x)-footOffset-5));
}
function stageExitOpen(){
  return mapId===1&&stage<chapterStages.length&&!gameOver&&!enemies.some(e=>e.hp>0);
}
function stageLabel(n=stage){
  return (n===chapterStages.length?'1-BOSS':'1-'+n)+' '+chapterStages[n-1].name;
}
function stageMonsterId(n,archer,j){if(archer)return n===4&&j===0?'veteran':'archer';if(n===4)return j===0?'captain':j<3?'guard':'bandit';if(n===3&&j===0)return 'guard';if(n>=2&&j%3===0)return 'scout';return 'bandit'}
function makeStage(n){
  const {melee,archers,hp}=chapterStages[n-1];
  return Array.from({length:(melee||0)+(archers||0)},(_,i)=>{
    const archer=i>=melee,j=archer?i-melee:i;
    const monsterId=stageMonsterId(n,archer,j),profile=monsterCatalog[monsterId];const max=Math.round((archer?hp-8:hp)*(profile.hpScale||1));
    const enemy={x:archer?1080+(j%2)*48:680+Math.floor(j/3)*155+(j%3)*31,
      y:archer?235+j*112:235+(j*73)%270,hp:max,max,cd:archer?.65+j*.42:j*.17,
      down:0,hit:0,boss:false,warn:0,archer,aimT:0,monsterId,monsterLevel:n};
    keepOnRoad(enemy,43,55,1225);
    return enemy;
  });
}
let enemies=makeStage(1);
let joy={id:null,cx:170,cy:560,x:170,y:560,dx:0,dy:0};let buttons=[{name:'攻擊',x:1100,y:570,r:66,type:'atk'},{name:'閃避',x:950,y:610,r:48,type:'dodge'},{name:'育德\n劍法',x:1030,y:450,r:54,type:'skill'},{name:'啟滌\n劍法',x:1165,y:420,r:45,type:'secondary'}];function pos(t){let r=c.getBoundingClientRect();return{x:(t.clientX-r.left)*W/r.width,y:(t.clientY-r.top)*H/r.height}}function hitBtn(q,b){return dist(q,b)<b.r+12}function updateJoy(){let dx=joy.x-joy.cx,dy=joy.y-joy.cy,d=Math.hypot(dx,dy),m=85;if(d>m){dx*=m/d;dy*=m/d;joy.x=joy.cx+dx;joy.y=joy.cy+dy}joy.dx=dx/m;joy.dy=dy/m}function resetJoy(){joy.id=null;joy.x=joy.cx;joy.y=joy.cy;joy.dx=joy.dy=0}
function startStage(next){secondaryCD=0;stage=next;playerHurtT=0;wolfDash=null;classDodgeMove=null;sweepCD=0;win=false;gameOver=false;loot=null;groundDrops=[];skillCD=invuln=combo=comboT=shake=flash=comboPop=0;bossSpawned=bossDefeated=false;mapId=1;fx=[];projectiles=[];rapidBurst=null;p.x=310;p.y=390;p.hp=p.max;p.face=1;p.attT=p.dodgeT=0;enemies=makeStage(stage);resetJoy();finishRapidCast();
  fx.push({x:W/2,y:170,t:1.15,max:1.15,map:true,name:stageLabel()});
  if(stage===chapterStages.length)spawnBoss();
}
function retry(){
 stopAutoHunt("已停止狩獵");
 if(mapId===3){p.hp=p.max;enterVillage()}
 else if(isHuntingMap(mapId)){p.hp=p.max;invuln=1;captureRegion();enterHuntingMap(mapId)}
 else startStage(stage);
 persistCurrentCharacter();
}
let regionStates={};
function copyRegion(value){return JSON.parse(JSON.stringify(value))}
function validRegionDrops(drops){return Array.isArray(drops)?drops.filter(d=>d&&!d.picked&&Object.hasOwn(itemData,d.name)&&Number.isFinite(d.x)&&Number.isFinite(d.y)&&validQuality(d.quality)):[]}
function captureRegion(){if(isHuntingMap(mapId))regionStates[mapId]=copyRegion({enemies,groundDrops});}
function restoreRegions(raw){const result={};for(const id of Object.keys(worldMaps).map(Number).filter(isHuntingMap)){const a=raw?.[id];if(!a||!Array.isArray(a.enemies)||!a.enemies.length||!a.enemies.every(e=>e&&Object.hasOwn(monsterCatalog,e.monsterId)&&['x','y','spawnX','spawnY','hp','max','monsterLevel','cd','down','hit'].every(k=>Number.isFinite(e[k]))&&e.max>0))continue;result[id]=copyRegion({enemies:a.enemies,groundDrops:validRegionDrops(a.groundDrops)})}return result}
function ensureFieldBoss(id,list){if(id===11&&!list.some(e=>e.monsterId==='tideKeeper'))list.push(makeHuntingEnemy('tideKeeper',1010,245,32));if(id===10&&!list.some(e=>e.monsterId==='passWarden'))list.push(makeHuntingEnemy('passWarden',980,235,28));if(id===8&&!list.some(e=>e.monsterId==='frostBoss'))list.push(makeHuntingEnemy('frostBoss',900,230,21));if(id===9&&!list.some(e=>e.monsterId==='moonBoss'))list.push(makeHuntingEnemy('moonBoss',900,230,25));if(id===6&&!list.some(e=>rareBase(e.monsterId)==='pineWolf'))list.push(makeHuntingEnemy('pineWolf',780,530,12));if(id===7&&!list.some(e=>rareBase(e.monsterId)==='cliffGuard'))list.push(makeHuntingEnemy('cliffGuard',730,530,16));if(id===5&&!list.some(e=>e.monsterId==='fieldBoss'))list.push(makeHuntingEnemy('fieldBoss',900,230,12));if(id===7&&!list.some(e=>e.monsterId==='cliffBoss'))list.push(makeHuntingEnemy('cliffBoss',900,230,18));return list}
function loadRegion(id){const a=regionStates[id],region=a?copyRegion(a):{enemies:makeHuntingArea(id),groundDrops:[]};ensureFieldBoss(id,region.enemies);return region}
function enterMap2(){enterHuntingMap(2);persistCurrentCharacter()}
function enterHuntingMap(id){if(!isHuntingMap(id))return;stopAutoHunt("離開原狩獵區");huntPanel=false;playerHurtT=0;wolfDash=null;classDodgeMove=null;mapId=id;win=false;gameOver=false;loot=null;groundDrops=[];bossSpawned=false;bossDefeated=false;fx=[];projectiles=[];rapidBurst=null;const region=loadRegion(id);enemies=region.enemies;groundDrops=region.groundDrops;p.x=260;p.y=410;p.face=1;p.attT=p.dodgeT=0;resetJoy();fx.push({x:W/2,y:170,t:1.4,max:1.4,map:true,name:worldMaps[id].name})}
function enterVillage(){stopAutoHunt("離開狩獵區");huntPanel=false;mapId=3;win=gameOver=false;enemies=[];loot=null;groundDrops=[];projectiles=[];fx=[];rapidBurst=null;wolfDash=null;classDodgeMove=null;p.x=1080;p.y=410;p.attT=p.dodgeT=0;resetJoy()}
function travelWorld(portal){if(offlineRecord||challengeRun||!portal||!worldMaps[mapId]?.portals?.includes(portal))return false;if(!portalUnlocked(portal)){
 chestNotice=portal.lockedLabel||'向秦遠回報玄月秘聞後開放';chestNoticeT=3;resetJoy();return false;
 }captureRegion();finishRapidCast();if(portal.to===3)enterVillage();else if(isHuntingMap(portal.to))enterHuntingMap(portal.to);else return false;p.x=portal.arrivalX;p.y=portal.arrivalY;persistCurrentCharacter();return true}
const chestCatalog=Object.freeze([{id:'outer',map:2,x:330,y:220,item:'青紋靴',silver:40,ore:2},{id:'trail',map:4,x:700,y:540,item:'玄鐵冠',silver:80,ore:3},{id:'cave',map:5,x:480,y:200,item:'凝心墜',silver:120,ore:5},{id:'pineCache',map:6,x:260,y:540,item:'赤松戰靴',silver:150,ore:6},{id:'cliffCache',map:7,x:560,y:200,item:'斷崖戰冠',silver:200,ore:8},{id:'frostCache',map:8,x:300,y:200,item:'寒霧護腕',silver:250,ore:10},{id:'moonCache',map:9,x:650,y:540,item:'玄月戰靴',silver:350,ore:12},{id:'frostEncounter',map:8,x:520,y:540,story:'雪中遺卷',minLevel:18,silver:180,ore:5,points:1},{id:'moonEncounter',map:9,x:320,y:220,story:'古道石碑',minLevel:22,silver:260,ore:8,points:2},
 {id:'frostTrailMarker',map:8,x:280,y:510,story:'南麓路標',survey:'frostSurvey'},
 {id:'frostWatchMarker',map:8,x:1020,y:245,story:'東側瞭望舊址',survey:'frostSurvey'},
 {id:'moonBridgeMarker',map:9,x:235,y:490,story:'西側斷橋',survey:'moonSurvey'},
 {id:'moonRoadMarker',map:9,x:1060,y:390,story:'東側舊驛樁',survey:'moonSurvey'},
 {id:'passWrit',map:10,x:520,y:525,story:'關門軍牒',minLevel:23,silver:180,ore:6,points:1},
 {id:'tideLedger',map:11,x:790,y:507,story:'沉舟貨冊',minLevel:25,silver:160,ore:6,points:1},
 {id:'tideWest',map:11,x:360,y:280,story:'西岸水尺',survey:'tideSurvey'},
 {id:'tideEast',map:11,x:910,y:520,story:'東岸錨柱',survey:'tideSurvey'}
]);
itemData['寒霧護腕']={slot:'手部',def:10,tier:4,color:'#ffc35c'};itemData['玄月戰靴']={slot:'腳部',def:12,tier:5,color:'#ff7777',set:'moon'};itemData['寒霧護腕'].set='frost';for(const [name,slot,def,tier,set] of [['寒霧戰衣','身體',13,4,'frost'],['寒霧戰冠','頭部',10,4,'frost'],['玄月戰衣','身體',16,5,'moon'],['玄月戰冠','頭部',13,5,'moon']])itemData[name]={slot,def,tier,set,color:tier===5?'#ff7777':'#ffc35c'};
let openedChests={},chestNotice='',chestNoticeT=0;
function restoreChests(raw){return Object.fromEntries(chestCatalog.filter(a=>raw?.[a.id]===true).map(a=>[a.id,true]))}
function surveyVisible(objective){return !objective.survey||Boolean(questStates[objective.survey])}
function nearbyChest(){if(offlineRecord||challengeRun)return undefined;return chestCatalog.find(a=>a.map===mapId&&surveyVisible(a)&&!openedChests[a.id]&&Math.hypot(p.x-a.x,p.y-a.y)<=85)}
function openChest(id){
 const a=nearbyChest();
 if(!a||a.id!==id||p.hp<=0||gameOver||win)return '無法開啟';
 if(a.minLevel&&level<a.minLevel)return '需要 Lv.'+a.minLevel+' 才能參悟';
 const previousId=nextItemId;
 const item=a.item?createItem(a.item):null;
 if(a.item&&!item)return '背包已滿';
 const before={silver,forgeOre,martialPoints};
 openedChests[id]=true;
 if(a.silver)addSilver(a.silver);
 const gained=Math.min(999-forgeOre,a.ore||0);
 forgeOre+=gained;
 if(a.points)martialPoints+=a.points;
 if(!persistCurrentCharacter()){
  delete openedChests[id];
  ({silver,forgeOre,martialPoints}=before);
  if(item)undoRewardItem(item,previousId);
  return '存檔失敗，請重讀或重試';
 }
 if(a.survey)return '已勘查 '+a.story;
 return (a.story?a.story+'：武學點 +'+a.points:'取得 '+a.item)+'、銀兩 '+a.silver+'、強化石 '+gained;
}
function chestTap(q){const a=nearbyChest();if(!a||q.x<450||q.x>830||q.y<155||q.y>205)return false;chestNotice=openChest(a.id);chestNoticeT=3;return true}
function drawChests(){if(challengeRun)return;ctx.save();for(const a of chestCatalog){if(a.map!==mapId||!surveyVisible(a)||Math.hypot(p.x-a.x,p.y-a.y)>220)continue;if(a.story){ctx.fillStyle=openedChests[a.id]?'#777':'#d6c6ff';ctx.beginPath();ctx.moveTo(a.x,a.y-24);ctx.lineTo(a.x+14,a.y);ctx.lineTo(a.x,a.y+14);ctx.lineTo(a.x-14,a.y);ctx.closePath();ctx.fill();ctx.font='16px sans-serif';ctx.textAlign='center';ctx.fillText((a.survey&&openedChests[a.id]?'✓ ':'')+a.story,a.x,a.y-32);continue}ctx.fillStyle='#503721';ctx.fillRect(a.x-19,a.y-16,38,25);ctx.fillStyle='#c5a36a';ctx.fillRect(a.x-19,a.y-16,38,4);ctx.fillRect(a.x-3,a.y-8,6,10);if(openedChests[a.id]){ctx.fillStyle='#30251c';ctx.fillRect(a.x-16,a.y-15,32,10)}}ctx.restore()}
function drawChestAction(){
 if(win||gameOver||bagOpen||statsOpen||martialOpen||worldMapOpen||npcDialogue||shopOpen||questOpen||sectOpen)return;
 const objective=nearbyChest();
 ctx.save();
 ctx.textAlign='center';
 ctx.font='bold 18px sans-serif';
 if(objective){
  hudPanel(450,155,380,50,false);
  ctx.fillStyle='#f4ddb0';
  const levelHint=objective.minLevel&&level<objective.minLevel?'（需 Lv.'+objective.minLevel+'）':'';
  const label=objective.survey?'勘查：'+objective.story:objective.story?'參悟奇遇：'+objective.story+levelHint:'開啟隱藏寶箱';
  ctx.fillText(label,640,levelHint?176:186,360);
  if(levelHint){
   ctx.font='16px sans-serif';
   ctx.fillStyle='#fff1bb';
   ctx.fillText('還差 '+experienceToLevel(objective.minLevel)+' EXP',640,196,360);
  }
 }
 if(chestNoticeT>0){
  ctx.fillStyle='#fff1bb';
  ctx.fillText(chestNotice,640,235,720);
 }
 ctx.restore();
}
function drawWorldPortals(next){for(const a of worldMaps[mapId]?.portals||[]){ctx.save();ctx.textAlign='center';ctx.strokeStyle='#e7c477';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(a.x,a.y+20,30,13,0,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#fff1bb';ctx.font='bold 18px sans-serif';ctx.fillText(portalUnlocked(a)?(a.to===next?'› ':'')+a.label:a.lockedLabel||'回報玄月秘聞後開放',a.x,a.y-28);ctx.restore()}}
const villageNPCs=Object.freeze([
{id:'elder',name:'林伯',role:'村民',x:330,y:385,color:'#79694c',lines:['少俠，歡迎來到竹林村。','東邊通往黑風山寨，山賊眾多，務必小心。']},
{id:'merchant',name:'沈掌櫃',role:'商人',x:620,y:385,color:'#536b55',lines:['行走江湖，裝備與補給不可少。','需要什麼裝備？歡迎看看。']},
{id:'mentor',name:'周師傅',role:'武學師傅',x:900,y:385,color:'#64577b',lines:['習武須勤練，不可急於求成。','待你有所歷練，再來切磋武學。']},
{id:'traveler',name:'秦遠',role:'江湖行者',x:1050,y:250,color:'#80634d',lines:['黑風洞以東，赤松林與斷崖谷近來不太平。','少俠若有餘力，請替沿途旅人除患。']},
{id:'ferryman',map:11,name:'梁渡翁',role:'蘆灣渡守渡人',x:270,y:408,color:'#526e64',lines:['落星隘的軍牒提到有人私扣渡船，鐵索就繫在東岸。','走舊棧道過河。踩進淺灘時腳步會慢，先查貨冊再上東岸。']}
]);
const sectCatalog=Object.freeze([{id:'sword',name:'流雲劍宗',job:'劍俠',minLevel:5},{id:'bow',name:'追風閣',job:'遊俠',minLevel:5},{id:'spear',name:'破陣門',job:'武者',minLevel:5}]);
let sectId=null,sectOpen=false,sectNotice='',sectArt=null;
let sectContribution=0,sectTrial=null,highTrial=null;
function restoreContribution(n,id){return id&&Number.isSafeInteger(n)&&n>=0?Math.min(n,999999):0}
function addContribution(n){if(sectId)sectContribution=restoreContribution(sectContribution+n,sectId)}
function trialSkill(){return sectArts[sectId]?.skill}
function trialReady(){const k=trialSkill(),g=martialGrowth[k];return !!(k&&isLearnedMartial(k)&&g.level===10&&g.breakthrough&&g.trialPending&&g.proficiency>=proficiencyGoal(g))}
function restoreTrial(raw,id){return id&&raw?.skill===sectArts[id]?.skill&&Number.isInteger(raw.progress)&&raw.progress>=0?{skill:raw.skill,progress:Math.min(5,raw.progress),done:raw.done===true&&raw.progress>=5}:null}
function trialAction(){if(!sectId)return '請先拜師';if(sectTrial?.done)return '已完成大圓滿';if(!trialReady())return '需專屬武學 Lv.10 且熟練度滿';if(!sectTrial){sectTrial={skill:trialSkill(),progress:0,done:false};return '試煉開始：黑風洞擊敗5名山寨隊長'}if(sectTrial.progress<5)return '試煉進度 '+sectTrial.progress+'/5';sectTrial.done=true;addContribution(50);return '大圓滿達成，貢獻 +50'}
function highTrialReady(){const k=secondaryConfig().key,g=martialGrowth[k];return !!sectId&&isLearnedMartial(k)&&g.level===10&&g.breakthrough&&g.proficiency>=proficiencyGoal(g)}
function highTrialAction(){if(!highTrialReady())return '需加入門派、高階武學 Lv.10 滿熟練度';if(highTrial?.done)return '高階大圓滿已完成';if(!highTrial){highTrial={skill:secondaryConfig().key,progress:0,done:false};return '高階試煉：擊敗斷崖狂刀2次'}if(highTrial.progress<2)return '高階試煉 '+highTrial.progress+'/2';highTrial.done=true;addContribution(80);return '高階大圓滿達成，貢獻 +80'}
function restoreHighTrial(raw){return highTrialReady()&&raw?.skill===secondaryConfig().key&&isLearnedMartial(raw.skill)&&Number.isInteger(raw.progress)&&raw.progress>=0?{skill:raw.skill,progress:Math.min(2,raw.progress),done:raw.done===true&&raw.progress>=2}:null}
function highDamage(k,dmg){return highTrial?.done&&highTrial.skill===k?Math.round(dmg*1.1):dmg}
function trialKill(id,region){if(highTrial&&!highTrial.done&&id==='cliffBoss'&&region===7)highTrial.progress=Math.min(2,highTrial.progress+1);if(sectTrial&&!sectTrial.done&&id==='captain'&&region===5)sectTrial.progress=Math.min(5,sectTrial.progress+1)}
const sectArts=Object.freeze({sword:{name:'流雲劍訣',skill:'peidao',level:8,mastery:3,cost:2},bow:{name:'追風箭訣',skill:'rapid',level:8,mastery:3,cost:2},spear:{name:'破陣槍訣',skill:'sweep',level:8,mastery:3,cost:2}});
function restoreSectArt(id,sect){return id===sect&&Object.hasOwn(sectArts,id)?id:null}
function learnSectArt(){const a=sectArts[sectId];if(!a)return '請先拜師';if(sectArt)return '已習得心法';if(level<a.level)return '需要角色 Lv.'+a.level;if(!isLearnedMartial(a.skill)||martialGrowth[a.skill].level<a.mastery)return '需要專屬武學 Lv.'+a.mastery;if(martialPoints<a.cost)return '武學點不足';martialPoints-=a.cost;sectArt=sectId;return '習得 '+a.name}
let sectRedeemed=false;
const sectRewardItems=Object.freeze({sword:'流雲劍',bow:'追風弓',spear:'破陣槍'});
function redeemSectReward(){if(!sectId||!Object.hasOwn(sectRewardItems,sectId))return '請先拜師';if(sectRedeemed)return '已兌換門派武器';if(sectContribution<50)return '需要50門派貢獻';const item=sectRewardItems[sectId];if(!createItem(item))return '背包已滿或物品不可用';sectContribution-=50;sectRedeemed=true;return '兌換成功：'+item}
function sectSkillDamage(key,dmg){const a=sectArts[sectId];if(!a||a.skill!==key)return dmg;const bonus=(sectArt===sectId?12:0)+(sectTrial?.done&&sectTrial.skill===key?8:0);return Math.round(dmg*(100+bonus)/100)}
function sectForJob(job){return sectCatalog.find(a=>a.job===job)||null}
function restoreSect(id,job){return sectCatalog.some(a=>a.id===id&&a.job===job)?id:null}
function joinSect(id){const a=sectForJob(playerJob);if(sectId)return '已加入門派';if(!a||a.id!==id)return '職業不符';if(level<a.minLevel)return '需達到 Lv.'+a.minLevel;sectId=id;return '拜師成功：'+a.name}
function openSect(){npcDialogue=null;questOpen=false;sectOpen=true;sectNotice='';resetJoy()}
function sectTap(q){if(q.x>=900&&q.x<=1030&&q.y>=110&&q.y<=170){sectOpen=false;resetJoy();return}if(sectId&&q.x>=280&&q.x<=710&&q.y>=530&&q.y<=565){sectNotice=highTrialAction();return}if(sectId&&q.x>=720&&q.x<=1000&&q.y>=530&&q.y<=565){sectNotice=redeemSectReward();return}if(q.y>=460&&q.y<=520){if(q.x>=550&&q.x<=710){sectNotice=trialAction();return}if(q.x>=280&&q.x<=540){sectOpen=false;openQuests('mentor')}else if(q.x>=720&&q.x<=1000){const a=sectForJob(playerJob);if(a)sectNotice=sectId?learnSectArt():joinSect(a.id)}}}
function drawSect(){const a=sectForJob(playerJob);ctx.save();ctx.fillStyle='#000b';ctx.fillRect(0,0,W,H);hudPanel(250,110,780,460,true);ctx.textAlign='left';ctx.fillStyle='#f4ddb0';ctx.font='bold 26px sans-serif';ctx.fillText('周師傅｜拜師學藝',280,155);ctx.fillText('關閉 ×',910,155);if(a){ctx.font='bold 30px sans-serif';ctx.fillText(a.name,300,235);ctx.font='22px sans-serif';ctx.fillText('適合職業：'+a.job,300,285);ctx.fillText('入門條件：Lv.'+a.minLevel,300,325);ctx.fillText(sectId?'門派貢獻：'+sectContribution:'尚未加入門派',300,365);ctx.font='18px sans-serif';ctx.fillText(sectNotice,300,420);hudPanel(720,460,280,60,false);ctx.fillText(sectId?(sectArt?'已習得心法':'學習心法'):'確認拜師',800,497);if(sectId){const art=sectArts[sectId];ctx.font='17px sans-serif';ctx.fillText(art.name+'｜Lv.8、專屬武學 Lv.3、2 武學點',300,395,690)}}hudPanel(280,460,260,60,false);ctx.fillStyle='#fff1d6';ctx.fillText('師傅委託',350,497);if(sectId){hudPanel(550,460,160,60,false);ctx.fillText('大圓滿試煉',560,497);hudPanel(720,530,280,35,false);ctx.font='16px sans-serif';ctx.fillText(sectRedeemed?'武器已兌換':'兌換 '+sectRewardItems[sectId]+'｜50貢獻',735,553,255);hudPanel(280,530,430,35,false);ctx.fillText(highTrial?.done?'高階大圓滿｜傷害 +10%':highTrial?'高階試煉：斷崖狂刀 '+highTrial.progress+'/2':'高階大圓滿試煉',295,553,400);ctx.fillText(sectTrial?.done?'試煉已完成':sectTrial?'試煉：山寨隊長 '+sectTrial.progress+'/5':'試煉：專屬武學 Lv.10 滿熟練度',300,445,690)}ctx.restore()}
const regionalQuestCatalog=[{id:'pineRegion',npc:'traveler',title:'赤松除患',kind:'regional',map:6,count:20,description:'赤松林狩獵20隻怪物',checks:[]},{id:'cliffRegion',npc:'traveler',title:'斷崖討伐',kind:'regional',map:7,count:25,boss:'cliffBoss',description:'狩獵25隻、擊敗斷崖狂刀',checks:[]},{id:'frostRegion',npc:'traveler',title:'寒霧尋蹤',kind:'regional',map:8,count:30,description:'狩獵30隻、寶箱、雪中遺卷',checks:['frostCache','frostEncounter']},{id:'moonRegion',npc:'traveler',title:'玄月秘聞',kind:'regional',map:9,count:40,boss:'moonBoss',description:'狩獵40隻、Boss、寶箱、奇遇',checks:['moonCache','moonEncounter']},
 {id:'starPass',npc:'traveler',title:'落星隘巡關',kind:'regional',map:10,count:12,boss:'passWarden',
  requires:'moonRegion',requiresClaimed:true,description:'狩獵12隻、查驗軍牒、擊敗關隘統領',checks:['passWrit']},
 {id:'tideRoute',npc:'ferryman',title:'尋回蘆灣糧道',kind:'regional',map:11,count:6,boss:'tideKeeper',requires:'starPass',requiresClaimed:true,description:'平定 6 名水匪，找到沉舟貨冊，擊敗鐵索舵主',checks:['tideLedger']}
];
const surveyQuestCatalog=[
 {id:'frostSurvey',npc:'traveler',title:'寒霧踏查',kind:'survey',requires:'frostRegion',map:8,count:0,
  description:'勘查南麓路標與東側瞭望舊址',checks:['frostTrailMarker','frostWatchMarker']},
 {id:'moonSurvey',npc:'traveler',title:'古道驛路',kind:'survey',requires:'moonRegion',map:9,count:0,
  description:'勘查西側斷橋與東側舊驛樁',checks:['moonBridgeMarker','moonRoadMarker']},
 {id:'tideSurvey',npc:'ferryman',title:'丈量蘆灣',kind:'survey',requires:'tideRoute',map:11,count:0,description:'勘查西岸水尺與東岸錨柱，找出可通船的水深',checks:['tideWest','tideEast']}
];
const dailyQuestCatalog=[{id:'dailyTide',npc:'ferryman',title:'每日・護送渡舟',kind:'kill',target:'tideBow',daily:true,map:11,count:4,requires:'tideRoute',requiresClaimed:true,description:'手動擊敗 4 名渡舟弓衛，維持糧道安全'},{id:'dailyPine',npc:'traveler',title:'每日・赤松懸賞',kind:'regional',daily:true,map:6,count:12,description:'每日狩獵赤松林怪物12隻'},{id:'dailyCliff',npc:'traveler',title:'每日・斷崖懸賞',kind:'regional',daily:true,map:7,count:15,description:'每日狩獵斷崖谷怪物15隻'},{id:'dailyElitePine',npc:'traveler',title:'每日・赤松精英',kind:'kill',target:'marksman',daily:true,map:6,count:5,description:'擊敗赤松弓衛5名'},{id:'dailyEliteFrost',npc:'traveler',title:'每日・寒霧精英',kind:'kill',target:'frostArcher',daily:true,map:8,count:5,description:'擊敗寒霧弓衛5名'},{id:'dailyBossCliff',npc:'traveler',title:'每日・斷崖狂刀',kind:'kill',target:'cliffBoss',daily:true,map:7,count:1,description:'討伐斷崖狂刀1次'},{id:'dailyBossFrost',npc:'traveler',title:'每日・寒霧刀尊',kind:'kill',target:'frostBoss',daily:true,map:8,count:1,description:'討伐寒霧刀尊1次'},{id:'dailyBossMoon',npc:'traveler',title:'每日・玄月戰將',kind:'kill',target:'moonBoss',daily:true,map:9,count:1,description:'討伐玄月戰將1次'}];
let bountyReputation=0,bountyLastDay='';
const reputationQuests=[{id:'rep100',npc:'traveler',title:'聲望・小有名氣',kind:'reputation',count:100,description:'累積江湖聲望100'},{id:'rep300',npc:'traveler',title:'聲望・江湖新秀',kind:'reputation',count:300,description:'累積江湖聲望300'},{id:'rep700',npc:'traveler',title:'聲望・名震一方',kind:'reputation',count:700,description:'累積江湖聲望700'},{id:'rep1500',npc:'traveler',title:'聲望・江湖名俠',kind:'reputation',count:1500,description:'累積江湖聲望1500'}];
const bountyRanks=[{min:0,name:'初入江湖'},{min:100,name:'小有名氣'},{min:300,name:'江湖新秀'},{min:700,name:'名震一方'},{min:1500,name:'江湖名俠'}];
function bountyRank(){let rank=bountyRanks[0];for(const r of bountyRanks)if(bountyReputation>=r.min)rank=r;return rank.name}
function bountyDay(){const today=new Date(Date.now()+8*3600000).toISOString().slice(0,10);if(today>bountyLastDay)bountyLastDay=today;return bountyLastDay}
function refreshDailyQuests(){const day=bountyDay();for(const q of dailyQuestCatalog){const a=questStates[q.id];if(a&&(!a.day||a.day<day))delete questStates[q.id]}}
const firstCommission=Object.freeze({id:'firstPineCommission',npc:'traveler',title:'赤松試鋒',kind:'regional',map:6,count:3,description:'赤松林狩獵 3 隻怪物'});
const firstCommissionId=firstCommission.id;
let firstCommissionEligible=true;
const questCatalog=Object.freeze([firstCommission,{id:'patrol',npc:'elder',title:'山寨巡查',kind:'kill',target:'bandit',map:2,count:3,description:'在黑風山寨外圍擊敗山野惡徒'},{id:'supplies',npc:'elder',title:'戰利品蒐集',kind:'collect',target:'equipment',map:2,count:3,description:'在黑風山寨外圍拾取裝備'},{id:'training',npc:'mentor',title:'實戰磨練',kind:'kill',target:'guard',map:4,count:3,description:'在黑風山道擊敗山寨守衛'},{id:'pine',npc:'traveler',title:'赤松林巡查',kind:'kill',target:'raider',map:6,count:5,description:'在赤松林擊敗5名赤松刀客'},{id:'cliff',npc:'traveler',title:'斷崖除患',kind:'kill',target:'cliffBoss',map:7,count:1,description:'在斷崖谷擊敗斷崖狂刀'},...regionalQuestCatalog,...surveyQuestCatalog,...dailyQuestCatalog,...reputationQuests]);
const questRewards=Object.freeze({tideRoute:{exp:1100,silver:780,ore:18},tideSurvey:{exp:340,silver:130,ore:0},dailyTide:{exp:350,silver:330,ore:8},starPass:{exp:850,silver:650,ore:16},frostSurvey:{exp:180,silver:75,ore:0},moonSurvey:{exp:290,silver:100,ore:0},rep100:{exp:200,silver:300,ore:10},rep300:{exp:500,silver:700,ore:20},rep700:{exp:1000,silver:1500,ore:40},rep1500:{exp:2000,silver:3000,ore:80},dailyPine:{exp:120,silver:100,ore:3},dailyCliff:{exp:180,silver:150,ore:4},dailyElitePine:{exp:160,silver:130,ore:4},dailyEliteFrost:{exp:300,silver:240,ore:6},dailyBossCliff:{exp:250,silver:220,ore:6},dailyBossFrost:{exp:400,silver:350,ore:9},dailyBossMoon:{exp:550,silver:480,ore:12},pineRegion:{exp:350,silver:300,ore:10},cliffRegion:{exp:500,silver:450,ore:15},frostRegion:{exp:700,silver:600,ore:20},moonRegion:{exp:1000,silver:800,ore:25},patrol:{exp:45,silver:40,item:'青紋衣'},supplies:{exp:35,silver:30,item:'青紋靴'},training:{exp:90,silver:80,item:'玄鐵冠'},pine:{exp:180,silver:150,item:'赤松護腕'},cliff:{exp:350,silver:300,item:'斷崖戰衣'}});
let questStates={},questOpen=false,questNPC=null,questNotice='',questPage=0;
function restoreQuests(raw){const out={};for(const q of questCatalog){const a=raw?.[q.id];if(a&&Number.isInteger(a.progress)&&a.progress>=0)out[q.id]={progress:Math.min(q.count,a.progress),...(q.daily?{day:typeof a.day==='string'?a.day:''}:{}),bossDone:a.bossDone===true,claimed:a.claimed===true&&a.progress>=q.count}}const first=out[firstCommissionId], saved=raw?.[firstCommissionId];
 if(first?.claimed){
  first.rewardId=typeof saved.rewardId==='string'&&/^item-[1-9][0-9]*$/.test(saved.rewardId)?saved.rewardId:null;
  first.finished=saved.finished===true;
 }
 return out}
function questUnlocked(q){
 if(!q.requires)return true;
 const state=questStates[q.requires];
 return q.requiresClaimed?state?.claimed===true:Boolean(state);
}
function acceptQuest(id,npc){refreshDailyQuests();const q=questCatalog.find(q=>q.id===id&&q.npc===npc);if(!q||!questUnlocked(q)||Object.prototype.hasOwnProperty.call(questStates,id))return false;if(id===firstCommissionId&&(!firstCommissionEligible||!atFirstCommissionNpc(npc)))return false;
 questStates[id]={progress:q.kind==='reputation'?Math.min(q.count,bountyReputation):0,...(q.daily?{day:bountyDay()}: {})};
 if(!persistCurrentCharacter()){
  delete questStates[id];
  return false;
 }
 return true}
function questReady(q,a){if(q.kind==='reputation'&&a)a.progress=Math.min(q.count,bountyReputation);return !!a&&a.progress>=q.count&&(!q.boss||a.bossDone===true)&&(!q.checks||q.checks.every(id=>openedChests[id]===true))}
function questEvent(kind,target,region){refreshDailyQuests();for(const q of questCatalog){const a=questStates[q.id];if(!a||a.claimed||q.map!==region)continue;if(q.kind==='regional'&&kind==='kill'){if(q.boss===target)a.bossDone=true;if(Object.prototype.hasOwnProperty.call(monsterCatalog,target)&&monsterCatalog[target].rank!=='Boss')a.progress=Math.min(q.count,a.progress+1)}else if(q.kind===kind&&q.target===target)a.progress=Math.min(q.count,a.progress+1)}}
function questProgressLabel(q,a){
 if(q.kind==='survey')return '勘查 '+q.checks.filter(id=>openedChests[id]).length+'/'+q.checks.length;
 return a.progress+'/'+q.count+(q.boss?'｜Boss '+(a.bossDone?'1/1':'0/1'):'')+(q.checks?.length?'｜探索 '+q.checks.filter(id=>openedChests[id]).length+'/'+q.checks.length:'')
}
function questStatus(q){const a=questStates[q.id];return !a?'接取任務':q.id===firstCommissionId&&a.claimed&&!a.finished?'查看獎勵':a.claimed?'已完成':questReady(q,a)?(questNPC===q.npc?'領取獎勵':'返回交付'):questProgressLabel(q,a)}
function claimQuest(id,npc){
 if(id===firstCommissionId)return claimFirstCommission(npc);
 refreshDailyQuests();
 const q=questCatalog.find(q=>q.id===id&&q.npc===npc),a=questStates[id],reward=questRewards[id];
 if(!q||!a||!reward||a.claimed||!questReady(q,a))return '尚未達成或已領取';
 const previousId=nextItemId;
 const item=reward.item?createItem(reward.item):null;
 if(reward.item&&!item)return '背包已滿，請清出空間';
 const before={bountyReputation,sectContribution,silver,exp,level,statPoints,martialPoints,forgeOre,hp:p.hp,max:p.max,fxLength:fx.length,shake};
 questStates[id]={...a,claimed:true};
 if(q.daily)bountyReputation=Math.min(999999,bountyReputation+(q.target&&monsterCatalog[q.target]?.rank==='Boss'?20:q.target?10:5));
 if(id==='training'&&sectId)addContribution(20);
 addSilver(reward.silver);
 gainExp(reward.exp);
 const ore=Math.min(999-forgeOre,reward.ore||0);
 forgeOre+=ore;
 if(!persistCurrentCharacter()){
  questStates[id]=a;
  ({bountyReputation,sectContribution,silver,exp,level,statPoints,martialPoints,forgeOre,shake}=before);
  p.hp=before.hp;
  p.max=before.max;
  fx.length=before.fxLength;
  if(item)undoRewardItem(item,previousId);
  return '存檔失敗，請重讀或重試';
 }
 return '已領取：'+(reward.item?reward.item+'、':'')+reward.silver+'兩'+(ore?'、強化石 '+ore:'');
}
function undoRewardItem(id,previousId){
 inventory.pop();
 delete itemInstances[id];
 delete itemQuality[id];
 nextItemId=previousId;
}
function npcQuestMarker(id){refreshDailyQuests();const rows=questCatalog.filter(q=>q.npc===id&&questUnlocked(q)&&(q.id!==firstCommissionId||firstCommissionVisible()));return rows.some(q=>questReady(q,questStates[q.id])&&!questStates[q.id]?.claimed)?'可交付':rows.some(q=>!questStates[q.id])?'有任務':''}
function firstCommissionVisible(){
 const a=questStates[firstCommissionId];
 return firstCommissionEligible&&!a?.finished;
}
function atFirstCommissionNpc(npc){
 return npc===firstCommission.npc&&questOpen&&questNPC===npc&&mapId===3&&p.hp>0&&!gameOver;
}
function persistCurrentCharacter(){
 return window.gameHome?.persist()===true;
}
function claimFirstCommission(npc){
 const a=questStates[firstCommissionId];
 if(!firstCommissionEligible||!atFirstCommissionNpc(npc)||a?.claimed||!questReady(firstCommission,a))
  return '尚未達成或已領取';
 if(inventory.length>=BAG_CAPACITY)return '背包已滿，清出 1 格後可再領。';
 const name=a460BossWeapon(playerJob);
 if(itemData[name]?.type!==jobProfile().type)return '目前職業無法領取此獎勵';
 const previousId=nextItemId;
 const id=createItem(name,{tier:1,atk:0,def:0,special:null});
 if(!id)return '無法建立獎勵，請重試';
 questStates[firstCommissionId]={...a,claimed:true,rewardId:id,finished:false};
 if(!persistCurrentCharacter()){
  undoRewardItem(id,previousId);
  questStates[firstCommissionId]=a;
  return '存檔失敗，請重讀或重試';
 }
 return '已領取：'+name;
}
function drawCommissionWeaponIcon(type,x,y){
 ctx.save();
 ctx.translate(x,y);
 ctx.fillStyle='#20352e';
 ctx.fillRect(0,0,26,24);
 ctx.strokeStyle='#ffe4a6';
 ctx.lineWidth=2;
 ctx.beginPath();
 if(type==='弓'){
  ctx.moveTo(5,4);ctx.quadraticCurveTo(23,5,19,19);ctx.closePath();
  ctx.moveTo(6,18);ctx.lineTo(18,6);
 }else if(type==='長槍'){
  ctx.moveTo(5,20);ctx.lineTo(18,7);
  ctx.moveTo(15,8);ctx.lineTo(21,4);ctx.lineTo(19,11);
 }else{
  ctx.moveTo(5,20);ctx.lineTo(19,6);
  ctx.moveTo(7,13);ctx.lineTo(12,18);
  ctx.moveTo(9,13);ctx.lineTo(17,5);ctx.lineTo(21,4);ctx.lineTo(20,8);ctx.lineTo(12,16);
 }
 ctx.stroke();
 ctx.restore();
}
function openFirstCommissionReward(){
 const a=questStates[firstCommissionId];
 if(!a?.claimed||a.finished)return;
 const index=inventory.indexOf(a.rewardId);
 if(index<0){questNotice='獎勵已不在背包';return;}
 questOpen=false;
 bagOpen=true;
 combatMenuExpanded=true;
 bagTab='gear';
 bagPage=Math.floor(index/4);
 bagSelected=a.rewardId;
 pendingDiscard=null;
 bagNotice='比較並裝備'+baseName(a.rewardId);
 resetJoy();
}
function finishFirstCommission(equip=false){
 const a=questStates[firstCommissionId];
 if(!a?.claimed||a.finished)return false;
 const previous=equipped;
 if(equip){
  if(!inventory.includes(a.rewardId)||!canEquipWeapon(a.rewardId))return false;
  equipWeapon(a.rewardId);
 }
 questStates[firstCommissionId]={...a,finished:true};
 if(!persistCurrentCharacter()){
  questStates[firstCommissionId]=a;
  equipped=previous;
  bagNotice=questNotice='存檔失敗，請重讀或重試';
  return false;
 }
 questNotice='回秦遠的委託清單查看赤松除患';
 bagNotice=equip?'已裝備：'+baseName(a.rewardId)+'　› '+questNotice:questNotice;
 return true;
}
function firstCommissionNextMap(map=mapId){
 const a=questStates[firstCommissionId];
 if(!firstCommissionVisible()||a?.claimed)return null;
 if(!a)return map===2?3:null;
 if(map>=7&&map<=9)return map-1;
 const route=[3,2,4,5,6];
 const index=route.indexOf(map);
 return index<0?null:route[index+(a.progress>=firstCommission.count?-1:1)]??null;
}
function firstCommissionHint(){
 if(!firstCommissionVisible())return '';
 const a=questStates[firstCommissionId];
 let goal='';
 if(a?.claimed)goal=inventory.includes(a.rewardId)?'打開背包，比較並裝備'+baseName(a.rewardId):'獎勵已不在背包';
 else if(a)goal=a.progress>=3?'3/3，回竹林村找秦遠領獎':'赤松林狩獵 '+a.progress+'/3';
 else if(mapId===2)return '沿黑風山寨外圍西側入口返回竹林村';
 else if(mapId===3)return '找秦遠接取赤松試鋒';
 const next=firstCommissionNextMap();
 return goal+(next?'　› '+worldMaps[next].name:'');
}
function firstCommissionTrainingHint(){
 const active=questStates[firstCommissionId];
 if(!firstCommissionVisible()||level>=11||active?.progress>=firstCommission.count)return '';
 const recommended='赤松林建議 Lv.11–13｜';
 const next=[
  {id:'patrol',npc:'林伯',location:'山寨外圍'},
  {id:'training',npc:'周師傅',location:'黑風山道'}
 ].find(step=>!questStates[step.id]?.claimed);
 if(!next)return recommended+'可在黑風洞繼續磨練或前往赤松林';
 const patrol=questCatalog.find(q=>q.id==='patrol');
 const training=questCatalog.find(q=>q.id==='training');
 const patrolState=questStates.patrol,trainingState=questStates.training;
 if(mapId===3&&!patrolState&&!trainingState)
  return recommended+'出村前可先接林伯「山寨巡查」、周師傅「實戰磨練」';
 if(patrolState&&trainingState&&!patrolState.claimed&&!trainingState.claimed&&questReady(patrol,patrolState)){
  if(questReady(training,trainingState))return recommended+'可回竹林村，向林伯與周師傅一起交付';
  return recommended+'可先在黑風山道完成「實戰磨練」 '+trainingState.progress+'/'+training.count+'，再一起回報';
 }
 const quest=questCatalog.find(q=>q.id===next.id);
 const state=questStates[next.id];
 if(!state)return recommended+'可先找'+next.npc+'接「'+quest.title+'」';
 if(questReady(quest,state))return recommended+'可先回竹林村向'+next.npc+'交付「'+quest.title+'」';
 return recommended+'可先在'+next.location+'完成「'+quest.title+'」 '+state.progress+'/'+quest.count;
}
function openQuests(npc=null){questNPC=npc;questPage=0;questOpen=true;questNotice='';npcDialogue=null;resetJoy()}
function questLastPage(rows){return Math.max(0,Math.ceil(rows.length/3)-1)}
function questRows(){
 refreshDailyQuests();
 const rows=questCatalog.filter(q=>{
  if(!questUnlocked(q)||q.id===firstCommissionId&&!firstCommissionVisible())return false;
  return questNPC?q.npc===questNPC:Object.prototype.hasOwnProperty.call(questStates,q.id);
 });
 questPage=Math.min(questPage,questLastPage(rows));
 return rows;
}
function nextRegionalCommission(quest){
 if(questNPC!==quest.npc||!questStates[quest.id]?.claimed)return null;
 const index=regionalQuestCatalog.indexOf(quest);
 if(index<0)return null;
 const next=regionalQuestCatalog[index+1];
 return next?.npc===questNPC&&!questStates[next.id]?.claimed?next:null;
}
function questTap(q){
 if(q.x>=900&&q.x<=1030&&q.y>=110&&q.y<=170){questOpen=false;resetJoy();return}
 const rows=questRows();
 if(q.y>=510&&q.y<=560){
  if(q.x>=700&&q.x<=800)questPage=Math.max(0,questPage-1);
  if(q.x>=850&&q.x<=1000)questPage=Math.min(questLastPage(rows),questPage+1);
  return;
 }
 const i=Math.floor((q.y-195)/100);
 const a=rows[questPage*3+i];
 if(!a||q.x<280||q.x>1000||q.y<195||((q.y-195)%100)>=90||i<0||i>=3)return;
 if(a.id===firstCommissionId&&questStates[a.id]?.claimed){
  if(q.x>=785&&(q.y-195)%100>=49)finishFirstCommission();
  else if(q.x>=785)openFirstCommissionReward();
 }else if(q.x>=785&&nextRegionalCommission(a)){
  const next=nextRegionalCommission(a);
  questPage=Math.floor(rows.indexOf(next)/3);
  questNotice=next.title+'｜'+worldMapLevels[next.map];
 }else if(q.x>=785&&canOpenQuestRoute(a)){
  trackedQuestId=a.id;
  mapQuestReturn={npc:questNPC,page:questPage};
  questOpen=false;
  worldMapOpen=true;
  resetJoy();
 }else if(questNPC){
  questNotice=questStates[a.id]?claimQuest(a.id,questNPC):acceptQuest(a.id,questNPC)?'已接取任務':a.id===firstCommissionId?'無法接取，請確認存檔':'無法接取';
 }
}
function questMapDestination(q){
 const state=questStates[q.id];
 if(!state||state.claimed)return null;
 return questReady(q,state)?(villageNPCs.find(n=>n.id===q.npc)?.map||3):q.map||null;
}
function canOpenQuestRoute(q){
 const destination=questMapDestination(q);
 const atTurnIn=questNPC===q.npc&&questReady(q,questStates[q.id]);
 return Boolean(destination&&(!questNPC||destination!==3)&&(!atTurnIn||destination!==mapId));
}
function questTrackerLocation(q){
 const state=questStates[q.id];
 if(!state||state.claimed)return '';
 const isReady=questReady(q,state);
 const npc=villageNPCs.find(n=>n.id===q.npc);
 if(isReady)return npc?worldMaps[npc.map||3].name+'・'+npc.name:'';
 if(q.map)return worldMaps[q.map]?.name||'';
 return npc?'委託人・'+npc.name:'';
}
function drawQuests(){
 const rows=questRows();
 ctx.save();
 ctx.fillStyle='#000b';
 ctx.fillRect(0,0,W,H);
 hudPanel(250,110,780,460,true);
 ctx.textAlign='left';
 ctx.fillStyle='#fff1d6';
 ctx.font='bold 25px sans-serif';
 ctx.fillText(questNPC?'委託任務':'任務追蹤',280,155);
 ctx.fillText('關閉 ×',910,155);
 ctx.font='17px sans-serif';
 ctx.fillText(bountyRank()+'｜聲望 '+bountyReputation,530,155,360);
 rows.slice(questPage*3,questPage*3+3).forEach((q,i)=>{
  const y=195+i*100;
  const first=q.id===firstCommissionId;
  const awaitingGear=first&&questStates[q.id]?.claimed;
  const canRoute=canOpenQuestRoute(q);
  const tracking=q.id===trackedQuestId&&canRoute;
  hudPanel(280,y,720,90,Boolean(tracking));
  // Drawing a panel sets the fill color to its background. Reset it for each text group.
  ctx.fillStyle='#fff8e9';
  ctx.font='bold 22px sans-serif';
  ctx.fillText(q.title+(tracking?'｜導引中':''),300,y+28,470);
  ctx.font='19px sans-serif';
  ctx.fillText(awaitingGear?firstCommissionHint():q.description,300,y+51,470);
  const reward=questRewards[q.id];
  ctx.fillStyle='#f4ddb0';
  ctx.font='16px sans-serif';
  ctx.fillText(first?'獎勵：良品 '+a460BossWeapon(playerJob):'獎勵：經驗 '+reward.exp+'｜銀兩 '+reward.silver+'｜'+(reward.item||'強化石 '+reward.ore),300,y+76,480);
  if(awaitingGear){
   hudPanel(785,y+12,205,34,false);
   hudPanel(785,y+49,205,34,false);
   ctx.fillStyle='#fff1d6';
   ctx.font='bold 18px sans-serif';
   ctx.fillText('查看獎勵',795,y+35,185);
   ctx.fillText('保留目前武器',795,y+72,185);
  }else{
   hudPanel(785,y+12,205,64,false);
   ctx.fillStyle='#fff1d6';
   ctx.font='18px sans-serif';
   const next=nextRegionalCommission(q);
   const status=next?'下一區委託 ›':questStatus(q);
   const location=next?next.title:questNPC&&!canRoute?'':questTrackerLocation(q);
   ctx.fillText(status,795,y+(location?40:49),185);
   if(location){
    ctx.fillStyle='#f4ddb0';
    ctx.font='16px sans-serif';
    ctx.fillText(location+(canRoute?' ›':''),795,y+64,185);
   }
  }
 });
 ctx.fillStyle='#fff1d6';
 ctx.font='18px sans-serif';
 const canOpenRoute=rows.slice(questPage*3,questPage*3+3).some(canOpenQuestRoute);
 ctx.fillText(questNotice||(!rows.length?'尚未接取任務':canOpenRoute?'點右欄查看步行路線':'目標達成後等待交付'),280,540,400);
 if(!rows.length&&!questNPC){
  ctx.fillStyle='#f4ddb0';
  ctx.fillText('前往竹林村，與有任務標記的人物交談。',300,230,670);
 }
 if(rows.length>3){
  ctx.fillText('上一頁',700,540);
  ctx.fillText('下一頁',900,540);
 }
 const trainingHint=rows.some(q=>q.id===firstCommissionId)?firstCommissionTrainingHint():'';
 if(trainingHint){
  ctx.font='16px sans-serif';
  ctx.fillText(trainingHint,280,560,690);
 }
 ctx.restore();
}
let npcDialogue=null,silver=0,shopOpen=false,shopMode='buy',shopPage=0,shopNotice='',shopPending=null;
function safeSilver(n){return Number.isSafeInteger(n)&&n>=0?Math.min(n,999999999):0}
function addSilver(n){silver=safeSilver(Math.min(999999999,silver+n))}
function shopPrice(name){if(Object.hasOwn(potionCatalog,name))return potionCatalog[name].price;const d=itemData[name];return d?40*(d.tier+1)**2:0}
const potionCatalog=Object.freeze({'金創藥':{heal:30,price:15},'回春丹':{heal:75,price:35}});
let potions={'金創藥':3,'回春丹':0},potionCD=0;
function restorePotions(raw){return Object.fromEntries(Object.keys(potionCatalog).map(n=>[n,Number.isSafeInteger(raw?.[n])&&raw[n]>=0?Math.min(99,raw[n]):0]))}
function buyPotion(name,quantity=1){
 if(!Object.hasOwn(potionCatalog,name)||![1,3].includes(quantity))return '商品不存在';
 const cost=potionCatalog[name].price*quantity;
 if(potions[name]+quantity>99)return '已達攜帶上限';
 if(silver<cost)return '銀兩不足';
 silver-=cost;
 potions[name]+=quantity;
 return '購買成功';
}
function potionBlockReason(name){
  if(!Object.hasOwn(potionCatalog,name)||gameOver||win||p.hp<=0)return '目前無法使用';
  if(!potions[name])return '藥品已用完';
  if(p.hp>=p.max)return '生命值已滿';
  if(potionCD>0)return '冷卻 '+potionCD.toFixed(1)+' 秒';
  return '';
}
function usePotion(name){
  if(potionBlockReason(name))return false;
  const heal=Math.min(p.max-p.hp,potionCatalog[name].heal);
  potions[name]--;
  p.hp+=heal;
  potionCD=3;
  fx.push({x:p.x,y:p.y-80,t:.8,max:.8,message:'恢復生命 +'+heal});
  return true;
}
function potionQuickTap(q){if(q.y<105||q.y>155)return false;const names=Object.keys(potionCatalog),i=q.x>=1030&&q.x<=1140?0:q.x>1140&&q.x<=1250?1:-1;if(i<0)return false;usePotion(names[i]);return true}
function drawPotionQuick(){
  if(win||gameOver||bagOpen||statsOpen||martialOpen||worldMapOpen||npcDialogue||shopOpen||questOpen||sectOpen)return;
  ctx.save();
  ctx.textAlign='center';
  Object.keys(potionCatalog).forEach((n,i)=>{
    const x=1030+i*110,reason=potionBlockReason(n);
    hudPanel(x,105,108,50,false);
    ctx.fillStyle=reason?'#d0c3a4':'#fff1cf';
    ctx.font='bold 16px sans-serif';
    ctx.fillText(n+' ×'+potions[n],x+54,125,100);
    ctx.font='14px sans-serif';
    ctx.fillText(reason||'回血 '+potionCatalog[n].heal,x+54,145,100);
  });
  ctx.restore();
}
function shopStock(){return [...Object.keys(potionCatalog),...Object.keys(itemData).filter(n=>itemData[n].tier===0&&(itemData[n].slot||itemData[n].type===jobProfile().type))]}
function shopSellPrice(id){return Math.floor(shopPrice(baseName(id))/4)+qualityOf(id).atk+qualityOf(id).def}
function canSell(id){return inventory.includes(id)&&!!itemDef(id)&&id!==equipped&&!Object.values(gear).includes(id)}
function buyShop(name,quantity){if(Object.hasOwn(potionCatalog,name))return buyPotion(name,quantity);const cost=shopPrice(name);if(!shopStock().includes(name)||!cost)return '商品不存在';if(silver<cost)return '銀兩不足';if(!createItem(name))return '背包已滿';silver-=cost;return '購買成功'}
function sellShop(id){if(!canSell(id))return '無法出售已裝備或不存在的物品';const value=shopSellPrice(id);discardItem(id);addSilver(value);return '出售成功'}
function salvageYield(id){return itemDef(id)?.tier>=1?itemDef(id).tier+Math.floor(enhanceLevel(id)/2):0}
function salvageItem(id){if(!canSell(id)||!salvageYield(id))return '無法分解此裝備';const n=salvageYield(id);if(forgeOre+n>999)return '強化石容量不足';discardItem(id);forgeOre+=n;return '分解成功：強化石 +'+n}
function reforgeCost(id){const t=itemDef(id)?.tier||0;return {ore:t,silver:t*80}}
function reforgeItem(id,random=Math.random){if(!inventory.includes(id)||!itemDef(id)||itemDef(id).tier<2)return '需要精品以上裝備';const cost=reforgeCost(id);if(forgeOre<cost.ore)return '強化石不足';if(silver<cost.silver)return '銀兩不足';const q=qualityOf(id),keys=Object.keys(specialLabels),key=keys[Math.floor(random()*keys.length)],value=1+Math.floor(random()*q.tier*2);forgeOre-=cost.ore;silver-=cost.silver;itemQuality[id]={...q,special:{key,value}};return '重鑄成功：'+specialText(id)}
function shopRows(){if(shopMode==='salvage')return inventory.filter(id=>canSell(id)&&salvageYield(id)>0);if(shopMode==='reforge')return inventory.filter(id=>itemDef(id)?.tier>=2);return shopMode==='forge'?inventory.filter(id=>!!itemDef(id)):shopMode==='buy'?shopStock():inventory.filter(canSell)}
function closeShop(){shopOpen=false;shopPending=null;resetJoy()}
function openShop(){npcDialogue=null;shopOpen=true;shopMode='buy';shopPage=0;shopPending=null;shopNotice='';resetJoy()}
const shopActions={buy:buyShop,sell:sellShop,forge:enhanceItem,salvage:salvageItem,reforge:reforgeItem};
function commitShopTrade(mode,id,quantity=1){
 const before={silver,forgeOre,potions:{...potions},inventory:[...inventory],equipped,gear:{...gear},
  itemInstances:{...itemInstances},itemQuality:{...itemQuality},enhancement:{...enhancement},nextItemId,
  bagSelected,bagPage,bagNotice};
 const notice=mode==='buy'?buyShop(id,quantity):shopActions[mode](id);
 if(silver===before.silver&&forgeOre===before.forgeOre&&inventory.length===before.inventory.length)return notice;
 if(persistCurrentCharacter())return notice;
 ({silver,forgeOre,potions,inventory,equipped,gear,itemInstances,itemQuality,enhancement,nextItemId,
  bagSelected,bagPage,bagNotice}=before);
 return '存檔失敗，交易已撤回';
}
function shopTap(q){
 if(q.x>=920&&q.x<=1030&&q.y>=110&&q.y<=165){closeShop();return}
 if(q.y>=175&&q.y<=220){
  const mode=Object.keys(shopActions)[Math.floor((q.x-280)/145)];
  if(mode){shopMode=mode;shopPage=0;shopPending=null;shopNotice=''}
  return;
 }
 if(q.y>=530&&q.y<=580){
  const lastPage=()=>Math.max(0,Math.ceil(shopRows().length/4)-1);
  if(shopPending){
   const buyingMedicine=shopMode==='buy'&&Object.hasOwn(potionCatalog,shopPending);
   if(q.x>=570&&q.x<=710)shopPending=null;
   else if(q.x>=760&&q.x<=(buyingMedicine?1000:950)){
    const buyThree=buyingMedicine&&q.x>=890;
    shopNotice=commitShopTrade(shopMode,shopPending,buyThree?3:1);
    shopPending=null;
    shopPage=Math.min(shopPage,lastPage());
   }
  }else if(q.x>=280&&q.x<=400)shopPage=Math.max(0,shopPage-1);
  else if(q.x>=410&&q.x<=530)shopPage=Math.min(lastPage(),shopPage+1);
  return;
 }
 if(shopPending)return;
 const i=Math.floor((q.y-235)/66);
 if(i>=0&&i<4&&q.x>=280&&q.x<=1000)shopPending=shopRows()[shopPage*4+i]||null;
}
function drawShop(){
  ctx.save();
  ctx.fillStyle='#000b';
  ctx.fillRect(0,0,W,H);
  hudPanel(250,105,780,490,true);
  ctx.textAlign='left';
  ctx.fillStyle='#f4ddb0';
  ctx.font='bold 24px sans-serif';
  ctx.fillText('沈掌櫃｜銀兩 '+silver+'｜強化石 '+forgeOre,280,145);
  ctx.fillText('關閉 ×',920,145);
  for(const [x,mode,label] of [[280,'buy','購買'],[425,'sell','出售'],[570,'forge','強化'],[715,'salvage','分解'],[860,'reforge','重鑄']]){
    hudPanel(x,175,140,45,shopMode===mode);
    ctx.fillStyle='#fff1cf';
    ctx.fillText(label,x+40,205);
  }
  const rows=shopRows();
  rows.slice(shopPage*4,shopPage*4+4).forEach((id,i)=>{
    const y=235+i*66;
    const potion=shopMode==='buy'&&Object.hasOwn(potionCatalog,id)?potionCatalog[id]:null;
    hudPanel(280,y,720,58,shopPending===id);
    ctx.fillStyle='#fff1cf';
    ctx.font='20px sans-serif';
    ctx.fillText(enhancedName(id),300,y+35,230);
    if(potion){
      ctx.fillText('回血 '+potion.heal+'｜持有 '+potions[id],540,y+35,230);
    }
    const terms=shopMode==='salvage'?'獲得 '+salvageYield(id)+' 石'
      :shopMode==='reforge'?reforgeCost(id).ore+'石 / '+reforgeCost(id).silver+'兩'
      :shopMode==='forge'?(enhanceLevel(id)>=10?'已滿級':forgeCost(id).ore+'石 / '+forgeCost(id).silver+'兩 / '+enhanceChance(id)+'%')
      :(shopMode==='buy'?shopPrice(id):shopSellPrice(id))+' 兩';
    ctx.fillText(terms,780,y+35,210);
  });
  ctx.font='18px sans-serif';
  if(shopPending){
    const action=shopMode==='salvage'?'永久分解：'
      :shopMode==='reforge'?'替換詞條（'+specialText(shopPending)+'）：'
      :shopMode==='forge'?'安定 +'+enhanceSafe(shopPending)+'｜成功 '+enhanceChance(shopPending)+'%｜'+(enhanceChance(shopPending)<100?'失敗永久損毀：':'安全強化：')
      :'確認交易：';
    const price=shopMode==='buy'?'｜'+shopPrice(shopPending)+' 兩':'';
    ctx.fillText(action+baseName(shopPending)+price,280,520,720);
    ctx.fillText('取消',600,560);
    if(shopMode==='buy'&&Object.hasOwn(potionCatalog,shopPending)){
      ctx.fillText('買 1 個',780,560);
      ctx.fillText('買 3 個 '+shopPrice(shopPending)*3+' 兩',890,560,100);
    }else{
      ctx.fillText(shopMode==='salvage'?'確認分解':shopMode==='reforge'?'確認重鑄':'確認交易',800,560);
    }
  }else{
    ctx.fillText(shopNotice,280,520);
    ctx.fillText('上一頁',290,560);
    ctx.fillText('下一頁',420,560);
    ctx.fillText((shopPage+1)+' / '+Math.max(1,Math.ceil(rows.length/4)),560,560);
  }
  ctx.restore();
}
function nearbyNPC(id,player){if(challengeRun)return null;return villageNPCs.filter(n=>(n.map||3)===id&&Math.hypot(n.x-player.x,n.y-player.y)<=110).sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y))[0]||null}
function npcAt(id,player,q){if(challengeRun)return null;return villageNPCs.find(n=>(n.map||3)===id&&Math.abs(q.x-n.x)<=42&&q.y>=n.y-85&&q.y<=n.y+35&&Math.hypot(n.x-player.x,n.y-player.y)<=110)||null}
function openNPC(n){if(!n)return false;npcDialogue={id:n.id,index:0};resetJoy();return true}
function advanceNPC(){if(!npcDialogue)return;const n=villageNPCs.find(n=>n.id===npcDialogue.id);if(!n||++npcDialogue.index>=n.lines.length){if(n?.id==='merchant')openShop();else if(n?.id==='mentor')openSect();else if(n?.id==='elder'||n?.id==='traveler'||n?.id==='ferryman')openQuests(n.id);else npcDialogue=null;}resetJoy()}
function drawVillageNPCs(){if(challengeRun)return;ctx.save();ctx.textAlign='center';for(const n of villageNPCs){if((n.map||3)!==mapId)continue;ctx.fillStyle='#0004';ctx.beginPath();ctx.ellipse(n.x,n.y+26,23,9,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=n.color;ctx.fillRect(n.x-16,n.y-20,32,45);ctx.fillStyle='#d8b995';ctx.beginPath();ctx.arc(n.x,n.y-31,13,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff1cf';ctx.font='bold 18px sans-serif';ctx.fillText(n.name,n.x,n.y-66);ctx.font='14px sans-serif';ctx.fillText(n.role,n.x,n.y-48);let marker='';try{marker=npcQuestMarker(n.id)}catch(error){if(!drawVillageNPCs.markerError){drawVillageNPCs.markerError=true;console.error('Village quest marker',error)}}if(marker){ctx.fillStyle='#ffdf76';ctx.fillText(marker,n.x,n.y-88)}}const n=nearbyNPC(mapId,p);if(n){hudPanel(535,540,210,54,true);ctx.fillStyle='#fff1cf';ctx.font='bold 20px sans-serif';ctx.fillText('交談：'+n.name,640,574)}ctx.restore()}
function drawNPCDialogue(){const n=villageNPCs.find(n=>n.id===npcDialogue?.id);if(!n)return;ctx.save();ctx.fillStyle='#000a';ctx.fillRect(0,0,W,H);hudPanel(240,240,800,280,true);ctx.textAlign='left';ctx.fillStyle='#f4ddb0';ctx.font='bold 26px sans-serif';ctx.fillText(n.name+'｜'+n.role,275,285);ctx.fillText('關閉 ×',910,285);ctx.fillStyle='#fff';ctx.font='22px sans-serif';ctx.fillText(n.lines[npcDialogue.index],275,360,730);hudPanel(805,430,195,60,false);ctx.fillStyle='#fff1d6';ctx.textAlign='center';ctx.fillText(npcDialogue.index+1<n.lines.length?'繼續對話':n.id==='merchant'?'開啟商店':n.id==='mentor'?'拜師學藝':'查看任務',902,468);ctx.restore()}
let worldMapOpen=false,trackedQuestId=null,mapQuestReturn=null;
const worldMapOrder=[1,3,2,4,5,6,7,8,9,10,11];
const worldMapLevels={1:'Lv.1–5',2:'Lv.4–5',3:'安全區',4:'Lv.6–8',5:'Lv.8–12',6:'Lv.11–13',7:'Lv.14–18',8:'Lv.18–21',9:'Lv.22–25',10:'Lv.23–28',11:'Lv.27–32'};
function worldMapRows(id){return worldMapOrder.map(key=>({key,name:worldMaps[key].name,level:worldMapLevels[key],current:key===id,adjacent:!!worldMaps[id]?.portals?.some(a=>a.to===key)}))}
function nextQuestPortal(from,destination){
 if(from===destination)return null;
 const visited=new Set([from]);
 const pending=[{area:from,first:null}];
 for(const {area,first} of pending){
  for(const portal of worldMaps[area]?.portals||[]){
   if(visited.has(portal.to)||!portalUnlocked(portal))continue;
   if(portal.to===destination)return first??portal.to;
   visited.add(portal.to);
   pending.push({area:portal.to,first:first??portal.to});
  }
 }
 return null;
}
function activeQuestRoute(){
 if(!trackedQuestId)return null;
 const quest=questCatalog.find(q=>q.id===trackedQuestId);
 const state=quest&&questStates[quest.id];
 const destination=state&&(!quest.daily||state.day===bountyDay())?questMapDestination(quest):null;
 if(!destination){
  trackedQuestId=null;
  return null;
 }
 return {quest,destination,next:nextQuestPortal(mapId,destination),progress:questProgressLabel(quest,state)};
}
function questRouteHint(route){
 const {quest,destination,next,progress}=route;
 if(questReady(quest,questStates[quest.id])){
  return quest.title+'｜可回報 › '+(next?worldMaps[next].name:questTrackerLocation(quest));
 }
 return quest.title+' '+progress+(next?' › '+worldMaps[next].name:'');
}
function questRemainingObjectives(quest){
 const state=questStates[quest.id];
 const clues=[];
 if(quest.boss&&!state?.bossDone)clues.push('擊敗'+monsterCatalog[quest.boss].name);
 for(const id of quest.checks||[]){
  if(openedChests[id])continue;
  const objective=chestCatalog.find(entry=>entry.id===id);
  if(!objective)continue;
  if(objective.survey){clues.push('勘查'+objective.story);continue;}
  if(!objective.story){clues.push('開啟隱藏寶箱');continue;}
  const target=objective.minLevel;
  const gate=target&&level<target?'（Lv.'+target+'｜差 '+experienceToLevel(target)+' EXP）':'';
  clues.push('參悟'+objective.story+gate);
 }
 return clues.join('、');
}
function relatedDailyHints(quest){
 if(!regionalQuestCatalog.includes(quest))return [];
 const day=bountyDay();
 return dailyQuestCatalog.filter(daily=>daily.map===quest.map).flatMap(daily=>{
  const state=questStates[daily.id];
  const current=state?.day===day?state:null;
  if(current?.claimed)return [];
  const status=!current?'找'+villageNPCs.find(n=>n.id===daily.npc).name+'接取':questReady(daily,current)?'可回報':questProgressLabel(daily,current);
  return [daily.title+'　'+status+'｜'+questRewards[daily.id].exp+' EXP'];
 });
}
function drawWorldMap(route){
 const {quest,destination,next}=route||{next:firstCommissionNextMap()};
 const extraHint=destination===3?'':route?questRemainingObjectives(quest):firstCommissionTrainingHint();
 const companion=route&&surveyQuestCatalog.find(q=>q.requires===quest.id&&!questStates[q.id]?.claimed);
 const hints=route?relatedDailyHints(quest):[];
 if(companion){
  const state=questStates[companion.id];
  const status=!state?'找'+villageNPCs.find(n=>n.id===companion.npc).name+'接取':questReady(companion,state)?'可回報':questProgressLabel(companion,state);
  hints.push(companion.title+'　'+status+'｜'+questRewards[companion.id].exp+' EXP');
 }
 const freeSlots=BAG_CAPACITY-inventory.length;
 if(quest?.map>=8&&freeSlots<=5)hints.push('背包剩 '+freeSlots+' 格｜回村找沈掌櫃出售未裝備物品');
 const hintY=extraHint?614:600;
 ctx.save();ctx.fillStyle='#000b';ctx.fillRect(0,0,W,H);
 const panelBottom=hints.length?hintY+22*(hints.length-1)+16:extraHint?602:590;
 hudPanel(280,120,720,panelBottom-120,true);
 ctx.textAlign='left';ctx.fillStyle='#f4ddb0';ctx.font='bold 28px sans-serif';ctx.fillText('江湖地圖',310,160);
 ctx.font='bold 20px sans-serif';ctx.fillText(mapQuestReturn?.npc?'返回委託':'任務追蹤',700,160);ctx.fillText('關閉 ×',900,160);
 if(route){
  ctx.font='bold 16px sans-serif';
  ctx.fillText('取消導引',803,160);
 }
 worldMapRows(mapId).forEach((row,i)=>{
  const y=180+i*33;
  ctx.fillStyle=row.current?'#355f52':row.key===next||row.key===destination?'#485846':'#29343d';
  ctx.fillRect(310,y,660,30);
  ctx.fillStyle='#fff1cf';ctx.font='bold 22px sans-serif';ctx.fillText(row.name,330,y+27);
  ctx.font='18px sans-serif';ctx.fillText(row.level,590,y+27);
  const status=row.key===11&&!questStates.starPass?.claimed?'回報落星隘巡關':row.key===10&&!questStates.moonRegion?.claimed?'回報玄月秘聞':row.current?(row.key===destination?'已在目的地':'目前位置'):
   row.key===next?(row.key===destination?'› 步行至目的地':'› 任務下一站'):
   row.key===destination?'任務目的地':row.adjacent?'相鄰區域':'';
  ctx.fillText(status,810,y+27,150);
 });
 ctx.font='16px sans-serif';
 const routeNote=destination
  ? quest.title+'｜'+(destination===3?'可回報':route.progress)+'｜'+questTrackerLocation(quest)+(next?' › '+worldMaps[next].name:'')
  : firstCommissionHint()||'請步行至地圖入口，地圖僅供查閱。';
 ctx.fillText(routeNote,310,extraHint?563:570,640);
 if(extraHint){
  ctx.fillStyle='#f4ddb0';
  ctx.fillText(extraHint,310,586,660);
 }
 if(hints.length){
  ctx.fillStyle='#c2dece';
  hints.forEach((hint,i)=>ctx.fillText(hint,310,hintY+i*22,660));
 }
 ctx.restore();
}
function tapWorldMap(point){
 if(point.y<120||point.y>175)return;
 if(point.x>=690&&point.x<=790){
  const previous=mapQuestReturn;
  worldMapOpen=false;
  mapQuestReturn=null;
  openQuests(previous?.npc);
  if(previous){questPage=previous.page;questRows()}
 }else if(point.x>=800&&point.x<880){
  trackedQuestId=null;
 }else if(point.x>=880&&point.x<=1000){
  worldMapOpen=false;
  mapQuestReturn=null;
  resetJoy();
 }
}
const combatMenuIcons=[
  {id:'quest',x:740,label:'任務'},
  {id:'map',x:834,label:'地圖'},
  {id:'character',x:928,label:'返回角色'},
  {id:'martial',x:1022,label:'武學'},
  {id:'bag',x:1116,label:'背包'}
];
const playerHudBounds={x:20,y:20,w:350,h:108};
let combatMenuExpanded=false;
const combatMenuToggleX=1210;
const combatMenuY=57;
const combatMenuTapWidth=90;
const combatMenuTapHeight=84;
function togglePlayerStatus(point){
  const {x,y,w,h}=playerHudBounds;
  if(gameOver||point.x<x||point.x>x+w||point.y<y||point.y>y+h)return false;
  worldMapOpen=false;statsOpen=!statsOpen;
  martialOpen=bagOpen=false;
  resetJoy();
  return true;
}
function toggleCombatMenu(point){
  if(gameOver||Math.abs(point.y-combatMenuY)>combatMenuTapHeight/2)return false;
  if(Math.abs(point.x-combatMenuToggleX)<=combatMenuTapWidth/2){
    combatMenuExpanded=!combatMenuExpanded;
    if(!combatMenuExpanded){
      worldMapOpen=martialOpen=bagOpen=false;
      resetJoy();
    }
    return true;
  }
  if(!combatMenuExpanded)return false;
  const menu=combatMenuIcons.find(({x})=>Math.abs(point.x-x)<=combatMenuTapWidth/2);
  if(!menu)return false;
  if(menu.id==='character'){
    window.gameHome?.requestReturnToSelection?.();
    resetJoy();
    return true;
  }
  if(menu.id==='quest'){
    worldMapOpen=statsOpen=martialOpen=bagOpen=false;
    openQuests();
    return true;
  }
  mapQuestReturn=null;
  worldMapOpen=menu.id==='map'&&!worldMapOpen;
  martialOpen=menu.id==='martial'&&!martialOpen;
  statsOpen=false;
  bagOpen=menu.id==='bag'&&!bagOpen;
  if(menu.id==='bag'){
    bagNotice='';bagSelected=null;pendingDiscard=null;
    if(bagOpen&&questStates[firstCommissionId]?.claimed&&!questStates[firstCommissionId].finished)
      openFirstCommissionReward();
  }
  if(martialOpen){martialNotice='';if(martialTab!=='light')martialTab=jobProfile().tab;}
  resetJoy();
  return true;
}
c.addEventListener('touchstart',e=>{e.preventDefault();for(const t of e.changedTouches){let q=pos(t);if(offlineTouch(q)||huntTouch(q)||challengeTouch(q))continue;if(win){if(q.x>=480&&q.x<=800&&q.y>=500&&q.y<=610)enterMap2();continue}if(sectOpen){sectTap(q);continue}if(questOpen){questTap(q);continue}if(shopOpen){shopTap(q);continue}if(npcDialogue){if(q.x>=900&&q.x<=1040&&q.y>=240&&q.y<=300){npcDialogue=null;resetJoy()}else if(q.x>=805&&q.x<=1000&&q.y>=430&&q.y<=490)advanceNPC();continue}if(worldMapOpen){tapWorldMap(q);continue}if(togglePlayerStatus(q)||toggleCombatMenu(q))continue;if(!bagOpen&&!statsOpen&&!martialOpen&&!gameOver&&(potionQuickTap(q)||chestTap(q)))continue;if(!martialOpen&&!statsOpen&&!bagOpen&&!gameOver){const n=npcAt(mapId,p,q)||(q.x>=535&&q.x<=745&&q.y>=540&&q.y<=594?nearbyNPC(mapId,p):null);if(openNPC(n))continue}if(martialOpen){if(martialTab===jobProfile().tab&&realmTraining.scroll&&q.x>=790&&q.x<=883&&q.y>=552&&q.y<=582){martialNotice=learnRealmManual();continue}if(q.y>=112&&q.y<=160){if(q.x>=650&&q.x<=760)martialTab=jobProfile().tab;else if(q.x>=775&&q.x<=885)martialTab='light';continue}if(martialTab==='light'){if(q.y>=240&&q.y<=290){if(q.x>=730&&q.x<=805)learnWater();else if(q.x>=650&&q.x<=720)toggleWater()}else if(q.y>=330&&q.y<=380){if(q.x>=730&&q.x<=805)learnWolf();else if(q.x>=650&&q.x<=720)toggleWolf()}continue}if(martialTab!==jobProfile().tab)continue;if(martialTab==='spear'?q.y>=369&&q.y<=419:q.y>=420&&q.y<=470){if(q.x>=650&&q.x<=720){toggleSecondary();continue}if(q.x>=730&&q.x<=805&&!isLearnedMartial(secondaryConfig().key)){learnSecondary();continue}}const growthRow=growthRows(martialTab).find(([y,key])=>isLearnedMartial(key)&&q.y>=y+5&&q.y<=y+55);if(growthRow){const key=growthRow[1];if(q.x>=730&&q.x<=805){breakthroughMartial(key);continue}}if(martialTab==='spear'){if(q.y>=297&&q.y<=347){if(q.x>=730&&q.x<=805)learnSweep();else if(q.x>=650&&q.x<=720&&spearPath.sweep)equippedSpear='sweep'}continue}if(martialTab==='bow'){if(q.y>=330&&q.y<=380){if(q.x>=730&&q.x<=805)learnRapid();else if(q.x>=650&&q.x<=720&&bowPath.rapid)equippedBow='rapid'}continue}if(q.y>=240&&q.y<=290){if(q.x>=650&&q.x<=720)equipSword('yude')}else if(q.y>=330&&q.y<=380){if(q.x>=730&&q.x<=805)addSwordSkill('peidao');else if(q.x>=650&&q.x<=720)equipSword('peidao')}continue}if(statsOpen){
  if(q.x>=520&&q.x<=595){
    const row=statRows.findIndex((_,i)=>q.y>=296+i*61&&q.y<=342+i*61);
    if(row>=0)addStat(statRows[row][1]);
  }
  if(q.x>=910&&q.x<=1030&&q.y>=220&&q.y<=306){
    statsOpen=false;bagOpen=true;bagNotice='';
  }
  continue;
}if(bagOpen){if(!pendingDiscard){const tab=bagTabAt(q);if(tab){bagTab=tab;bagSelected=null;bagNotice='';continue}if(bagTab!=='gear'){supplyTap(q);continue}}if(pendingDiscard){if(q.y>=540&&q.y<=580&&q.x>=650&&q.x<=850)confirmDiscard();else{pendingDiscard=null;bagNotice='已取消丟棄'}continue}if(q.x>=925&&q.x<=1230&&q.y>=450&&q.y<=498){const a=compareGear(bagSelected);const first=questStates[firstCommissionId];if(first?.claimed&&!first.finished&&bagSelected===first.rewardId&&a?.compatible)finishFirstCommission(true);else if(a?.compatible&&(!a.active||itemDef(bagSelected).slot))equipItem(bagSelected);continue}if(q.y>=235&&q.y<268){bagSelected=null;if(q.x>=550&&q.x<=730)sortBag();if(q.x>=425&&q.x<525)bagPage=Math.max(0,bagPage-1);if(q.x>=755&&q.x<=855)bagPage=Math.min(Math.max(0,Math.ceil(inventory.length/4)-1),bagPage+1)}else if(q.x>=425&&q.x<=855&&q.y>=270&&q.y<518){let i=Math.floor((q.y-270)/62);if((q.y-270)%62<52&&bagItems()[i]){if(q.x>=805)requestDiscard(bagItems()[i]);else {bagSelected=bagItems()[i];bagNotice='請查看右側能力比較'}}}continue}if(gameOver){if(q.x>=480&&q.x<=800&&q.y>=500&&q.y<=610)retry();continue}if(q.x<430&&q.y>360&&joy.id===null){joy.id=t.identifier;joy.x=q.x;joy.y=q.y;updateJoy()}else for(const b of buttons)if(hitBtn(q,b)){if(b.type==='atk')attack();if(b.type==='dodge')dodge();if(b.type==='skill')skill();if(b.type==='secondary')castSecondary()}}},{passive:false});c.addEventListener('touchmove',e=>{e.preventDefault();for(const t of e.changedTouches)if(t.identifier===joy.id){let q=pos(t);joy.x=q.x;joy.y=q.y;updateJoy()}},{passive:false});function releaseTouches(e){e.preventDefault();for(const t of e.changedTouches)if(t.identifier===joy.id)resetJoy()}c.addEventListener('touchend',releaseTouches,{passive:false});c.addEventListener('touchcancel',releaseTouches,{passive:false});addEventListener('blur',resetJoy);document.addEventListener('visibilitychange',()=>{if(document.hidden)resetJoy()});
function impact(x,y){fx.push({x,y,t:.22,max:.22});shake=Math.max(shake,7);flash=.05}function a460BossWeapon(job){return ({'劍俠':'青鋼長劍','遊俠':'青木長弓','武者':'精鐵長槍'})[job]||'青鋼長劍'}
const monsterDropSlots={bandit:['身體','手部','腳部'],scout:['腳部','腰部'],archer:['手部','頸部'],veteran:['頸部','戒指'],guard:['頭部','身體','腰部'],captain:['頭部','戒指','頸部']};
function monsterDropBase(e,random=Math.random){const slots=monsterDropSlots[e.monsterId]||monsterDropSlots[e.archer?'archer':'bandit'];const pool=Object.keys(itemData).filter(n=>itemData[n].tier===0&&(slots.includes(itemData[n].slot)||itemData[n].type===jobProfile().type));return pool[Math.floor(random()*pool.length)]||jobProfile().starter}
function makeFieldBossLoot(e,random=Math.random){const roll=random(),name=roll<.25?blackWindWeapons[playerJob]:blackWindArmor[Math.min(2,Math.floor((roll-.25)/.25))];const d=itemData[name];return {x:e.x,y:e.y,name,quality:{tier:d.tier,atk:d.type?1:0,def:d.slot?1:0},boss:false,picked:false}}
function makeNamedLoot(e,boss){let q=rollItemQuality();if(huntSession&&q.tier>automaticLootTier)q={tier:automaticLootTier,atk:Math.min(q.atk,automaticLootTier),def:Math.min(q.def,automaticLootTier)};if((boss||monsterProfile(e).rank==='首領')&&q.tier===0)q={tier:1,atk:0,def:1};return {x:e.x,y:e.y,name:namedDrop(boss?a460BossWeapon(playerJob):monsterDropBase(e),q.tier),quality:q,boss,picked:false}}
function makeHuntingEnemy(id,x,y,level){const profile=monsterCatalog[id],max=Math.round((50+Math.max(0,level-5)*8)*(profile.hpScale||1));return {x,y,spawnX:x,spawnY:y,hp:max,max,monsterId:id,monsterLevel:level,archer:profile.kind==='遠程',boss:profile.rank==='Boss',nextMove:0,chargeT:0,chargeWarn:0,cd:.8,down:0,hit:0,warn:0,aimT:0,burstLeft:0,burstT:0,respawn:0,alert:false,returning:false,volleyPending:false,volleyAngle:0,chargeHit:false,artStrike:0}}
const areaSpawns=Object.freeze({
 2:[['bandit',550,350,4],['scout',720,470,4],['archer',930,360,4],['guard',1050,480,5]],
 4:[['scout',430,330,6],['guard',650,460,6],['veteran',850,330,7],['guard',990,490,7],['captain',1100,350,8]],
 5:[['guard',430,340,8],['veteran',650,460,8],['captain',870,330,9],['guard',1000,490,9],['captain',1110,360,10],['fieldBoss',900,230,12]],
 6:[['raider',430,330,11],['marksman',650,460,12],['raider',850,330,12],['sentinel',1000,490,13],['marksman',1100,300,13],['pineWolf',780,530,12]],
 7:[['sentinel',430,340,14],['marksman',650,460,14],['commander',870,330,15],['sentinel',1000,490,15],['commander',1100,300,16],['cliffGuard',730,530,16]],
 8:[['frostBlade',430,330,18],['frostArcher',650,460,19],['frostBlade',850,330,19],['frostArcher',1000,490,20],['moonGuard',1100,300,21]],
 9:[['moonGuard',430,340,22],['frostArcher',650,460,22],['moonCaptain',870,330,23],['moonGuard',1000,490,24],['moonCaptain',1100,300,25]],
 11:[['tideRunner',445,300,27],['tideBow',490,495,28],['tideRunner',765,390,29],['tideBow',920,525,30],['tideRunner',1030,365,31]],
 10:[['passScout',455,340,23],['passArcher',635,440,24],['passScout',820,355,25],['passArcher',1030,510,27],['moonCaptain',1100,365,28]],
});
function makeHuntingArea(id=2){
 const spawns=Number.isInteger(id)&&areaSpawns[id]||areaSpawns[2];
 return spawns.map(args=>makeHuntingEnemy(...args));
}
function huntingAI(e,dt){if(challengeRun||!isHuntingMap(mapId)||!Number.isFinite(e.spawnX))return true;const home={x:e.spawnX,y:e.spawnY},d=dist(p,e),range=e.archer?420:260;if(e.returning||dist(e,home)>480|| (e.alert&&dist(p,home)>550)){e.returning=true;e.alert=false;e.aimT=0;e.warn=0;e.chargeT=0;e.chargeWarn=0;e.burstLeft=0;e.burstT=0;e.volleyPending=false;const dx=home.x-e.x,dy=home.y-e.y,len=Math.hypot(dx,dy),step=140*dt;if(len<=step){e.x=home.x;e.y=home.y;e.hp=e.max;e.returning=false;e.cd=.8}else{e.x+=dx/len*step;e.y+=dy/len*step}return false}if(d<=range)e.alert=true;return !!e.alert}
function tickHuntingRespawn(dt){if(challengeRun||!isHuntingMap(mapId))return;for(const e of enemies){if(e.hp>0||!Number.isFinite(e.spawnX)||!Number.isFinite(e.spawnY))continue;e.respawn=Math.max(0,(e.respawn??12)-dt);if(e.respawn===0&&Math.hypot(p.x-e.spawnX,p.y-e.spawnY)>180)Object.assign(e,makeHuntingEnemy(rareVariant(rareBase(e.monsterId)),e.spawnX,e.spawnY,e.monsterLevel))}}
let groundDrops=[];
function queueDrop(drop){
 if(huntSession){
  if(!automaticGearAllowed(drop.name,drop.quality))return;
  const oldest=groundDrops.findIndex(entry=>entry.automatic===true);
  if(oldest>=0&&groundDrops.filter(entry=>entry.automatic===true).length>=24)groundDrops.splice(oldest,1);
  drop.automatic=true;
 }
 groundDrops.push(drop);
}
function pickupGroundDrops(){for(const drop of groundDrops){if(drop.picked||dist(p,drop)>=55||(huntSession&&!autoHuntPickup(drop)))continue;const source=groundRewardSource(drop);if(!rewardAllowed(drop.name,'equipment',source))continue;const acquired=createItem(drop.name,drop.quality,source);if(!acquired){bagNotice='背包已滿，請卸下並丟棄不需要的裝備';continue}drop.picked=true;if(huntSession)huntSession.stats.items++;else questEvent('collect','equipment',mapId);score+=25;fx.push({x:p.x,y:p.y,t:.8,max:.8,pick:true,name:drop.name})}groundDrops=groundDrops.filter(d=>!d.picked)}
function damageEnemy(e,dmg,kb,down){if(e.hp<=0||e.returning||!canDamageHuntTarget(e))return;if(isHuntingMap(mapId))e.alert=true;const profile=monsterProfile(e);dmg=realmBossDamage(e,Math.max(1,combatCrit(realmManualDamage(e,dmg))-profile.defense));if(dmg<=0)return;const actual=Math.min(e.hp,dmg);e.hp-=dmg;const heal=Math.floor(actual*specialTotal('leech')/100);if(heal>0&&p.hp>0)p.hp=Math.min(p.max,p.hp+heal);e.hit=.11;e.down=Math.max(e.down,down);e.x+=kb;keepOnRoad(e,e.boss?52:43,55,1225);impact(e.x,e.y);fx.push({x:e.x,y:e.y-55,t:.7,max:.7,damage:true,value:dmg});if(e.hp<=0){if(challengeRun){fx.push({x:e.x,y:e.y,t:.6,max:.6,death:true});return;}
 if(isHuntingMap(mapId))e.respawn=e.boss?120:12;const oldOre=forgeOre;if(awardOre(profile.rank))fx.push({x:e.x,y:e.y-70,t:1,max:1,message:'強化石 +'+(forgeOre-oldOre),ore:true});if(!huntSession)trialKill(e.monsterId,mapId);const firstProgress=questStates[firstCommissionId]?.progress;if(!huntSession)questEvent('kill',e.monsterId,mapId);score+=profile.score;const priorSilver=silver;addSilver(Math.max(1,Math.floor(profile.exp/2)));gainExp(profile.exp);recordHuntKill(profile.exp,silver-priorSilver,forgeOre-oldOre);fx.push({x:e.x,y:e.y,t:.6,max:.6,death:true});if(e.monsterId==='rarePine'||e.monsterId==='rareCliff'){queueDrop(rareLoot(e))}else if(e.monsterId==='fieldBoss'){queueDrop(makeFieldBossLoot(e))}else if(e.monsterId==='frostBoss'||e.monsterId==='moonBoss'){const name=(e.monsterId==='frostBoss'?frostWeapons:moonWeapons)[playerJob];if(Math.random()<(e.monsterId==='moonBoss'?.08:.12))queueDrop({x:e.x,y:e.y,name,quality:{tier:itemData[name].tier,atk:3,def:0},boss:false,picked:false})}else if(e.monsterId==='tideKeeper'){
 if(Math.random()<.1)queueDrop({x:e.x,y:e.y,name:'渡潮束帶',source:'tide-keeper',quality:{tier:3,atk:0,def:2},boss:false,picked:false});
 }else if(e.monsterId==='passWarden'){if(Math.random()<.08)queueDrop({x:e.x,y:e.y,name:'落星玄符',source:'pass-warden',quality:{tier:5,atk:0,def:3},boss:false,picked:false});}else if(e.monsterId==='cliffBoss'){if(Math.random()<.18)queueDrop({x:e.x,y:e.y,name:cliffWeapons[playerJob],quality:{tier:4,atk:2,def:0},boss:false,picked:false})}else if(e.boss){bossDefeated=true;loot=makeNamedLoot(e,true)}else if(!huntSession&&mapId>=6&&mapId<=9&&Math.random()<(mapId===9?.008:mapId===8?.015:.035)){const name=regionalDrop(mapId);queueDrop({x:e.x,y:e.y,name,quality:{tier:itemData[name].tier,atk:0,def:1},boss:false,picked:false})}else if(Math.random()<profile.dropRate)queueDrop(makeNamedLoot(e,false));
 if(questStates[firstCommissionId]?.progress!==firstProgress)persistCurrentCharacter();
 }}
function shootBow(){p.attT=.42;rangerRapid=false;combo=0;comboT=0;let targets=enemies.filter(e=>e.hp>0&&canDamageHuntTarget(e)),target=null,best=9999;targets.forEach(e=>{let dx=e.x-p.x;if(dx*p.face>-20){let d=dist(p,e);if(d<best&&d<650){best=d;target=e}}});let dx=p.face,dy=0;if(target){dx=target.x-p.x;dy=target.y-p.y;let d=Math.hypot(dx,dy)||1;dx/=d;dy/=d;p.face=dx>=0?1:-1}rangerShotFace=p.face;projectiles.push({x:p.x+p.face*32,y:p.y-8,dx,dy,speed:720,life:1.05,dmg:9+atkBonus()+levelAtk()+agiAtk()});fx.push({x:p.x+35*p.face,y:p.y-8,t:.18,max:.18,bow:true})}
function spearAttack(){p.attT=.48;spearmanSweep=false;spearmanAttackFace=p.face;combo=0;comboT=0;fx.push({x:p.x,y:p.y,t:.35,max:.35,spear:true,face:p.face});let dmg=15+atkBonus()+levelAtk()+spearStatAtk();enemies.forEach(e=>{let front=(e.x-p.x)*p.face;if(e.hp>0&&canDamageHuntTarget(e)&&front>-20&&front<190&&Math.abs(e.y-p.y)<95)damageEnemy(e,dmg,p.face*48,.25)})}
function attack(){if(p.attT>0||p.dodgeT>0||win||gameOver||bagOpen||statsOpen||martialOpen)return;if(weaponType()==='弓'){shootBow();return}if(weaponType()==='長槍'){spearAttack();return}combo=0;comboT=0;comboPop=0;p.attT=.2;swordAttackStage=1;swordAttackFace=p.face;fx.push({x:p.x,y:p.y,t:.2,max:.2,big:false,face:p.face});const range=98,dmg=13+atkBonus()+levelAtk()+strAtk();enemies.forEach(e=>{if(e.hp>0&&canDamageHuntTarget(e)&&Math.abs(e.y-p.y)<72&&((e.x-p.x)*p.face)>-15&&Math.abs(e.x-p.x)<range)damageEnemy(e,dmg,p.face*32,.13)})}function secondaryConfig(){return playerJob==='劍俠'?{key:'qidi',path:swordPath,prior:'peidao',label:'啟滌\n劍法'}:playerJob==='遊俠'?{key:'cloud',path:bowPath,prior:'rapid',label:'穿雲箭'}:{key:'thrust',path:spearPath,prior:'sweep',label:'破陣突刺'}}
function secondaryReady(){const a=secondaryConfig();return !a.path[a.key]&&!!a.path[a.prior]&&martialGrowth[a.prior].level>=3&&level>=8&&martialPoints>=2}
function learnSecondary(){if(!secondaryReady())return false;const a=secondaryConfig();martialPoints-=2;a.path[a.key]=1;secondarySkill=a.key;return true}
function toggleSecondary(){const k=secondaryConfig().key;if(isLearnedMartial(k))secondarySkill=secondarySkill===k?null:k}
function castSecondary(){const k=secondaryConfig().key;if(p.hp<=0||secondarySkill!==k||!isLearnedMartial(k)||!canEquipWeapon(equipped)||secondaryCD>0||p.attT>0||p.dodgeT>0||win||gameOver||bagOpen||statsOpen||martialOpen||npcDialogue||shopOpen||questOpen||sectOpen||worldMapOpen||mapId===3)return false;const bonus=atkBonus()+levelAtk()+3*(martialGrowth[k].level-1);let hits=0;secondaryCD=k==='cloud'?5.5:k==='thrust'?5:6;p.attT=.6;if(k==='cloud'){rangerRapid=true;rangerShotFace=p.face;projectiles.push({x:p.x+p.face*32,y:p.y-8,dx:p.face,dy:0,speed:850,life:.8,dmg:highDamage(k,42+bonus+agiAtk()),pierceHits:new Set()});return true}if(k==='thrust'){spearmanSweep=true;spearmanAttackFace=p.face;fx.push({x:p.x,y:p.y,t:.55,max:.55,sweep:true,face:p.face});}else{swordAttackStage=5;swordAttackFace=p.face;fx.push({x:p.x,y:p.y,t:.6,max:.6,skill:true,peidao:true,face:p.face});}for(const e of enemies){if(e.hp>0&&!e.returning&&canDamageHuntTarget(e)&&(e.x-p.x)*p.face>=0&&(k==='thrust'?Math.abs(e.y-p.y)<55&&dist(p,e)<290:dist(p,e)<330)){damageEnemy(e,highDamage(k,k==='thrust'?52+bonus+spearStatAtk()+Math.floor(monsterProfile(e).defense*.5):58+bonus+innerAtk()),p.face*110,.65);hits++}}gainProficiency(k,hits);return true}
function skill(){if(p.hp<=0||p.attT>0||npcDialogue||shopOpen||questOpen||sectOpen||worldMapOpen||mapId===3||!canEquipWeapon(equipped))return;if(weaponType()==='長槍'){sweep();return}if(skillCD>0||p.dodgeT>0||win||gameOver||bagOpen||statsOpen||martialOpen)return;if(weaponType()==='弓'){rapidShot();return}if(weaponType()!=='劍'){fx.push({x:p.x,y:p.y,t:.8,max:.8,needSword:true});return}let advanced=equippedSword==='peidao'&&swordPath.peidao>0,face=p.face;skillCD=advanced?3.6:2.8;p.attT=advanced?.52:.44;swordAttackStage=advanced?5:4;swordAttackFace=face;shake=10;fx.push({x:p.x,y:p.y,t:advanced?.6:.5,max:advanced?.6:.5,skill:true,peidao:advanced,face});let swordBonus=(swordPath.yude-1)*3,range=advanced?270:205;let hits=0;enemies.forEach(e=>{let front=(e.x-p.x)*face;if(e.hp>0&&canDamageHuntTarget(e)&&front>=0&&dist(p,e)<range){damageEnemy(e,sectSkillDamage(advanced?'peidao':'yude',(advanced?40:28)+swordBonus+atkBonus()+levelAtk()+Math.floor(strAtk()*.5)+innerAtk()),face*(advanced?145:120),advanced?.9:.78);hits++}});gainProficiency(advanced?'peidao':'yude',hits)}let classDodgeMove=null;
function dodge(){if(p.dodgeT<=0&&!win&&!gameOver&&!bagOpen&&!statsOpen&&!martialOpen){p.dodgeT=.32;invuln=.38;swordDodgeFace=p.face;const fromX=p.x,water=waterEquipped();wolfDash=null;
  if(playerJob==='武者'||playerJob==='遊俠'){
    const wolf=wolfEquipped(),distance=wolf?136:85*(water?1.2:1);
    const input=Math.hypot(joy.dx,joy.dy);
    let dx=-swordDodgeFace,dy=0;
    if(playerJob==='遊俠'){
      dx=input>.12?joy.dx/input:0;
      dy=input>.12?joy.dy/input:p.y>370?-1:1;
    }
    const fromY=p.y;
    classDodgeMove={direction:Math.abs(dx)>.08?Math.sign(dx):swordDodgeFace,
      delta:clamp(fromX+dx*distance,70,1210)-fromX,
      deltaY:clamp(fromY+dy*distance,185,555)-fromY,
      progress:0,wolf,water,fromX,fromY,
      ranger:playerJob==='遊俠'};
    return;
  }
  if(wolfEquipped()){wolfDash={remaining:136,face:p.face,speed:85/.32*1.3};fx.push({x:p.x,y:p.y,t:.3,max:.3,wolfTrail:true,face:p.face});return}p.x=clamp(p.x+p.face*85*(water?1.2:1),70,1210);keepOnRoad(p,33,70,1210);if(water)for(let i=0;i<4;i++)fx.push({x:fromX+(p.x-fromX)*i/3,y:p.y,t:.48,max:.48,waterTrail:true})}}
function updateBanditArcher(e,dt){
  if(e.hit>0||e.down>0){e.burstLeft=0;e.burstT=0;}if(e.burstLeft>0){e.burstT-=dt;if(e.burstT<=0){projectiles.push({x:e.x+e.aimX*26,y:e.y+e.aimY*26,dx:e.aimX,dy:e.aimY,speed:440,life:1.55,dmg:monsterProfile(e).attack-1,enemy:true});e.burstLeft--;e.burstT=.23;e.artStrike=.22;}return;}
  if(e.hit>0||e.down>0){e.aimT=0;return}
  if(e.aimT>0){
    e.aimT=Math.max(0,e.aimT-dt);
    if(e.aimT===0){
      projectiles.push({x:e.x+e.aimX*26,y:e.y+e.aimY*26,dx:e.aimX,dy:e.aimY,
        speed:390,life:1.55,dmg:monsterProfile(e).attack-(e.monsterId==='veteran'?0:1),enemy:true});
      e.artStrike=.22;e.cd=1.7;if(e.monsterId==='marksman'){e.burstLeft=2;e.burstT=.23;e.cd=2.2;}
    }
    return;
  }
  const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;
  if(d>395||d<170){
    const move=(d>395?78:-64)*dt;
    e.x=clamp(e.x+dx/d*move,65,1215);
    e.y=clamp(e.y+dy/d*move,185,555);
  }else if(e.cd<=0){
    e.aimX=dx/d;e.aimY=dy/d;e.aimT=.55;
    e.artFace=dx<0?-1:1;e.cd=.25;
  }
}
function spawnBoss(){bossSpawned=true;enemies.push({x:1050,y:365,hp:150,max:150,monsterId:'boss',monsterLevel:5,cd:1.1,down:0,hit:0,boss:true,warn:0,chargeWarn:0,chargeT:0,chargeDX:0,chargeDY:0,chargeHit:false,nextMove:0});fx.push({x:1050,y:365,t:1,max:1,spawn:true});shake=12}
const playerHurtDuration=.18;
let playerHurtT=0,playerHurtFace=1;
function hurtPlayer(damage,immunity){
  const loss=Math.min(Math.max(0,p.hp),Math.max(1,Math.ceil((realmManualDefense(damage)-gearBonus('def')-itemStat(equipped,'def'))*(1-specialTotal('guard')/100))));
  p.hp-=loss;if(loss>0)fx.push({x:p.x,y:p.y-95,t:.85,max:.85,damage:true,playerDamage:true,value:loss});
  invuln=immunity;
  playerHurtT=playerHurtDuration;
  playerHurtFace=p.face;
}
function enemyHeavyRadius(e){return rareBase(e.monsterId)==='cliffGuard'?120:(e.monsterId==='sentinel'||e.monsterId==='moonGuard')?105:150}function bossPhase(e){if(!['cliffBoss','fieldBoss','frostBoss','moonBoss','passWarden','realmKeeper','tideKeeper'].includes(e.monsterId))return 1;return e.hp<=e.max*.25?3:e.hp<=e.max*.6?2:1}function cliffEnraged(e){return e.monsterId==='cliffBoss'&&bossPhase(e)>=2}function bossVolleyCount(e){return ['moonBoss','passWarden'].includes(e.monsterId)?7:['cliffBoss','frostBoss'].includes(e.monsterId)?5:3}function bossVolley(e){const angle=Number.isFinite(e.volleyAngle)?e.volleyAngle:Math.atan2(p.y-e.y,p.x-e.x),count=bossVolleyCount(e);for(let i=0;i<count;i++){const a=angle+(i-(count-1)/2)*.22;projectiles.push({x:e.x,y:e.y,dx:Math.cos(a),dy:Math.sin(a),speed:310,life:1.3,dmg:e.monsterId==='passWarden'?40:e.monsterId==='moonBoss'?38:e.monsterId==='frostBoss'?32:e.monsterId==='cliffBoss'?26:20,enemy:true})}}function bossHeavy(e){e.artStrike=.25;fx.push({x:e.x,y:e.y,t:.32,max:.32,heavy:true});shake=12;flash=.09;if(dist(p,e)<enemyHeavyRadius(e)&&invuln<=0){hurtPlayer(e.monsterId==='passWarden'?(bossPhase(e)>=2?66:58):e.monsterId==='moonBoss'?(bossPhase(e)>=2?64:54):e.monsterId==='frostBoss'?(bossPhase(e)>=2?54:46):e.monsterId==='rareCliff'?38:rareBase(e.monsterId)==='cliffGuard'?32:e.monsterId==='moonGuard'?40:e.monsterId==='sentinel'?26:e.monsterId==='cliffBoss'?(cliffEnraged(e)?44:36):28,.55);p.x=clamp(p.x+(p.x>=e.x?1:-1)*80,70,1210)}else if(dist(p,e)<enemyHeavyRadius(e)&&invuln>0){fx.push({x:p.x,y:p.y,t:.45,max:.45,dodged:true})}}function startCharge(e){let dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;e.chargeDX=dx/d;e.chargeDY=dy/d;e.chargeWarn=.72;e.chargeHit=false;e.cd=2.1}function beginCharge(e){e.chargeT=.48;fx.push({x:e.x,y:e.y,t:.48,max:.48,charge:true,dx:e.chargeDX,dy:e.chargeDY})}
let last;
function loop(now){
  const dt=Math.min(.033,(now-(last??now))/1000);
  last=now;
  if(!wrap.hidden&&!document.hidden){update(dt);draw()}
  requestAnimationFrame(loop);
}
function update(dt){if(offlineRecord)return;potionCD=Math.max(0,potionCD-dt);if(npcDialogue||shopOpen||questOpen||sectOpen)return;if(inventory.length)normalizeEquippedWeapon();if(win||gameOver||bagOpen||statsOpen||martialOpen||worldMapOpen||huntPanel||challengePanel||challengeRun?.phase==="result")return;tickHuntingRespawn(dt);chestNoticeT=Math.max(0,chestNoticeT-dt);p.attT=Math.max(0,p.attT-dt);p.dodgeT=Math.max(0,p.dodgeT-dt);playerHurtT=Math.max(0,playerHurtT-dt);invuln=Math.max(0,invuln-dt);secondaryCD=Math.max(0,secondaryCD-dt);skillCD=Math.max(0,skillCD-dt);sweepCD=Math.max(0,sweepCD-dt);comboT=Math.max(0,comboT-dt);comboPop=Math.max(0,comboPop-dt);shake=Math.max(0,shake-28*dt);flash=Math.max(0,flash-dt);if(comboT===0)combo=0;fx.forEach(f=>f.t-=dt);fx=fx.filter(f=>f.t>0);let [dx,dy]=huntSession?autoHuntDirection(dt):[joy.dx,joy.dy];const m=Math.hypot(dx,dy);if(m>1){dx/=m;dy/=m}if(Math.abs(dx)>.08)p.face=Math.sign(dx);const classDodging=!!classDodgeMove;
  if(classDodgeMove)advanceClassDodgeMove();
  const wolfMoving=!!wolfDash;if(wolfDash){if(!wolfEquipped())wolfDash=null;else{const step=Math.min(wolfDash.remaining,wolfDash.speed*dt),before=p.x,face=wolfDash.face;p.x=clamp(p.x+face*step,70,1210);wolfDash.remaining-=step;fx.push({x:(before+p.x)/2,y:p.y,t:.3,max:.3,wolfTrail:true,face});if(wolfDash.remaining<=.00001||p.x===70||p.x===1210)wolfDash=null}}if(p.attT<=0&&!wolfMoving&&!classDodging){const moveSpeed=p.speed*(waterEquipped()?1.12:1)*tideFooting(p);p.x=clamp(p.x+dx*moveSpeed*dt,70,1210);p.y=clamp(p.y+dy*moveSpeed*.72*dt,185,555)}keepOnRoad(p,33,70,1210);if(rapidBurst){rapidBurst.t-=dt;while(rapidBurst&&rapidBurst.t<=0){if(p.dodgeT>0||weaponType()!=='弓'){rapidBurst=null;break}fireRapidArrow(rapidBurst);rapidBurst.left--;rapidBurst.t+=.14;if(rapidBurst.left===0)rapidBurst=null}}projectiles.forEach(a=>{a.x+=a.dx*a.speed*dt;a.y+=a.dy*a.speed*dt;a.life-=dt;if(a.life<=0)return;
  if(a.enemy){
    if(dist(a,p)<29){
      if(invuln<=0)hurtPlayer(a.dmg,.45);
      a.life=0;
    }
    return;
  }
  if(a.life>0){for(const e of enemies){if(e.hp>0&&!e.returning&&canDamageHuntTarget(e)&&dist(a,e)<42){if(a.pierceHits){if(a.pierceHits.has(e)||e.returning)continue;a.pierceHits.add(e);damageEnemy(e,a.dmg,a.dx*25,.08);if(a.pierceHits.size===1)gainProficiency('cloud',1);else if(a.pierceHits.size===2)addProficiency('cloud',2);continue}if(a.rapidHits)a.rapidHits.add(e);damageEnemy(e,a.dmg,a.dx*25,.08);a.life=0;break}}}});projectiles=projectiles.filter(a=>a.life>0&&a.x>-30&&a.x<W+30&&a.y>120&&a.y<620);if(rapidCastHits&&!rapidBurst&&!projectiles.some(a=>a.rapidHits===rapidCastHits))finishRapidCast();enemies.forEach(e=>{if(e.hp<=0)return;e.cd=Math.max(0,e.cd-dt);e.down=Math.max(0,e.down-dt);e.hit=Math.max(0,e.hit-dt);e.artStrike=Math.max(0,(e.artStrike||0)-dt);if(!huntingAI(e,dt))return;if(e.monsterId==='realmKeeper'&&(challengeRun?.shield||challengeRun?.ring))return;if(e.archer){updateBanditArcher(e,dt);return}if((e.boss||(e.monsterId==='commander'||e.monsterId==='moonCaptain')||rareBase(e.monsterId)==='pineWolf')&&e.chargeT>0){e.chargeT=Math.max(0,e.chargeT-dt);e.x=clamp(e.x+e.chargeDX*520*dt,55,1225);e.y=clamp(e.y+e.chargeDY*390*dt,180,560);if(!e.chargeHit&&dist(p,e)<75){e.chargeHit=true;if(invuln<=0){hurtPlayer(e.monsterId==='passWarden'?55:e.monsterId==='moonBoss'?52:e.monsterId==='frostBoss'?44:e.monsterId==='rarePine'?29:rareBase(e.monsterId)==='pineWolf'?23:e.monsterId==='moonCaptain'?45:e.monsterId==='commander'?25:e.monsterId==='cliffBoss'?(cliffEnraged(e)?38:32):22,.55);p.x=clamp(p.x+e.chargeDX*75,70,1210);p.y=clamp(p.y+e.chargeDY*50,185,555);shake=10}else fx.push({x:p.x,y:p.y,t:.45,max:.45,dodged:true})}return}if((e.boss||(e.monsterId==='commander'||e.monsterId==='moonCaptain')||rareBase(e.monsterId)==='pineWolf')&&e.chargeWarn>0){let before=e.chargeWarn;e.chargeWarn=Math.max(0,e.chargeWarn-dt);if(before>0&&e.chargeWarn===0)beginCharge(e);return}if(e.warn>0){let before=e.warn;e.warn=Math.max(0,e.warn-dt);if((e.boss||(e.monsterId==='sentinel'||e.monsterId==='moonGuard')||rareBase(e.monsterId)==='cliffGuard')&&before>0&&e.warn===0){if(e.volleyPending){e.volleyPending=false;bossVolley(e)}else bossHeavy(e);}return}if(e.down>0||e.hit>0)return;let d=dist(p,e),spd=e.boss?82:rareBase(e.monsterId)==='pineWolf'?175:e.monsterId==='raider'?145:rareBase(e.monsterId)==='cliffGuard'?75:105;if(d>(e.boss?(bossPhase(e)>=2&&e.nextMove===2?280:95):70)){e.x+=(p.x-e.x)/d*spd*dt;e.y+=(p.y-e.y)/d*(e.boss?68:82)*dt}else if(e.cd<=0){if((e.monsterId==='sentinel'||e.monsterId==='moonGuard')||rareBase(e.monsterId)==='cliffGuard'){e.warn=rareBase(e.monsterId)==='cliffGuard'?1:.75;e.cd=1.8;}else if((e.monsterId==='commander'||e.monsterId==='moonCaptain')||rareBase(e.monsterId)==='pineWolf'){startCharge(e);}else if(e.boss){const phase=bossPhase(e);if(e.nextMove===2&&phase>=2){e.volleyPending=true;e.volleyAngle=Math.atan2(p.y-e.y,p.x-e.x);e.warn=.9;e.cd=phase===3?1.15:1.7;e.nextMove=0}else if(e.nextMove===1){startCharge(e);e.nextMove=phase>=2?2:0}else{e.warn=phase===3?.6:phase===2?.7:.85;e.cd=phase===3?1.1:phase===2?1.35:1.6;e.artFace=p.x<e.x?-1:1;e.nextMove=1}}else{e.cd=e.monsterId==='raider'?.8:1.15;e.artStrike=.24;e.artFace=p.x<e.x?-1:1;if(invuln<=0){hurtPlayer(monsterProfile(e).attack,.45);p.x+=(p.x>=e.x?1:-1)*28;shake=5}}}});
  if(mapId===1){
    keepOnRoad(p,33,70,1210);
    for(const enemy of enemies){
      if(enemy.hp>0)keepOnRoad(enemy,enemy.boss?52:43,55,1225);
    }
  }
  keepAutoHuntInBounds();
  if(!huntSession&&!challengeRun&&mapId!==1&&p.hp>0&&p.dodgeT<=0&&(Math.abs(joy.dx)>.12||Math.abs(joy.dy)>.12)){const portal=worldPortal(mapId,p.x,p.y);if(portal){travelWorld(portal);return}}if(!challengeRun)pickupGroundDrops();if(loot&&!loot.picked&&dist(p,loot)<55){const acquired=createItem(loot.name,loot.quality);if(acquired){loot.picked=true;score+=(loot.boss??bossDefeated)?75:25;fx.push({x:p.x,y:p.y,t:.8,max:.8,pick:true,name:loot.name})}else{bagNotice='背包已滿，請卸下並丟棄不需要的裝備'}}if(p.hp<=0){stopAutoHunt("角色倒下");leaveFieldChallenge("挑戰失敗");finishRapidCast();wolfDash=null;p.hp=0;gameOver=true;resetJoy()}else advanceFieldChallenge(dt);if(mapId===1&&!gameOver&&bossDefeated&&loot?.picked){
  finishRapidCast();win=true;resetJoy();
}else if(stageExitOpen()&&p.x>=stageExit.x&&Math.abs(p.y-stageExit.y)<=stageExit.halfHeight&&joy.dx>.12){
  startStage(stage+1);
  persistCurrentCharacter();
}}
function bar(x,y,w,h,val,max,color){ctx.fillStyle='#222';ctx.fillRect(x,y,w,h);ctx.fillStyle=color;ctx.fillRect(x+2,y+2,(w-4)*clamp(val/max,0,1),h-4)}function circle(x,y,r,fill){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle='#ffffff55';ctx.lineWidth=3;ctx.stroke()}
const statRows=[['武力','strength'],['體魄','vitality'],['敏捷','agility'],['內力','inner']];
const equipmentSlots=['頭部','頸部','武器','身體','副手','手部','腰部','腳部','戒指'];
function drawCharacterPanel(){
  ctx.fillStyle='#000c';ctx.fillRect(0,0,W,H);
  ctx.fillStyle='#1e2935';ctx.fillRect(200,120,880,495);
  ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.strokeRect(200,120,880,495);
  ctx.textAlign='left';ctx.fillStyle='white';ctx.font='bold 28px sans-serif';
  ctx.fillText('角色能力',230,164);ctx.fillText('裝備',650,164);
  ctx.font='bold 22px sans-serif';
  ctx.fillText(playerName+'　'+playerJob,230,199,365);
  ctx.font='18px sans-serif';
  ctx.fillText('Lv.'+level+'　EXP '+exp+' / '+expNeed(),230,226,365);
  ctx.fillText('HP '+p.hp+' / '+p.max,230,252,365);
  ctx.fillStyle='#fff4b0';ctx.fillText('剩餘能力點：'+statPoints,230,280);
  statRows.forEach(([label,key],i)=>{
    const y=296+i*61;
    ctx.fillStyle='#2b3540';ctx.fillRect(230,y,365,46);
    ctx.fillStyle='white';ctx.font='bold 20px sans-serif';ctx.fillText(label+'　'+stats[key],246,y+30);
    ctx.fillStyle=statPoints>0?'#c8a45b':'#555';ctx.fillRect(520,y,75,46);
    ctx.fillStyle=statPoints>0?'#171b20':'#999';ctx.textAlign='center';
    ctx.font='bold 27px sans-serif';ctx.fillText('+',557,y+32);ctx.textAlign='left';
  });
  equipmentSlots.forEach((label,i)=>{
    const x=650+(i%3)*130,y=220+Math.floor(i/3)*99,isWeapon=i===2;
    ctx.fillStyle=isWeapon?'#355f82':'#2b3540';ctx.fillRect(x,y,120,86);
    ctx.strokeStyle=isWeapon?'#c8a45b':'#ffffff40';ctx.lineWidth=2;ctx.strokeRect(x,y,120,86);
    ctx.textAlign='center';ctx.fillStyle='white';ctx.font='bold 18px sans-serif';ctx.fillText(label,x+60,y+27);
    ctx.font='16px sans-serif';ctx.fillStyle=isWeapon?'#fff4b0':'#a9b3bd';
    ctx.fillText(isWeapon?(baseName(equipped)||'空'):(baseName(gear[label])||'空'),x+60,y+55,110);
    if(isWeapon){ctx.font='13px sans-serif';ctx.fillText('點擊開啟背包',x+60,y+75)}
  });
  ctx.textAlign='center';ctx.fillStyle='#ccc';ctx.font='16px sans-serif';
  ctx.fillText('再點左上角角色資訊關閉',W/2,583);
}
// Original Canvas artwork. World coordinates and combat state stay authoritative.
let bambooScenery, sceneryStage;
const chapterBackdrops=['bamboo-trail','stockade-outpost','stockade-arena'].map(name=>{
  const image=new Image();
  deferA459GameImage(image,'assets/'+name+'-a447.webp');
  return image;
});
function drawChapterScenery(){
  const image=chapterBackdrops[stage<=3?0:stage-3];
  if(image?.complete&&image.naturalWidth){
    ctx.drawImage(image,0,0,W,H);
    if(stage===2||stage===3){
      ctx.fillStyle=stage===2?'#355f3612':'#2a668e1c';
      ctx.fillRect(0,0,W,H);
    }
    return;
  }
  if(sceneryStage!==stage){
    bambooScenery=paintBambooScenery(stage);
    sceneryStage=stage;
  }
  ctx.drawImage(bambooScenery,0,0);
}
function paintBambooScenery(section){
  const layer=document.createElement('canvas');
  layer.width=W;layer.height=H;
  const g=layer.getContext('2d');
  const boss=section===chapterStages.length;
  const timber=section>=4;
  const bambooOpening=[1120,920,875,695,485][section-1];
  let seed=312;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const sky=g.createLinearGradient(0,0,0,H);
  sky.addColorStop(0,boss?'#7d939e':'#a9d0cb');
  sky.addColorStop(.53,boss?'#d6b48a':'#b3c7a4');
  sky.addColorStop(1,'#577c68');
  g.fillStyle=sky;g.fillRect(0,0,W,H);
  for(let band=0;band<3;band++){
    g.fillStyle=['#8eafb5','#729d9c','#598882'][band];
    g.beginPath();g.moveTo(-30,420);
    for(let x=-30;x<=W+60;x+=28){
      const y=152+band*46+42*Math.sin((x+section*140)*.008+band*2)+23*Math.cos((x+section*140)*.015-band);
      g.lineTo(x,y);
    }
    g.lineTo(W+60,430);g.closePath();g.fill();
  }
  const haze=g.createRadialGradient(boss?780:960,125,20,boss?780:960,125,490);
  haze.addColorStop(0,boss?'#f4d4a585':'#f3e6c65a');
  haze.addColorStop(1,'#f3e6c600');
  g.fillStyle=haze;g.fillRect(0,0,W,365);
  for(let band=0;band<2;band++){
    const ground=band===0?264:341;
    g.strokeStyle=band===0?'#6e9a83':'#40795c';
    g.fillStyle=band===0?'#81a783':'#568a5c';
    for(let i=0;i<46;i++){
      const x=rand()*W,y=ground+rand()*39,h=62+rand()*200,lean=(rand()-.5)*55;
      const width=(band+1)*1.7+rand()*2;
      if(x>bambooOpening&&i%3!==0)continue;
      g.lineWidth=width;
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+lean*.4,y-h*.54,x+lean,y-h);g.stroke();
      if(band===1){
        g.strokeStyle='#35684e';g.lineWidth=1.2;
        for(let j=1;j<=5;j++){
          const t=j/6,px=x+lean*(.8*t+.2*t*t),py=y-h*(1.08*t-.08*t*t);
          g.beginPath();g.moveTo(px-width*.62,py);g.lineTo(px+width*.62,py-1);g.stroke();
        }
        g.strokeStyle='#40795c';
      }
      for(let j=1;j<=4;j++){
        const t=j/5,px=x+lean*t,py=y-h*t,side=(i+j)%2?1:-1;
        g.beginPath();g.moveTo(px,py);g.quadraticCurveTo(px+side*21,py-17,px+side*35,py-8);g.quadraticCurveTo(px+side*21,py-3,px,py);g.fill();
      }
    }
  }
  if(section===3){
    // A narrow fall behind the ridge breaks up the bamboo without crossing the path.
    g.fillStyle='#63887c';
    g.beginPath();g.moveTo(962,321);
    g.quadraticCurveTo(984,268,1004,230);g.lineTo(1018,203);
    g.quadraticCurveTo(1045,189,1075,205);
    g.quadraticCurveTo(1108,245,1134,324);g.closePath();g.fill();
    g.fillStyle='#81a696';
    g.beginPath();g.moveTo(996,256);g.lineTo(1018,203);
    g.quadraticCurveTo(1045,189,1075,205);
    g.lineTo(1090,229);g.quadraticCurveTo(1045,213,996,256);g.fill();
    const water=g.createLinearGradient(1000,197,1080,330);
    water.addColorStop(0,'#d6e8d9');water.addColorStop(.64,'#8cc4bd');
    water.addColorStop(1,'#7aaa9a');
    g.fillStyle=water;g.beginPath();g.moveTo(1038,201);
    g.quadraticCurveTo(1027,271,993,330);g.lineTo(1067,331);
    g.quadraticCurveTo(1066,270,1070,205);g.closePath();g.fill();
    g.fillStyle='#83aba0';g.beginPath();
    g.ellipse(1030,330,45,5,0,0,Math.PI*2);g.fill();
    g.strokeStyle='#eff2d875';g.lineWidth=2;
    for(let i=0;i<4;i++){
      g.beginPath();g.moveTo(1042+i*7,218+i*5);
      g.quadraticCurveTo(1038+i*7,271,1016+i*11,318);g.stroke();
    }
  }
  if(section===2||section===3){
    // A branch of the trail recedes into the bamboo behind the arena.
    g.fillStyle='#c5b894';
    g.beginPath();g.moveTo(530,373);
    g.bezierCurveTo(627,306,784,304,910,253);
    g.bezierCurveTo(827,315,729,325,660,373);
    g.closePath();g.fill();
  }
  if(timber){
    const start=boss?260:875;
    g.strokeStyle='#826148';g.lineWidth=11;
    for(const y of [280,310]){
      g.beginPath();g.moveTo(start,y);
      if(boss){g.lineTo(652,y-4);g.moveTo(882,y-6);}
      g.lineTo(W+20,y-10);g.stroke();
    }
    for(let x=start;x<W;x+=24){
      if(boss&&x>635&&x<900)continue;
      const top=260+Math.sin(x*.12)*7;
      g.fillStyle=x%5?'#926c4e':'#77543f';
      g.beginPath();g.moveTo(x,347);g.lineTo(x,top+13);
      g.lineTo(x+8,top);g.lineTo(x+17,top+13);g.lineTo(x+17,347);
      g.closePath();g.fill();
    }
    if(boss){
      g.fillStyle='#6b493b';g.fillRect(641,190,23,158);g.fillRect(869,190,23,158);
      g.fillStyle='#4f5557';
      g.beginPath();g.moveTo(605,195);g.quadraticCurveTo(665,178,698,148);
      g.lineTo(835,148);g.quadraticCurveTo(871,178,929,195);
      g.quadraticCurveTo(769,211,605,195);g.fill();
      g.fillStyle='#b28562';g.fillRect(684,189,165,4);
      for(const [x,side] of [[569,-1],[948,1]]){
        g.fillStyle='#624b3b';g.fillRect(x,192,6,153);
        g.fillStyle='#a54339';g.beginPath();g.moveTo(x+3,204);
        g.quadraticCurveTo(x+side*24,209,x+side*38,202);
        g.lineTo(x+side*35,271);g.quadraticCurveTo(x+side*19,278,x+3,268);
        g.closePath();g.fill();g.strokeStyle='#d7a15b';g.lineWidth=2;g.stroke();
        g.fillStyle='#d9a15b';g.fillRect(x+side*19-3,226,6,23);
      }
    }
    for(const x of boss?[683,851]:[984,1120]){
      const y=boss?252:286;
      const glow=g.createRadialGradient(x,y,4,x,y,52);
      glow.addColorStop(0,'#ffcc6db3');glow.addColorStop(1,'#ffb45000');
      g.fillStyle=glow;g.fillRect(x-52,y-52,104,104);
      const beam=boss?195:274;
      g.strokeStyle='#674632';g.lineWidth=2;
      g.beginPath();g.moveTo(x,beam);g.lineTo(x,y-11);
      g.moveTo(x,y+11);g.lineTo(x,y+19);g.stroke();
      g.fillStyle='#8f4936';g.beginPath();
      g.ellipse(x,y,10,12,0,0,Math.PI*2);g.fill();
      g.fillStyle='#ed9e48';g.beginPath();
      g.ellipse(x,y,8,10,0,0,Math.PI*2);g.fill();
      g.fillStyle='#ffe0a0';g.beginPath();
      g.ellipse(x-1,y-1,3.4,8,.05,0,Math.PI*2);g.fill();
    }
  }
  const road=g.createLinearGradient(0,340,0,610);
  road.addColorStop(0,boss?'#a79070':'#9f9d73');
  road.addColorStop(.27,boss?'#c8ad82':'#bfb189');
  road.addColorStop(1,boss?'#b29977':'#aa9f7c');
  g.fillStyle=road;
  g.beginPath();g.moveTo(0,roadBack(0));
  for(let x=0;x<=W;x+=8)g.lineTo(x,roadBack(x));
  for(let x=W;x>=0;x-=8)g.lineTo(x,roadFront(x));
  g.closePath();g.fill();
  for(const [edge,color] of [[roadBack,'#5f7653'],[roadFront,'#677b51']]){
    g.beginPath();g.moveTo(0,edge(0));
    for(let x=8;x<=W;x+=8)g.lineTo(x,edge(x));
    g.lineWidth=3;g.strokeStyle=color;g.stroke();
  }
  // Muted cel-shaded rock faces stay on the far side of the road.
  for(let i=0;i<(boss?13:27);i++){
    const x=rand()*W,y=roadBack(x)-1-rand()*23;
    const w=18+rand()*46,h=9+rand()*(section===3?39:23);
    g.beginPath();g.moveTo(x-w*.55,y);g.lineTo(x-w*.4,y-h*.68);
    g.lineTo(x+w*.02,y-h);g.lineTo(x+w*.38,y-h*.71);
    g.lineTo(x+w*.58,y);g.closePath();
    g.fillStyle='#768878';g.fill();g.strokeStyle='#526e60';g.lineWidth=1.35;g.stroke();
    g.beginPath();g.moveTo(x-w*.4,y-h*.68);g.lineTo(x+w*.02,y-h);
    g.lineTo(x+w*.38,y-h*.71);g.lineTo(x+w*.09,y-h*.42);
    g.closePath();g.fillStyle='#aab49a';g.fill();
    g.beginPath();g.moveTo(x+w*.09,y-h*.42);g.lineTo(x+w*.38,y-h*.71);
    g.lineTo(x+w*.58,y);g.lineTo(x+w*.18,y);g.closePath();
    g.fillStyle='#607668';g.fill();
  }
  for(let i=0;i<250;i++){
    const x=rand()*W,y=roadBack(x)+9+rand()*(roadFront(x)-roadBack(x)-21);
    g.strokeStyle=i%2?'#b4b19777':'#777f6860';g.lineWidth=1+rand()*2;
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+5,y-2,x+5+rand()*15,y-1);g.stroke();
  }
  if(section>=3){
    for(let i=0;i<19;i++){
      const x=rand()*W,y=(i%2?roadBack(x):roadFront(x))+rand()*15,size=6+rand()*16;
      g.fillStyle=i%3?'#858975':'#92917d';
      g.beginPath();g.moveTo(x-size,y);
      g.quadraticCurveTo(x-size*.25,y-size*.7,x+size*.5,y-size*.48);
      g.lineTo(x+size,y);g.closePath();g.fill();
    }
  }
  g.fillStyle='#487651';
  g.beginPath();g.moveTo(0,651);g.bezierCurveTo(450,675,855,625,W,661);g.lineTo(W,H);g.lineTo(0,H);g.fill();
  // Place the richer silhouettes beyond the walkable road.
  const plants=[
    [92,193,365,563,1000,1170],
    [100,370,478,728,944,1060],
    [127,312,485,675,967,1130],
    [110,298,521,628,782,1185],
    [90,210,335,484,1017,1160]
  ][section-1];
  for(const x of plants){
    const y=roadBack(x)-6;
    for(let i=0;i<7;i++){
      const dx=(i-3)*9+(rand()-.5)*8;
      const h=12+rand()*20;
      g.beginPath();g.moveTo(x,y);
      g.quadraticCurveTo(x+dx*.65,y-h*.8,x+dx,y-h);
      g.quadraticCurveTo(x+dx*.83,y-h*.36,x,y);
      g.fillStyle=['#396446','#5c864e','#88a25a'][i%3];g.fill();
      if(section<=2&&i%3===0){
        g.beginPath();g.ellipse(x+dx,y-h,3,2.3,.2,0,Math.PI*2);
        g.fillStyle=i===0?'#deba69':'#e6cc8f';g.fill();
      }
    }
  }
  for(let i=0;i<22;i++){
    const x=(i+.5)*W/22+(rand()-.5)*20;
    const y=roadFront(x)+27+rand()*94;
    const w=21+rand()*23,h=12+rand()*26;
    g.fillStyle=i%2?'#60854f':'#527e56';
    g.beginPath();g.moveTo(x-w,y);
    g.quadraticCurveTo(x-w*.55,y-h,x,y-h*.56);
    g.quadraticCurveTo(x+w*.55,y-h,x+w,y);g.closePath();g.fill();
  }
  // Large plants are rooted in the near bank below the road and touch controls.
  const banks=[[24,420,751,1263],[22,391,807,1260],[34,441,782,1267],
    [24,522,849,1266],[21,466,806,1265]][section-1];
  for(const [index,x] of banks.entries()){
    const corner=index===0||index===banks.length-1;
    const y=corner?H+2:Math.max(roadFront(x)+98,H-17);
    g.fillStyle='#244f3c52';g.beginPath();
    g.ellipse(x,y-2,corner?67:49,10,0,0,Math.PI*2);g.fill();

    // A stone catches light on top and is half sunk into the bank.
    const size=corner?1.2:1;
    g.save();g.translate(x,y-9);g.scale(size,size);
    g.beginPath();g.moveTo(-43,0);
    g.bezierCurveTo(-40,-12,-32,-17,-24,-29);
    g.quadraticCurveTo(-9,-42,10,-33);
    g.quadraticCurveTo(37,-31,46,-8);
    g.quadraticCurveTo(37,7,4,7);g.quadraticCurveTo(-23,8,-43,0);
    g.fillStyle='#657d67';g.fill();g.strokeStyle='#3d6150';g.lineWidth=2;g.stroke();
    g.beginPath();g.moveTo(-36,-11);g.quadraticCurveTo(-20,-37,-5,-35);
    g.quadraticCurveTo(15,-36,33,-22);g.quadraticCurveTo(5,-26,-10,-15);
    g.quadraticCurveTo(-25,-11,-36,-11);g.fillStyle='#91a078';g.fill();
    g.restore();

    const spread=corner?78:47;
    for(let i=0;i<5;i++){
      const dx=(i-2)*spread/2;
      const h=(corner?52:28)+rand()*(corner?42:18);
      const root=x+(i-2)*3,tip=y-h;
      g.strokeStyle='#a3ab69';g.lineWidth=1.2;g.beginPath();g.moveTo(root,y);
      g.quadraticCurveTo(root+dx*.25,tip+9,root+dx,tip);g.stroke();
      for(let j=1;j<=5;j++){
        const t=j/6,px=root+dx*(.5*t+.5*t*t);
        const py=y-2*(h-9)*(1-t)*t-h*t*t;
        const leaf=(1-t)*16+3;
        for(const side of [-1,1]){
          g.beginPath();g.moveTo(px,py);
          g.quadraticCurveTo(px+side*leaf*.7,py-leaf,px+side*leaf,py-leaf*.65);
          g.quadraticCurveTo(px+side*leaf*.55,py+1,px,py);
          g.fillStyle=side<0?'#578b57':'#77a361';g.fill();
        }
      }
    }
  }
  return layer;
}
function inkShape(points,fill){
  ctx.beginPath();ctx.moveTo(...points[0]);
  for(const point of points.slice(1))ctx.lineTo(...point);
  ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle='#26313a';ctx.lineWidth=2;ctx.stroke();
}
function inkLimb(points,width,color){
  ctx.beginPath();ctx.moveTo(...points[0]);
  for(const point of points.slice(1))ctx.lineTo(...point);
  ctx.strokeStyle='#26313a';ctx.lineWidth=width+4;ctx.stroke();
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
// The sprite is anchored to the same ground point as the Canvas figure.
const swordsmanFrames={
  idle:[[2,2,98,161,59,161],[212,2,99,161,60,161],[422,2,100,162,61,161],[632,2,101,162,61,162],[842,2,100,161,61,161],[1052,2,100,160,61,160],[2,192,100,159,60,159],[212,192,99,159,59,158]],
  run:[[422,192,109,161,56,161],[632,192,106,161,61,160],[842,192,99,162,59,161],[1052,192,101,162,64,162],[2,382,109,162,57,162],[212,382,106,161,62,161],[422,382,100,162,59,162],[632,382,103,160,65,160]],
  attack:[[842,382,119,157,38,157],[1052,382,130,169,29,169],[2,572,148,175,28,175],[212,572,171,157,23,156],[422,572,174,149,30,149],[632,572,140,159,40,159]],
  attack2:[[842,572,141,160,43,159],[1052,572,141,151,39,150],[2,762,162,154,29,153],[212,762,151,168,26,167],[422,762,128,183,33,182],[632,762,132,171,37,170]],
  attack3:[[842,762,144,165,37,165],[1052,762,140,165,31,165],[2,952,198,156,25,156],[212,952,195,153,25,153],[422,952,147,162,28,162],[632,952,143,164,34,164]]
};
const swordsmanSprite=new Image();
let swordsmanSpriteReady=false,swordAttackStage=0,swordAttackFace=1,swordDodgeFace=1;
swordsmanSprite.onload=()=>{swordsmanSpriteReady=true};
deferA459GameImage(swordsmanSprite,'assets/swordsman-a430.webp');
const swordsmanDodgeFrames=[[0,0,94,144,51,143],[150,0,127,128,72,127],[300,0,115,104,60,103],[0,180,102,119,52,118],[150,180,101,130,60,129],[300,180,100,145,54,144]];
const swordsmanDodgeSprite=new Image();
let swordsmanDodgeReady=false;
swordsmanDodgeSprite.onload=()=>{swordsmanDodgeReady=true};
deferA459GameImage(swordsmanDodgeSprite,'assets/swordsman-dodge.webp');
const swordsmanSkillFrames=[[[0,0,68,155,48,154],[210,0,68,160,49,159],[420,0,75,156,49,155],[0,190,76,157,49,156],[210,190,74,155,49,154],[420,190,69,155,49,154]],[[0,380,162,126,92,125],[210,380,140,119,70,118],[420,380,162,113,70,112],[0,570,140,117,70,116],[210,570,182,117,74,116],[420,570,141,130,70,128]]];
const swordsmanSkillSprite=new Image();
let swordsmanSkillReady=false;
swordsmanSkillSprite.onload=()=>{swordsmanSkillReady=true};
deferA459GameImage(swordsmanSkillSprite,'assets/swordsman-skills.webp');

// M7-A: female locomotion sheets, activated only when both assets are valid.
let a459VisualSex='男';
const a459FemaleIdle=new Image(),a459FemaleWalk=new Image();
deferA459GameImage(a459FemaleIdle,'assets/female-swordswoman-m7-idle.png');
deferA459GameImage(a459FemaleWalk,'assets/female-swordswoman-m7-walk.png');
const a459RunImages = {};
for (const sex of ['男','女']) {
 const image = a459RunImages[sex] = new Image();
 deferA459GameImage(image,'assets/'+a459RunAnimation.clip(sex).file);
}
// Source frames have different transparent top margins. Normalize their
// visible height to the original swordsman's 81-unit height and plant the feet.
const a459FemaleFrameWidth=224,a459FemaleFrameHeight=280,a459FemaleBaseline=274;
const a459FemaleIdleTops=[28,56,51,26];
const a459FemaleWalkTops=[16,40,40,35,43,43,55,16];
// M8-B: shared sprite rendering; frame selection and combat timing remain unchanged.
function a459DrawActorFrame(sprite,rect,face,scale=.5,lift=0){
 const [sx,sy,w,h,root,sole]=rect;
 ctx.save();ctx.translate(p.x,p.y+33);ctx.scale(face,1);
 ctx.fillStyle='#26362e55';ctx.beginPath();ctx.ellipse(0,0,30,9,0,0,Math.PI*2);ctx.fill();
 ctx.scale(spriteZoom*spriteAspect,spriteZoom);
 ctx.drawImage(sprite,sx,sy,w,h,-root*scale,-sole*scale-lift,w*scale,h*scale);
 ctx.restore();
}
function drawA459FemaleLocomotion(){
 if(a459VisualSex!=='女'||p.dodgeT>0||wolfDash||p.attT>0)return false;
 if(a459FemaleIdle.naturalWidth!==896||a459FemaleIdle.naturalHeight!==280||
    a459FemaleWalk.naturalWidth!==1792||a459FemaleWalk.naturalHeight!==280)return false;
 const moving=Math.hypot(joy.dx,joy.dy)>.08;
 const sheet=moving?a459FemaleWalk:a459FemaleIdle;
 const tops=moving?a459FemaleWalkTops:a459FemaleIdleTops;
 // M7-A1: hold a stable idle pose until aligned breathing frames are available.
 const frame=moving?Math.floor(last/80)%tops.length:0;
 const scale=81/(a459FemaleBaseline-tops[frame]);
 a459DrawActorFrame(sheet,[frame*a459FemaleFrameWidth,0,a459FemaleFrameWidth,a459FemaleFrameHeight,134,a459FemaleBaseline],p.face,scale);
 return true;
}
function drawSwordsman(){
  const moving=Math.hypot(joy.dx,joy.dy)>.08;
  const runImage=a459RunImages[a459VisualSex];
  if(moving&&p.attT<=0&&p.dodgeT<=0&&!wolfDash&&a459RunAnimation.ready(runImage)){
    const clip=a459RunAnimation.clip(a459VisualSex);
    // The sheets already encode airborne frames above their fixed sole baseline.
    a459DrawActorFrame(runImage,a459RunAnimation.frame(clip,last),p.face,clip.scale);
    return;
  }
  if(drawA459FemaleLocomotion())return;
  const dodging=p.dodgeT>0||!!wolfDash;
  const swordSwing=p.attT>0&&swordAttackStage>0;
  if(!swordsmanSpriteReady){
    drawSwordsmanFallback();
    return;
  }
  let frames=swordsmanFrames[moving?'run':'idle'];
  let frame=Math.floor(last/(moving?80:140))%frames.length;
  let sprite=swordsmanSprite;
  if(dodging){
    const progress=clamp(1-p.dodgeT/.32,0,1);
    if(swordsmanDodgeReady){
      sprite=swordsmanDodgeSprite;
      frames=swordsmanDodgeFrames;
      frame=Math.min(frames.length-1,Math.floor(progress*frames.length));
    }else{
      frames=swordsmanFrames.run;
      frame=[1,2,3,4,5][Math.min(4,Math.floor(progress*5))];
    }
  }else if(swordSwing){
    const sequence=['attack','attack2','attack3','attack','attack2'][swordAttackStage-1];
    frames=swordsmanFrames[sequence];
    const dedicatedSkill=swordAttackStage>=4&&swordsmanSkillReady;
    if(dedicatedSkill){
      sprite=swordsmanSkillSprite;
      frames=swordsmanSkillFrames[swordAttackStage-4];
    }
    const duration=swordAttackStage===5?.52:swordAttackStage===4?.44:.2;
    const progress=clamp(1-p.attT/duration,0,1);
    const frameEnds=dedicatedSkill?[.13,.27,.42,.59,.79,1]:[.12,.24,.37,.55,.76,1];
    const index=frameEnds.findIndex(end=>progress<end);
    frame=index<0?frames.length-1:index;
  }
  const [sx,sy,w,h,root,sole]=frames[frame];
  const airborne=frames===swordsmanDodgeFrames?frame===2:frames===swordsmanFrames.run&&(frame===3||frame===7);
  const lift=airborne?2:0;
  a459DrawActorFrame(sprite,[sx,sy,w,h,root,sole],dodging?swordDodgeFace:swordSwing?swordAttackFace:p.face,.5,lift);

}
const rangerFrames=[[[0,0,91,164,38,163],[220,0,91,165,38,164],[440,0,92,163,38,162],[0,190,130,155,69,154],[220,190,105,132,44,131],[440,190,134,154,73,153]],[[0,380,92,163,35,162],[220,380,93,163,36,162],[440,380,109,163,42,162],[0,570,110,163,45,162],[220,570,108,163,47,162],[440,570,92,163,34,162]]];
const rangerSprite=new Image();
let rangerSpriteReady=false,rangerRapid=false,rangerShotFace=1;
rangerSprite.onload=()=>{rangerSpriteReady=true};
deferA459GameImage(rangerSprite,'assets/ranger-a433.webp');

const classDodgeFrames=[[[0,0,95,144,42,143],[190,0,98,145,47,144],[380,0,98,148,46,147],[0,170,93,151,43,150],[190,170,90,154,43,153],[380,170,95,163,41,162]],[[0,340,124,144,52,143],[190,340,140,133,64,132],[380,340,157,115,62,114],[0,510,135,138,58,137],[190,510,133,149,60,148],[380,510,128,164,53,163]]];
const classDodgeSprite=new Image();
let classDodgeReady=false;
classDodgeSprite.onload=()=>{classDodgeReady=true};
deferA459GameImage(classDodgeSprite,'assets/ranger-spearman-dodge-a434.webp');

function drawRanger(){
  const dodging=p.dodgeT>0||!!wolfDash;
  const shooting=!dodging&&p.attT>0;
  const moving=Math.hypot(joy.dx,joy.dy)>.08;
  let facing=p.face,lift=0;
  let frames=rangerFrames[0],frame=Math.floor(last/160)%3;
  let sprite=rangerSprite;
  if(dodging){
    facing=swordDodgeFace;
    const progress=clamp(1-p.dodgeT/.32,0,1);
    if(classDodgeReady){
      frames=classDodgeFrames[0];
      sprite=classDodgeSprite;
      frame=Math.min(frames.length-1,Math.floor(progress*frames.length));
    }else{
      frame=3+Math.min(2,Math.floor(progress*3));
    }
    lift=classDodgeReady?(frame===2?3:0):(frame===4?2:0);
  }else if(shooting){
    facing=rangerShotFace;
    frames=rangerFrames[1];
    const duration=rangerRapid?.56:.42;
    const elapsed=clamp(duration-p.attT,0,duration);
    // Projectiles are released on the existing combat timing.
    const burstPhase=rangerRapid&&elapsed<.28?elapsed%.14:elapsed-(rangerRapid?.28:0);
    frame=burstPhase<.055?4:burstPhase<.10?5:rangerRapid&&elapsed<.28?3:0;
  }else if(moving){
    frame=3+Math.floor(last/100)%3;
    lift=frame===4?2:0;
  }
  const [sx,sy,w,h,root,sole]=frames[frame];
  a459DrawActorFrame(sprite,[sx,sy,w,h,root,sole],facing,.5,lift);

}

const spearmanFrames=[[[0,0,123,163,43,162],[220,0,123,162,44,161],[440,0,126,161,48,160],[0,190,146,149,69,148],[220,190,136,130,63,129],[440,190,145,148,71,147]],[[0,380,129,157,58,156],[220,380,186,150,68,149],[440,380,146,155,54,154],[0,570,152,147,61,146],[220,570,199,130,64,128],[440,570,131,163,42,162]]];
const spearmanSprite=new Image();
let spearmanSpriteReady=false,spearmanSweep=false,spearmanAttackFace=1;
spearmanSprite.onload=()=>{spearmanSpriteReady=true};
deferA459GameImage(spearmanSprite,'assets/spearman-a433.webp');

function advanceClassDodgeMove(){
  const step=classDodgeMove;
  const time=step.ranger?clamp((.32-p.dodgeT)/.25,0,1):clamp((.265-p.dodgeT)/.225,0,1);
  const progress=step.ranger?1-(1-time)*(1-time):time*time*(3-2*time);
  const advance=progress-step.progress;
  const beforeX=p.x,beforeY=p.y;
  p.x=clamp(p.x+step.delta*advance,70,1210);
  p.y=clamp(p.y+step.deltaY*advance,185,555);
  keepOnRoad(p,33,70,1210);
  if(beforeX!==p.x||beforeY!==p.y){
    if(step.wolf)fx.push({x:(beforeX+p.x)/2,y:(beforeY+p.y)/2,t:.3,max:.3,wolfTrail:true,face:step.direction});
    if(step.water)for(let i=0;i<4;i++){
      const mark=i/3;
      if((i===0&&step.progress===0)||step.progress<mark&&progress>=mark){
        fx.push({x:step.fromX+step.delta*mark,y:step.fromY+step.deltaY*mark,t:.48,max:.48,waterTrail:true});
      }
    }
  }
  step.progress=progress;
  if(p.dodgeT<=0)classDodgeMove=null;
}

function drawSpearman(){
  const dodging=p.dodgeT>0||!!wolfDash;
  const moving=Math.hypot(joy.dx,joy.dy)>.08;
  let frames=spearmanFrames[0],frame=Math.floor(last/160)%3;
  let face=p.face;
  let sprite=spearmanSprite;
  if(dodging){
    face=swordDodgeFace;
    const progress=clamp(1-p.dodgeT/.32,0,1);
    if(classDodgeReady){
      frames=classDodgeFrames[1];
      sprite=classDodgeSprite;
      frame=Math.min(frames.length-1,Math.floor(progress*frames.length));
    }else{
      frame=3+Math.min(2,Math.floor(progress*3));
    }
  }else if(p.attT>0){
    face=spearmanAttackFace;
    const duration=spearmanSweep?.58:.48;
    const progress=clamp(1-p.attT/duration,0,1);
    frames=spearmanFrames[1];
    frame=(spearmanSweep?3:0)+(progress<.20?0:progress<.64?1:2);
  }else if(moving){
    frame=3+Math.floor(last/95)%3;
  }
  const [sx,sy,w,h,root,sole]=frames[frame];
  const lift=dodging&&frames===classDodgeFrames[1]?[0,1,7,4,0,0][frame]:
    frames===spearmanFrames[0]&&frame===4?2:0;
  a459DrawActorFrame(sprite,[sx,sy,w,h,root,sole],face,.5,lift);

}

const playerHurtFrames=[[0,0,117,156,71,155],[210,0,131,153,58,152],[420,0,135,153,46,152],[0,190,103,163,52,162],[210,190,97,162,43,161],[420,190,142,163,57,162]];
const playerHurtSprite=new Image();
let playerHurtReady=false;
playerHurtSprite.onload=()=>{playerHurtReady=true};
deferA459GameImage(playerHurtSprite,'assets/class-hurt-a437.webp');

function drawPlayerHurt(){
  if(!playerHurtReady||playerHurtT<=0||p.dodgeT>0||wolfDash)return false;
  const column=playerJob==='劍俠'?0:playerJob==='遊俠'?1:2;
  const row=playerHurtT>.09?0:1;
  const [sx,sy,w,h,root,sole]=playerHurtFrames[column+row*3];
  ctx.save();
  ctx.translate(p.x,p.y+33);ctx.scale(playerHurtFace,1);
  ctx.fillStyle='#26362e55';
  ctx.beginPath();ctx.ellipse(0,0,30,9,0,0,Math.PI*2);ctx.fill();
  ctx.scale(spriteZoom*spriteAspect,spriteZoom);
  ctx.drawImage(playerHurtSprite,sx,sy,w,h,-root/2,-sole/2,w/2,h/2);
  ctx.restore();
  return true;
}

const banditFrames=[[[0,0,60,159,30,158],[210,0,95,157,48,156],[420,0,98,157,48,156],[0,190,106,155,52,154],[210,190,150,151,63,150],[420,190,103,150,46,149]],[[0,380,93,165,49,164],[210,380,122,154,63,153],[420,380,99,170,49,169],[0,570,145,138,72,137],[210,570,106,128,55,127],[420,570,134,145,66,144]]];
const banditSprite=new Image();
let banditSpriteReady=false;
banditSprite.onload=()=>{banditSpriteReady=true};
deferA459GameImage(banditSprite,'assets/bandits-a438.webp');
const banditRunFrames=[[2,2,127,155,64,153],[162,2,80,156,49,156],[322,2,87,157,56,155],[2,174,131,156,66,154],[162,174,90,156,59,156],[322,174,93,152,61,149]];
const banditScale=.49;
// Distances in atlas pixels, measured from the planted boot in each half-stride.
const banditRunFrameEnds=[22,68,98,120,166,196];
const banditRunCycle=banditRunFrameEnds[banditRunFrameEnds.length-1];
const banditRunSprite=new Image();
let banditRunReady=false;
banditRunSprite.onload=()=>{banditRunReady=true};
deferA459GameImage(banditRunSprite,'assets/bandit-run-a450.webp');


const banditArcherFrames=[[0,0,86,160,32,159],[160,0,102,153,47,152],[320,0,125,163,43,162],[0,180,114,162,48,162],[160,180,94,152,41,151],[320,180,88,159,33,159]];
const banditArcherSprite=new Image();
let banditArcherReady=false;
banditArcherSprite.onload=()=>{banditArcherReady=true};
deferA459GameImage(banditArcherSprite,'assets/bandit-archer-a440.webp');
const archerRunFrames=[[2,2,110,155,55,153],[162,2,86,155,41,155],[322,2,110,155,59,153],[2,174,118,155,61,153],[162,174,90,155,41,155],[322,174,109,155,58,153]];
// Keep the calibrated stride length while distributing the poses more evenly.
const archerRunFrameEnds=[26,60,97,123,157,194];
const archerFootPlant=[0,1.2,2.5,0,1.2,2.5];
const archerRunCycle=archerRunFrameEnds[archerRunFrameEnds.length-1];
const archerRunSprite=new Image();
let archerRunReady=false;
archerRunSprite.onload=()=>{archerRunReady=true};
deferA459GameImage(archerRunSprite,'assets/bandit-archer-run-a452.webp');


// Measure actual movement after terrain and combat updates settle.
const enemyMotion=new WeakMap();
function trackEnemyMotion(e){
  let motion=enemyMotion.get(e);
  if(!motion){
    motion={x:e.x,y:e.y,time:last,face:p.x<e.x?-1:1,phase:0,runDistance:0,pace:0,lean:0,lift:0};
    enemyMotion.set(e,motion);
    return motion;
  }
  const dt=clamp((last-motion.time)/1000,0,.05);
  motion.dt=dt;
  const dx=e.x-motion.x,dy=e.y-motion.y;
  const step=Math.hypot(dx,dy);
  const acting=e.hit>0||e.down>0||e.aimT>0||e.warn>0||e.artStrike>0||e.chargeWarn>0||e.chargeT>0;
  if(Math.abs(p.x-e.x)>12&&!acting)motion.face=p.x<e.x?-1:1;
  const pace=!acting&&dt>0&&step<18?clamp(step/dt/85,0,1):0;
  motion.pace+=(pace-motion.pace)*(1-Math.exp(-dt*17));
  if(pace>0){
    motion.phase=(motion.phase+step/(e.boss||e.archer?11:22))%2;
    if(!e.boss){
      const spriteStep=Math.hypot(dx/spriteAspect,dy)/(banditScale*spriteZoom);
      const cycle=e.archer?archerRunCycle:banditRunCycle;
      const retreat=e.archer&&dx*(p.x-motion.x)+dy*(p.y-motion.y)<0;
      motion.runDistance=(motion.runDistance+(retreat?-spriteStep:spriteStep)+cycle)%cycle;
    }
  }
  if(acting||motion.pace<.025)motion.runDistance=0;
  if(motion.pace<.025)motion.phase=0;
  const targetLean=pace>0&&Math.abs(dx)>.03?Math.sign(dx)*motion.pace*.045:0;
  motion.lean+=(targetLean-motion.lean)*(1-Math.exp(-dt*15));
  motion.lift=Math.abs(Math.sin(motion.phase*Math.PI))*1.8*motion.pace;
  motion.x=e.x;motion.y=e.y;motion.time=last;
  return motion;
}

function drawBanditArcher(e){
  const aiming=e.aimT>0,firing=e.artStrike>0;
  const motion=trackEnemyMotion(e);
  const hurt=e.hit>0||e.down>0;
  const dt=motion.dt||0;
  if(hurt||firing)motion.archerStepping=false;
  else if(!aiming&&motion.pace>.23)motion.archerStepping=true;
  else if(motion.pace<.12)motion.archerStepping=false;

  // The aiming line still appears immediately. Let the body settle briefly first.
  if(aiming){
    if(!motion.archerAiming)motion.archerSettle=motion.archerStepping?.065:0;
    else motion.archerSettle=Math.max(0,motion.archerSettle-dt);
  }else motion.archerSettle=0;
  motion.archerAiming=aiming;
  if(aiming||hurt||firing)motion.archerStepping=false;

  const running=motion.archerStepping&&archerRunReady;
  const frame=running?archerRunFrameEnds.findIndex(end=>motion.runDistance<end):
    hurt?4:aiming?(motion.archerSettle>0?5:2):firing?3:motion.archerStepping?1:0;
  const [sx,sy,w,h,root,sole]=(running?archerRunFrames:banditArcherFrames)[frame];
  let lift=0,tilt=0;
  if(running){
    const from=frame?archerRunFrameEnds[frame-1]:0;
    const t=(motion.runDistance-from)/(archerRunFrameEnds[frame]-from);
    const next=(frame+1)%archerRunFrames.length;
    // Shift the vertical anchor continuously across the contact and push-off poses.
    lift=(archerFootPlant[frame]*(1-t)+archerFootPlant[next]*t)*motion.pace;
    tilt=motion.lean*.65;
  }
  motion.archerLift=(motion.archerLift||0)+(lift-(motion.archerLift||0))*(1-Math.exp(-dt*24));
  motion.archerTilt=(motion.archerTilt||0)+(tilt-(motion.archerTilt||0))*(1-Math.exp(-dt*20));
  const face=aiming||firing?(e.artFace||motion.face):motion.face;
  const scale=banditScale*spriteZoom;
  ctx.save();
  if(aiming){
    ctx.strokeStyle='#f98b65b3';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x+e.aimX*460,e.y+e.aimY*460);ctx.stroke();
  }
  ctx.translate(e.x,e.y+43);
  ctx.fillStyle='#201b164d';ctx.beginPath();ctx.ellipse(0,0,21,7,0,0,Math.PI*2);ctx.fill();
  ctx.rotate(motion.archerTilt);
  ctx.scale(face*spriteAspect,1);
  ctx.drawImage(running?archerRunSprite:banditArcherSprite,
    sx,sy,w,h,-root*scale,-sole*scale-motion.archerLift,w*scale,h*scale);
  ctx.restore();
}

function drawBandit(e){
  const motion=trackEnemyMotion(e);
  const face=motion.face;
  const moving=motion.pace>.25;
  let index=0,drawFace=face,runFrame=-1;
  if(e.boss){
    if(e.chargeT>0||e.chargeWarn>0){
      index=e.chargeT>0?5:4;
      drawFace=Math.abs(e.chargeDX)>.01?Math.sign(e.chargeDX):e.artFace||face;
    }else if(e.warn>0||e.artStrike>0){
      index=e.warn>0?2:3;
      drawFace=e.artFace||face;
    }else if(moving){
      index=Math.floor(motion.phase);
    }
  }else if(e.hit>0||e.down>0){
    index=5;
  }else if(e.artStrike>0){
    index=e.artStrike>.08?4:3;
    drawFace=e.artFace||face;
  }else if(moving){
    if(banditRunReady)runFrame=banditRunFrameEnds.findIndex(end=>motion.runDistance<end);
    else index=1+Math.floor(motion.phase);
  }
  const frames=runFrame>=0?banditRunFrames:banditFrames[e.boss?1:0];
  const [x,y,w,h,root,sole]=frames[runFrame>=0?runFrame:index];
  const lift=runFrame>=0?0:motion.lift;
  const scale=e.boss?.64:banditScale;
  ctx.save();
  ctx.translate(e.x,e.y+(e.boss?52:43));
  ctx.fillStyle='#201b164d';ctx.beginPath();
  ctx.ellipse(0,0,e.boss?31:21,e.boss?10:7,0,0,Math.PI*2);ctx.fill();
  if(runFrame<0)ctx.rotate(motion.lean);
  ctx.scale(drawFace,1);
  if(e.hit>0)ctx.globalAlpha=1-.2*clamp(e.hit/.11,0,1);
  ctx.scale(spriteZoom*spriteAspect,spriteZoom);
  ctx.drawImage(runFrame>=0?banditRunSprite:banditSprite,x,y,w,h,-root*scale,-sole*scale-lift,w*scale,h*scale);
  ctx.restore();
}

function drawSwordsmanFallback(){
  const moving=Math.hypot(joy.dx,joy.dy)>.08;
  const dodging=p.dodgeT>0||!!wolfDash;
  const attacking=p.attT>0&&!dodging;
  const phase=last*(moving?.021:.004);
  const stride=moving&&!attacking&&!dodging?Math.sin(phase):0;
  const bob=attacking?0:moving?Math.abs(stride)*-3:Math.sin(phase)*1.4;
  const lean=dodging?14:moving?5:0;
  ctx.save();ctx.translate(p.x,p.y);ctx.scale(p.face,1);
  ctx.lineJoin='round';ctx.lineCap='round';
  ctx.fillStyle='#26362e55';ctx.beginPath();ctx.ellipse(0,33,30,9,0,0,Math.PI*2);ctx.fill();
  if(dodging){inkLimb([[-37,0],[-17,2]],2,'#e5e8db');inkLimb([[-48,14],[-24,15]],2,'#e5e8db')}
  const hip=[-4,7+bob],chest=[lean,-19+bob+(dodging?8:0)];
  const footA=[stride*17+(dodging?-24:0),32-Math.max(0,stride)*7];
  const footB=[-stride*17+(dodging?17:0),32+Math.min(0,stride)*7];
  inkLimb([hip,[footA[0]*.62-5,20+bob],footA],8,'#43505a');
  inkLimb([hip,[footB[0]*.62+4,21+bob],footB],9,'#566673');
  inkLimb([footA,[footA[0]+8,footA[1]]],6,'#3b4247');
  inkLimb([footB,[footB[0]+8,footB[1]]],6,'#3b4247');
  inkShape([[chest[0]-12,chest[1]],[chest[0]+9,chest[1]-1],[7,8+bob],[3,17+bob],[-18,16+bob],[-14,3+bob]],'#758d9d');
  inkLimb([[chest[0]-7,chest[1]+5],[-14-stride*8,-4+bob]],7,'#536c7e');
  inkShape([[chest[0]-7,chest[1]-1],[chest[0]+6,chest[1]],[0,4+bob],[-7,0+bob]],'#a4b1b2');
  inkLimb([[-12,6+bob],[7,6+bob]],4,'#5a4e49');
  const hx=chest[0]+2,hy=chest[1]-12;
  inkShape([[hx-8,hy-7],[hx+5,hy-7],[hx+9,hy+1],[hx+12,hy+4],[hx+8,hy+6],[hx+7,hy+10],[hx-5,hy+9],[hx-9,hy+1]],'#e5c6a7');
  inkShape([[hx-10,hy+6],[hx-12,hy-6],[hx-7,hy-12],[hx+3,hy-12],[hx+9,hy-7],[hx+6,hy-3],[hx-2,hy-6],[hx-5,hy+5]],'#33383c');
  inkShape([[hx-12,hy-5],[hx-18,hy-6],[hx-20,hy-12],[hx-14,hy-16],[hx-9,hy-10]],'#33383c');
  inkLimb([[hx+5,hy],[hx+7,hy]],1,'#30353b');
  const swing=attacking?Math.max(0,Math.min(1,1-p.attT/.2)):0;
  const hand=[chest[0]+(attacking?15+9*swing:12-stride*5),chest[1]+(attacking?-8+20*swing:16)];
  inkLimb([[chest[0]+4,chest[1]+3],[hand[0]-5,hand[1]+5],hand],8,'#8198a5');
  inkLimb([hand,[hand[0]+2,hand[1]]],5,'#e5c6a7');
  ctx.save();ctx.translate(...hand);ctx.rotate(attacking?-1.5+2.4*swing:dodging?-.08:.34);
  inkShape([[4,-3],[35,-2],[43,0],[35,2],[4,3]],'#d3d9da');
  inkLimb([[-6,0],[4,0]],3,'#564d49');inkLimb([[4,-6],[4,6]],2,'#8a8072');
  ctx.restore();ctx.restore();
}
function drawStageExit(){
  if(!stageExitOpen())return;
  const {x,y,halfHeight}=stageExit;
  ctx.save();

  const ground=ctx.createRadialGradient(1220,y+22,5,1220,y+22,111);
  ground.addColorStop(0,'#ffdd8970');
  ground.addColorStop(.6,'#ffd97828');
  ground.addColorStop(1,'#ffcf6e00');
  ctx.fillStyle=ground;
  ctx.beginPath();ctx.ellipse(1220,y+22,111,halfHeight*.57,0,0,Math.PI*2);ctx.fill();

  ctx.textAlign='center';
  ctx.font='bold 22px sans-serif';
  ctx.lineWidth=4;
  ctx.strokeStyle='#3d3024d9';
  ctx.strokeText('前往 '+stageLabel(stage+1).split(' ')[0],1175,y-20);
  ctx.fillStyle='#fff0bd';
  ctx.fillText('前往 '+stageLabel(stage+1).split(' ')[0],1175,y-20);

  const phase=(last%1150)/1150;
  ctx.strokeStyle='#ffe2a0';
  ctx.lineWidth=5;
  ctx.lineCap='round';
  ctx.lineJoin='round';
  for(let i=0;i<3;i++){
    const t=(phase+i/3)%1;
    const arrowX=x-39+t*121;
    ctx.globalAlpha=.25+.7*Math.sin(t*Math.PI);
    ctx.beginPath();
    ctx.moveTo(arrowX-8,y+6);
    ctx.lineTo(arrowX+5,y+17);
    ctx.lineTo(arrowX-8,y+28);
    ctx.stroke();
  }
  ctx.restore();
}
function hudPanel(x,y,w,h,selected=false){
  ctx.beginPath();ctx.roundRect(x,y,w,h,12);
  ctx.fillStyle=selected?'#294737f5':'#142420ed';ctx.fill();
  ctx.strokeStyle=selected?'#eed292':'#d7b77d99';ctx.lineWidth=selected?2.5:1.5;ctx.stroke();
}
function hudMeter(x,y,w,h,value,max,color){
  ctx.fillStyle='#0f1716';
  ctx.beginPath();ctx.roundRect(x,y,w,h,h/2);ctx.fill();
  const filled=w*clamp(value/max,0,1);
  if(filled<=0)return;
  ctx.fillStyle=color;
  ctx.beginPath();ctx.roundRect(x,y,filled,h,Math.min(h,filled)/2);ctx.fill();
}
// Paint at native pixel size once, then draw with nearest-neighbor scaling.
function paintCombatMenuArt(id){
  const surface=document.createElement('canvas');
  surface.width=surface.height=24;
  const g=surface.getContext('2d');
  const ink='#18201f';
  function shape(color,points){
    g.fillStyle=color;g.beginPath();g.moveTo(...points[0]);
    for(const point of points.slice(1))g.lineTo(...point);
    g.closePath();g.fill();
  }
  function block(color,x,y,w,h){g.fillStyle=color;g.fillRect(x,y,w,h);}
  if(id==='martial'){
    shape(ink,[[3,4],[16,1],[21,4],[21,19],[17,22],[3,22],[1,19],[1,7]]);
    shape('#c39a61',[[3,17],[17,15],[20,16],[20,19],[17,21],[3,21]]);
    shape('#f5dca2',[[4,17],[17,16],[20,16],[17,19],[4,20]]);
    shape('#316270',[[3,6],[16,3],[19,5],[19,16],[16,18],[3,19]]);
    shape('#589098',[[3,6],[16,3],[19,5],[16,6],[3,8]]);
    shape('#243c43',[[3,8],[6,7],[6,18],[3,19]]);
    block('#dcb777',4,9,3,1);block('#dcb777',4,13,3,1);block('#dcb777',4,17,3,1);
    block('#f4d9a1',12,6,4,8);block('#bd925d',13,7,2,1);
    block('#8b6548',13,10,2,1);block('#8b6548',13,12,2,1);
    block('#9d4335',15,16,2,4);block('#e58359',15,16,1,2);
    block('#89b9ae',8,6,3,1);block('#7fa5a1',16,13,2,1);
    block('#f9e7b9',7,18,7,1);
  }else{
    shape(ink,[[3,9],[6,6],[9,6],[6,2],[10,1],[13,3],[17,1],[19,3],[16,7],
      [21,10],[23,14],[22,19],[19,22],[5,22],[2,19],[1,15]]);
    shape('#8a563d',[[3,11],[7,7],[16,7],[20,10],[22,14],[21,19],[18,21],[6,21],[3,18]]);
    shape('#b77c50',[[4,11],[8,8],[15,8],[18,10],[19,14],[17,19],[7,20],[3,17]]);
    shape('#e3b476',[[5,11],[9,8],[14,9],[15,12],[12,13],[9,12],[6,17],[4,16]]);
    shape('#d59b62',[[8,3],[10,2],[13,4],[16,3],[17,3],[15,7],[10,7]]);
    shape('#784736',[[16,9],[17,10],[20,14],[19,17],[18,14]]);
    block('#e9ca89',8,7,9,2);block('#a34937',12,8,4,2);
    shape('#b44d3a',[[13,9],[15,9],[17,13],[16,16],[14,13]]);
    block('#f1be7e',6,16,2,1);block('#f6cc89',7,10,3,1);
    block('#d9935d',9,17,4,1);block('#da7350',15,11,1,2);
  }
  return surface;
}
const combatMenuArt=Object.fromEntries(combatMenuIcons.map(({id})=>[id,paintCombatMenuArt(id)]));

function drawCombatMenuIcon({id,x,label},y){
  const selected=id==='quest'?questOpen&&!questNPC:id==='map'?worldMapOpen:id==='martial'?martialOpen:id==='bag'?bagOpen:false;
  hudPanel(x-35,y-35,70,70,selected);
  ctx.save();
  ctx.translate(x,y);
  ctx.imageSmoothingEnabled=false;
  if(id==='character'){
    ctx.strokeStyle='#f4ddb0';ctx.lineWidth=3;ctx.lineCap='round';
    ctx.beginPath();ctx.arc(0,-10,9,Math.PI,0);ctx.stroke();
    ctx.beginPath();ctx.moveTo(-17,9);ctx.quadraticCurveTo(-17,-1,0,-1);ctx.quadraticCurveTo(17,-1,17,9);ctx.stroke();
  }else if(id==='quest'){
    ctx.strokeStyle='#f4ddb0';ctx.lineWidth=3;ctx.lineCap='round';
    ctx.beginPath();ctx.roundRect(-15,-27,30,39,3);ctx.stroke();
    for(const lineY of [-17,-8,1]){
      ctx.beginPath();
      ctx.moveTo(-8,lineY);ctx.lineTo(-6,lineY);
      ctx.moveTo(-1,lineY);ctx.lineTo(8,lineY);ctx.stroke();
    }
  }else if(id==='map'){ctx.strokeStyle='#f4ddb0';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-19,-23);ctx.lineTo(-6,-29);ctx.lineTo(7,-23);ctx.lineTo(19,-29);ctx.lineTo(19,8);ctx.lineTo(7,14);ctx.lineTo(-6,8);ctx.lineTo(-19,14);ctx.closePath();ctx.stroke();for(const x of [-6,7]){ctx.beginPath();ctx.moveTo(x,-25);ctx.lineTo(x,10);ctx.stroke()}}else ctx.drawImage(combatMenuArt[id],-22,-31,44,44);
  ctx.font=id==='character'?'bold 12px sans-serif':'bold 15px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='#f4ddb0';ctx.fillText(label,0,23);
  if(id==='martial'&&martialPoints>0){
    ctx.fillStyle='#ffca78';ctx.beginPath();ctx.arc(26,-25,4,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
}
function drawCombatMenu(){
  if(win||gameOver)return;
  const x=combatMenuToggleX,y=combatMenuY;
  ctx.save();
  if(combatMenuExpanded){
    const left=combatMenuIcons[0].x-47;
    hudPanel(left,y-42,1166-left,84);
    for(const menu of combatMenuIcons)drawCombatMenuIcon(menu,y);
  }
  hudPanel(x-31,y-28,62,56,combatMenuExpanded);
  ctx.translate(x,y);
  ctx.strokeStyle='#f8dfad';ctx.lineWidth=2.5;ctx.lineCap='round';
  if(combatMenuExpanded){
    ctx.beginPath();ctx.moveTo(-8,-8);ctx.lineTo(8,8);
    ctx.moveTo(8,-8);ctx.lineTo(-8,8);ctx.stroke();
  }else{
    for(const [dx,dy] of [[-7,-7],[7,-7],[-7,7],[7,7]]){
      ctx.beginPath();ctx.moveTo(dx,dy-5);ctx.lineTo(dx+5,dy);
      ctx.lineTo(dx,dy+5);ctx.lineTo(dx-5,dy);ctx.closePath();
      ctx.fillStyle=dy<0?'#e3c58a':'#99b7a0';ctx.fill();
    }
    if(martialPoints>0){
      ctx.fillStyle='#ffca78';ctx.beginPath();ctx.arc(23,-20,4,0,Math.PI*2);ctx.fill();
    }
  }
  ctx.restore();
}
function drawPlayerHUD(){
  ctx.save();ctx.textBaseline='alphabetic';
  const {x,y,w,h}=playerHudBounds;
  hudPanel(x,y,w,h,statsOpen);
  ctx.textAlign='left';ctx.fillStyle='#fff2d6';ctx.font='bold 23px sans-serif';
  ctx.fillText(playerName,36,49,206);
  ctx.textAlign='right';ctx.fillStyle='#e8ca93';ctx.font='bold 17px sans-serif';
  ctx.fillText(playerJob+' · Lv.'+level,354,49,105);
  ctx.textAlign='left';ctx.font='bold 16px sans-serif';ctx.fillStyle='#ffe5d6';
  ctx.fillText('HP '+p.hp+' / '+p.max,36,73);
  ctx.textAlign='right';ctx.fillStyle='#e8ca93';ctx.font='bold 16px sans-serif';
  ctx.fillText(statsOpen?'返回 ‹':'狀態 ›',354,73);
  if(statPoints>0){
    ctx.fillStyle='#ffca78';ctx.beginPath();ctx.arc(286,68,4,0,Math.PI*2);ctx.fill();
  }
  ctx.textAlign='left';
  hudMeter(36,81,318,10,p.hp,p.max,'#e47a69');
  ctx.fillStyle='#cfebe0';ctx.font='14px sans-serif';
  const nextExp=expNeed();
  ctx.fillText('EXP '+exp+' / '+nextExp,36,112);
  hudMeter(162,103,192,8,exp,nextExp,'#73bead');

  ctx.restore();
}
function drawCombatHUD(route){
  drawPlayerHUD();
  ctx.save();ctx.textAlign='left';ctx.textBaseline='alphabetic';
  const areaWidth=combatMenuExpanded?296:408;
  hudPanel(387,20,areaWidth,77);
  ctx.fillStyle='#fff2d6';ctx.font='bold 22px sans-serif';
  ctx.fillText(mapId===1?stageLabel():worldMaps[mapId]?.name||'未知區域',403,50,areaWidth-32);
  ctx.fillStyle='#d7dfcf';ctx.font='16px sans-serif';
  ctx.fillText('敵人 '+enemies.filter(e=>e.hp>0).length+'　·　戰利值 '+score,403,77,areaWidth-32);
  const commissionHint=route?questRouteHint(route):firstCommissionHint();
  if(commissionHint&&!win&&!gameOver&&!bagOpen&&!statsOpen&&!martialOpen&&!worldMapOpen&&!npcDialogue&&!questOpen&&!shopOpen&&!sectOpen){
    hudPanel(387,100,408,35);
    ctx.fillStyle='#fff2d6';ctx.font='bold 18px sans-serif';
    ctx.fillText('› '+commissionHint,403,124,376);
  }
  const type=weaponType();
  ctx.restore();
  if(win||gameOver||bagOpen||statsOpen||martialOpen||worldMapOpen)return;
  ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
  circle(joy.cx,joy.cy,90,'#172c2588');
  circle(joy.x,joy.y,38,'#b9cbb2aa');
  for(const b of buttons){
    if(b.type==='secondary'&&!secondarySkill)continue;
    const skillButton=b.type==='skill';
    const cd=b.type==='secondary'?secondaryCD:skillButton?(type==='長槍'?sweepCD:skillCD):0;
    const color=b.type==='atk'?'#f1c78a':b.type==='dodge'?'#9fcac2':'#e8d5a4';
    ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,Math.PI*2);
    ctx.fillStyle=cd>0?'#263431e8':'#18372ded';ctx.fill();
    ctx.strokeStyle=cd>0?'#d3c3a577':color;ctx.lineWidth=2.5;ctx.stroke();
    ctx.fillStyle='#fff5df';ctx.font=b.type==='atk'?'bold 27px sans-serif':'bold 21px sans-serif';
    const label=(b.type==='secondary'?secondaryConfig().label:skillButton?activeSkillLabel():b.name).split('\n');
    for(const [i,line] of label.entries()){
      ctx.fillText(line,b.x,b.y+(i-(label.length-1)/2)*23-(cd>0?10:0),b.r*1.62);
    }
    if(cd>0){
      ctx.fillStyle=color;ctx.font='bold 17px sans-serif';
      ctx.fillText(cd.toFixed(1)+' 秒',b.x,b.y+26,b.r*1.5);
    }
  }
  ctx.restore();
}
function draw(){const route=activeQuestRoute();ctx.clearRect(0,0,W,H);ctx.save();if(shake)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);if(mapId===1){drawChapterScenery()}else if(mapId===3){ctx.fillStyle='#a5a77a';ctx.fillRect(0,0,W,H);ctx.fillStyle='#c6b18a';ctx.fillRect(0,330,W,220);ctx.fillStyle='#5c4937';for(const x of [180,470,760]){ctx.fillRect(x,160,210,140);ctx.beginPath();ctx.moveTo(x-20,160);ctx.lineTo(x+105,85);ctx.lineTo(x+230,160);ctx.fill()}ctx.fillStyle='#fff1bb';ctx.font='bold 24px sans-serif';ctx.textAlign='center';ctx.fillText('竹林村・安全區',640,320)}else{let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#59666c');g.addColorStop(.42,'#7d8063');g.addColorStop(1,'#5d553f');ctx.fillStyle=g;ctx.fillRect(-20,-20,W+40,H+40);ctx.fillStyle='#343c35';ctx.beginPath();ctx.moveTo(0,300);ctx.lineTo(180,185);ctx.lineTo(370,285);ctx.lineTo(610,170);ctx.lineTo(850,285);ctx.lineTo(1060,175);ctx.lineTo(1280,275);ctx.lineTo(1280,400);ctx.lineTo(0,400);ctx.fill();ctx.fillStyle='#6c5539';ctx.fillRect(0,535,1280,45);ctx.fillStyle='#4a3425';for(let x=760;x<1240;x+=42){ctx.fillRect(x,235,24,220);ctx.beginPath();ctx.moveTo(x,235);ctx.lineTo(x+12,205);ctx.lineTo(x+24,235);ctx.fill()}ctx.fillStyle='#2d2119';ctx.fillRect(930,290,150,170);ctx.fillStyle='#c8a45b';ctx.font='bold 24px sans-serif';ctx.textAlign='center';ctx.fillText(mapId===10?'落星隘・烽火臺':'黑風寨',1005,335)}if(mapId===11)drawTideCrossing();if(!challengeRun)drawWorldPortals(route?route.next:firstCommissionNextMap());drawRealmWarning();drawChests();drawVillageNPCs();if(!drawPlayerHurt()){if(playerJob==='劍俠')drawSwordsman();else if(playerJob==='遊俠'&&rangerSpriteReady)drawRanger();else if(playerJob==='武者'&&spearmanSpriteReady)drawSpearman();else{ctx.globalAlpha=.25;ctx.fillStyle='#000';ctx.beginPath();ctx.ellipse(p.x,p.y+33,36,13,0,0,7);ctx.fill();ctx.globalAlpha=1;ctx.fillStyle=p.dodgeT>0?'#e8f3ff':'#e6d6b7';ctx.beginPath();ctx.arc(p.x,p.y-20,18,0,7);ctx.fill();ctx.fillStyle='#355f82';ctx.fillRect(p.x-20,p.y-3,40,48);if(weaponType()==='弓'){ctx.save();ctx.translate(p.x,p.y);ctx.scale(p.face,1);ctx.strokeStyle='#b98a55';ctx.lineWidth=5;ctx.beginPath();ctx.arc(18,10,25,-1.2,1.2);ctx.stroke();ctx.strokeStyle='#eee';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(27,-13);ctx.lineTo(27,33);ctx.stroke();ctx.restore()}else if(weaponType()==='長槍'){ctx.save();ctx.translate(p.x,p.y);ctx.scale(p.face,1);ctx.strokeStyle='#9b6a3c';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(-18,18);ctx.lineTo(78,-12);ctx.stroke();ctx.fillStyle='#ddd';ctx.beginPath();ctx.moveTo(90,-16);ctx.lineTo(72,-22);ctx.lineTo(76,-5);ctx.fill();ctx.restore()}else{ctx.save();ctx.translate(p.x,p.y);ctx.scale(p.face,1);ctx.strokeStyle='#ddd';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(10,10);ctx.lineTo(48,-5);ctx.stroke();ctx.restore()}}}ctx.fillStyle='white';ctx.font='18px sans-serif';ctx.textAlign='center';ctx.fillText(playerName,p.x,p.y-70);drawStageExit();enemies.forEach(e=>{if(e.hp<=0)return;if((e.boss||(e.monsterId==='sentinel'||e.monsterId==='moonGuard')||rareBase(e.monsterId)==='cliffGuard')&&e.warn>0){ctx.fillStyle='#ff302f33';ctx.beginPath();if(e.volleyPending&&Number.isFinite(e.volleyAngle)){const spread=bossVolleyCount(e)*.11;ctx.moveTo(e.x,e.y);ctx.arc(e.x,e.y,403,e.volleyAngle-spread,e.volleyAngle+spread);ctx.closePath()}else ctx.arc(e.x,e.y,enemyHeavyRadius(e),0,Math.PI*2);ctx.fill();ctx.strokeStyle='#ff453a';ctx.lineWidth=6;ctx.stroke();ctx.fillStyle='#fff';ctx.font='bold 24px sans-serif';ctx.fillText(e.volleyPending?'扇形斬擊！':'危險！',e.x,e.y-100)}if((e.boss||(e.monsterId==='commander'||e.monsterId==='moonCaptain')||rareBase(e.monsterId)==='pineWolf')&&e.chargeWarn>0){ctx.save();ctx.translate(e.x,e.y);ctx.rotate(Math.atan2(e.chargeDY,e.chargeDX));ctx.fillStyle='#ff453a33';ctx.fillRect(0,-42,420,84);ctx.strokeStyle='#ff453a';ctx.lineWidth=5;ctx.strokeRect(0,-42,420,84);ctx.restore();ctx.fillStyle='white';ctx.font='bold 24px sans-serif';ctx.fillText('衝撞！',e.x,e.y-100)}if(e.archer&&banditArcherReady)drawBanditArcher(e);else if(banditSpriteReady)drawBandit(e);else{ctx.globalAlpha=e.down>0?.55:1;ctx.fillStyle=e.hit>0?'#fff':(e.boss?'#351c1c':'#532f2f');ctx.fillRect(e.x-(e.boss?28:20),e.y-5,e.boss?56:40,e.boss?62:48);ctx.fillStyle=e.hit>0?'#fff':'#c9a889';ctx.beginPath();ctx.arc(e.x,e.y-(e.boss?28:22),e.boss?22:17,0,7);ctx.fill();ctx.globalAlpha=1;}bar(e.x-(e.boss?55:34),e.y-(e.boss?83:63),e.boss?110:68,e.boss?12:9,e.hp,e.max,e.boss?'#b51f2e':'#d94d45');if(!e.boss){ctx.save();ctx.textAlign='center';ctx.fillStyle=monsterProfile(e).rank==='首領'?'#ffc35c':monsterProfile(e).rank==='精英'?'#c395ff':'#f1e4c8';ctx.font='14px sans-serif';ctx.fillText('Lv.'+monsterLevel(e)+' '+monsterProfile(e).name,e.x,e.y-70);ctx.restore()}if(e.boss&&e.warn<=0&&e.chargeWarn<=0){ctx.fillStyle='white';ctx.font='bold 18px sans-serif';ctx.fillText(monsterProfile(e).name+(bossPhase(e)>1?'｜第'+bossPhase(e)+'階段':''),e.x,e.y-91)}});projectiles.forEach(a=>{ctx.save();ctx.translate(a.x,a.y);ctx.rotate(Math.atan2(a.dy,a.dx));ctx.strokeStyle=a.enemy?'#ff8d69':'#fff4b0';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-14,0);ctx.lineTo(14,0);ctx.stroke();ctx.fillStyle=a.enemy?'#ff8d69':'#fff4b0';ctx.beginPath();ctx.moveTo(14,0);ctx.lineTo(6,-5);ctx.lineTo(6,5);ctx.fill();ctx.restore()});for(const drop of [...groundDrops,...(loot&&!loot.picked?[loot]:[])]){ctx.fillStyle=qualityTiers[itemData[drop.name]?.tier||0].color;ctx.font='bold 22px sans-serif';ctx.fillText('✦ '+drop.name,drop.x,drop.y-20)}fx.forEach(f=>{let a=f.t/f.max;ctx.save();ctx.globalAlpha=a;if(f.message){if(f.ore)drawOreIcon(f.x-110,f.y-25,25);ctx.fillStyle='#ffdd88';ctx.font='bold 24px sans-serif';ctx.fillText(f.message,f.x,f.y)}else if(f.damage){ctx.fillStyle=f.playerDamage?'#ff5353':'#fff4b0';ctx.font='bold 30px sans-serif';ctx.fillText('-'+f.value,f.x,f.y-(1-a)*32)}else if(f.exp){ctx.fillStyle='#8deaff';ctx.font='bold 22px sans-serif';ctx.fillText('EXP +'+f.value,f.x,f.y-(1-a)*28)}else if(f.levelup){ctx.fillStyle='#fff4b0';ctx.font='bold 34px sans-serif';ctx.fillText('升級！ Lv.'+f.value+'　能力點 +3　武學點 +1',f.x,f.y-(1-a)*38)}else if(f.map){ctx.fillStyle='#fff4b0';ctx.font='bold 42px sans-serif';ctx.fillText('進入 '+f.name,W/2,170)}else if(f.skill){ctx.save();ctx.globalAlpha=a*.68;ctx.translate(f.x,f.y);ctx.scale(f.face||1,1);ctx.strokeStyle=f.peidao?'#ffd45a':'#8deaff';ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=f.peidao?18:0;ctx.lineWidth=f.peidao?12:10;let reach=(f.peidao?225:165)*(1-a)+40;if(f.peidao){for(let offset of [-27,27]){ctx.beginPath();ctx.arc(0,offset,reach,-1.05,1.05);ctx.stroke();ctx.strokeStyle='#fff2b5';ctx.lineWidth=4;ctx.stroke();ctx.strokeStyle='#ffd45a';ctx.lineWidth=12}}else{ctx.beginPath();ctx.arc(0,0,reach,-1.05,1.05);ctx.stroke()}ctx.restore()}else if(f.wolfTrail){ctx.translate(f.x,f.y);ctx.scale(f.face,1);ctx.fillStyle='#ffd66a';ctx.globalAlpha=a*.3;ctx.beginPath();ctx.arc(0,-20,18,0,Math.PI*2);ctx.fill();ctx.fillRect(-20,-3,40,48);ctx.globalAlpha=a;ctx.strokeStyle='#ffe69a';ctx.lineWidth=4;for(let offset of [-20,0,20]){ctx.beginPath();ctx.moveTo(-65-(1-a)*35,offset);ctx.lineTo(-12,offset-6);ctx.stroke()}}else if(f.waterTrail){ctx.strokeStyle='#a6e7ff';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(f.x,f.y+32,18+(1-a)*38,7+(1-a)*13,0,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#b8eeff';ctx.globalAlpha=a*.24;ctx.beginPath();ctx.arc(f.x,f.y-20,18,0,Math.PI*2);ctx.fill();ctx.fillRect(f.x-20,f.y-3,40,48)}else if(f.sweep){ctx.translate(f.x,f.y);ctx.scale(f.face,1);const reach=70+190*(1-a);ctx.fillStyle='#69ffd533';ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,reach,-1.3,1.3);ctx.closePath();ctx.fill();ctx.shadowColor='#69ffd5';ctx.shadowBlur=16;for(let r of [reach,reach-24]){ctx.strokeStyle=r===reach?'#69ffd5':'#effff6';ctx.lineWidth=r===reach?15:5;ctx.beginPath();ctx.arc(0,0,r,-1.3,1.3);ctx.stroke()}ctx.rotate(-1.3+2.6*(1-a));ctx.strokeStyle='#effff6';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(20,0);ctx.lineTo(reach,0);ctx.stroke()}else if(f.spear){ctx.save();ctx.translate(f.x,f.y);ctx.scale(f.face,1);ctx.strokeStyle='#ffe0a0';ctx.lineWidth=12;ctx.beginPath();ctx.arc(0,0,175,-1.05,1.05);ctx.stroke();ctx.restore()}else if(f.spawn){ctx.fillStyle='#b51f2e';ctx.font='bold 42px sans-serif';ctx.fillText('強敵來襲',W/2,170)}else if(f.wave){ctx.fillStyle='#fff4b0';ctx.font='bold 40px sans-serif';ctx.fillText(f.name+' 敵人來襲',W/2,170)}else if(f.death){ctx.fillStyle='#fff';for(let i=0;i<6;i++)ctx.fillRect(f.x+Math.cos(i)*45*(1-a),f.y+Math.sin(i)*35*(1-a),6,6)}else if(f.heavy){ctx.strokeStyle='#ffdd66';ctx.lineWidth=16;ctx.beginPath();ctx.arc(f.x,f.y,150*(1-a)+30,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#ff453a55';ctx.beginPath();ctx.arc(f.x,f.y,145,0,Math.PI*2);ctx.fill()}else if(f.charge){ctx.strokeStyle='#ffcc66';ctx.lineWidth=12;ctx.beginPath();ctx.moveTo(f.x-f.dx*20,f.y-f.dy*20);ctx.lineTo(f.x-f.dx*130,f.y-f.dy*130);ctx.stroke()}else if(f.dodged){ctx.fillStyle='#8deaff';ctx.font='bold 30px sans-serif';ctx.fillText('閃避成功！',f.x,f.y-75)}else if(f.pick){ctx.fillStyle='#fff4b0';ctx.font='bold 26px sans-serif';ctx.fillText('獲得 '+f.name,f.x,f.y-80)}else if(f.needSword){ctx.fillStyle='#ffdd88';ctx.font='bold 24px sans-serif';ctx.fillText(swordName()+'需要裝備劍',f.x,f.y-80)}else if(f.bow){ctx.strokeStyle='#fff4b0';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(f.x-12,f.y);ctx.lineTo(f.x+12,f.y);ctx.stroke()}else{ctx.save();ctx.translate(f.x,f.y);ctx.scale(f.face||1,1);ctx.strokeStyle=f.big?'#fff4b0':'#fff';ctx.lineWidth=f.big?12:7;ctx.beginPath();ctx.arc(0,0,f.big?70:45,-1.1,1.1);ctx.stroke();ctx.restore()}ctx.restore()});if(comboPop>0&&combo>1){ctx.fillStyle='#fff4b0';ctx.font='bold 34px sans-serif';ctx.fillText(combo+' HIT',p.x,p.y-92)}ctx.restore();if(flash>0){ctx.fillStyle='#ffffff22';ctx.fillRect(0,0,W,H)}
drawCombatHUD(route);if(win){ctx.fillStyle='#000b';ctx.fillRect(0,0,W,H);ctx.fillStyle='white';ctx.textAlign='center';ctx.font='bold 54px sans-serif';ctx.fillText('戰鬥勝利！',W/2,H/2-70);ctx.font='28px sans-serif';ctx.fillText('擊敗山賊頭目　Lv.'+level+'　EXP '+exp+'/'+expNeed(),W/2,H/2-20);ctx.fillStyle='#6a4a2d';ctx.fillRect(480,500,320,110);ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.strokeRect(480,500,320,110);ctx.fillStyle='white';ctx.font='bold 30px sans-serif';ctx.fillText('前往黑風山寨外圍',W/2,568)}if(bagOpen){ctx.fillStyle='#000c';ctx.fillRect(0,0,W,H);ctx.fillStyle='#1e2935';ctx.fillRect(390,145,500,430);ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.strokeRect(390,145,500,430);ctx.textAlign='left';ctx.fillStyle='white';ctx.font='bold 32px sans-serif';ctx.fillText('背包',425,176);for(const [i,[id,label]] of bagTabs.entries()){const x=425+i*144;hudPanel(x,185,140,33,bagTab===id);ctx.fillStyle='#f4ddb0';ctx.font='bold 18px sans-serif';ctx.fillText(label,x+20,208)}ctx.fillStyle='white';ctx.font='19px sans-serif';let bagAtk=atkBonus()+levelAtk()+(weaponType()==='弓'?agiAtk():weaponType()==='長槍'?spearStatAtk():strAtk());if(bagTab==='gear'){ctx.fillText('目前裝備：'+(baseName(equipped)||'無')+'　'+weaponType()+'　攻擊 +'+bagAtk,425,228);ctx.fillText('‹ 上頁',425,258);ctx.fillText('整理 '+(bagPage+1)+' / '+Math.max(1,Math.ceil(inventory.length/4)),550,258);ctx.fillText('下頁 ›',770,258);bagItems().forEach((name,i)=>{let d=itemDef(name),y=270+i*62,active=equipped===name||gear[d.slot]===name,q=qualityOf(name),tier=qualityTiers[q.tier];ctx.fillStyle=bagSelected===name?'#53654c':active?'#355f82':'#2b3540';ctx.fillRect(425,y,430,52);ctx.strokeStyle=tier.color;ctx.strokeRect(425,y,430,52);ctx.fillStyle=tier.color;ctx.font='bold 20px sans-serif';ctx.fillText('【'+tier.label+'】'+enhancedName(name),445,y+22,350);ctx.fillStyle='white';ctx.font='15px sans-serif';ctx.fillText((d.slot||d.type)+'　'+('攻擊 +'+itemStat(name,'atk')+' 防禦 +'+itemStat(name,'def')+(q.atk||q.def?' 詞條 '+(q.atk?'攻':'防')+'+'+(q.atk||q.def):''))+(active?'　【已裝備】':'　點擊比較'),445,y+43,350);ctx.fillStyle='#663333';ctx.fillRect(805,y,50,52);ctx.fillStyle='white';ctx.fillText('丟棄',810,y+30)});if(!pendingDiscard)drawGearDetail();}else{ctx.fillText(bagTab==='potion'?'恢復道具｜冷卻 '+potionCD.toFixed(1)+' 秒':'強化材料',425,250);drawSupplyRows()}ctx.textAlign='center';ctx.font='15px sans-serif';ctx.fillStyle='#ccc';ctx.fillText(bagTab==='gear'?'裝備容量：'+inventory.length+' / '+BAG_CAPACITY:'獨立堆疊，不占裝備容量',W/2,535);ctx.fillStyle=bagNotice?'#ffdd88':'#ccc';ctx.fillText(bagNotice||'再次點右上角「背包」關閉',W/2,558);if(pendingDiscard){ctx.fillStyle='#18212e';ctx.fillRect(420,540,440,40);ctx.fillStyle='white';ctx.fillText('取消',530,566);ctx.fillStyle='#ff9999';ctx.fillText('確認丟棄',750,566)}}if(statsOpen)drawCharacterPanel();if(martialOpen){ctx.fillStyle='#000c';ctx.fillRect(0,0,W,H);ctx.fillStyle='#1e2935';ctx.fillRect(350,105,580,510);ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.strokeRect(350,105,580,510);ctx.textAlign='left';ctx.fillStyle='white';ctx.font='bold 32px sans-serif';ctx.fillText('武學',390,155);for(const tab of [{id:jobProfile().tab,name:jobProfile().label,x:650},{id:'light',name:'輕功',x:775}]){ctx.fillStyle=martialTab===tab.id?'#355f82':'#2b3540';ctx.fillRect(tab.x,112,110,48);ctx.fillStyle='white';ctx.font='bold 22px sans-serif';ctx.fillText(tab.name,tab.x+33,144)}ctx.fillStyle='#fff4b0';ctx.font='20px sans-serif';ctx.fillText('剩餘武學點：'+martialPoints,390,195);let rows=martialTab==='light'?[['水上漂',lightPath.water?'已學會':'未學會','被動｜移速+12%｜閃避距離+20%｜不限武器',!lightPath.water&&martialPoints>0,'water',!!lightPath.water],['奔狼步',lightPath.wolf?'已學會':'未學會','需水上漂｜閃距+60%｜閃速+30%｜平常移速不變',!!lightPath.water&&!lightPath.wolf&&martialPoints>0,'wolf',!!lightPath.wolf],['微風碎落','未開放','後續版本開放',false,'breeze',false]]:martialTab==='spear'?[['槍道','已掌握','普通長槍攻擊｜武者專屬',false,'basic',false],['橫掃',spearPath.sweep?'已學會':'未學會','傷害32＋加成｜範圍260｜冷卻3.8秒',!spearPath.sweep&&martialPoints>0,'sweep',!!spearPath.sweep],['破陣突刺',spearPath.thrust?'已學會':'未學會','Lv.8｜橫掃 Lv.3｜2武學點',secondaryReady(),'thrust',!!spearPath.thrust],['破陣槍','未開放','後續版本開放',false,'formation',false]]:martialTab==='bow'?[['基礎弓術','已掌握','普通弓箭射擊｜遊俠專屬',false,'basic',false],['連射',bowPath.rapid?'已學會':'未學會','三箭連發｜冷卻4秒',!bowPath.rapid&&martialPoints>0,'rapid',!!bowPath.rapid],['穿雲箭',bowPath.cloud?'已學會':'未學會','Lv.8｜連射 Lv.3｜2武學點',secondaryReady(),'cloud',!!bowPath.cloud]]:[['育德劍法','已學會','',false,'yude',true],['培道劍法',swordPath.peidao?'已學會':'未學會','育德 Lv.3｜傷害 46｜範圍 270｜冷卻 3.6秒',swordPath.yude>=3&&!swordPath.peidao&&martialPoints>0,'peidao',!!swordPath.peidao],['啟滌劍法',swordPath.qidi?'已學會':'未學會','Lv.8｜培道 Lv.3｜2武學點｜冷卻6秒',level>=8&&martialGrowth.peidao.level>=3&&!!swordPath.peidao&&martialPoints>=2&&!swordPath.qidi,'qidi',!!swordPath.qidi]];rows.forEach((r,i)=>{let y=martialTab==='spear'?220+i*72:235+i*90;ctx.fillStyle='#2b3540';ctx.fillRect(390,y,425,60);ctx.strokeStyle=i===0?'#8deaff':(i===1?'#c8a45b':'#777');ctx.strokeRect(390,y,425,60);ctx.fillStyle='white';ctx.font='bold 19px sans-serif';const key=r[4],growth=isLearnedMartial(key)?martialGrowth[key]:null;ctx.fillText(r[0]+'　'+(growth?'Lv.'+growth.level+' '+martialTiers[growth.tier].label:r[1]),400,y+24,245);ctx.fillStyle='#bbb';ctx.font='12px sans-serif';if(growth){
  const goal=proficiencyGoal(growth);
  ctx.fillText(growthHint(growth),400,y+41,405);
  bar(400,y+46,215,11,growth.proficiency,goal,'#8deaff');
  ctx.fillStyle='#fff';ctx.font='13px sans-serif';
  ctx.fillText('熟練度 '+growth.proficiency+' / '+goal,625,y+56);
}else ctx.fillText(r[2],400,y+49);if(martialTab==='light'?i<2:i===2||i<2&&(martialTab==='sword'||i===1)){ctx.fillStyle=r[5]?'#355f82':'#444';ctx.fillRect(650,y+5,70,30);ctx.fillStyle=r[5]?'#fff4b0':'#999';ctx.textAlign='center';ctx.font='bold 16px sans-serif';ctx.fillText(martialTab==='light'?(equippedLight===r[4]?'卸下':'裝備'):(i===2?secondarySkill:martialTab==='spear'?equippedSpear:martialTab==='bow'?equippedBow:equippedSword)===r[4]?(i===2?'卸下':'已裝備'):'裝備',685,y+26);const actionReady=growth?canBreakthrough(key):r[3];ctx.fillStyle=actionReady?'#c8a45b':'#555';ctx.fillRect(730,y+5,75,30);ctx.fillStyle=actionReady?'#171b20':'#999';ctx.fillText(growth?'突破':'學習',767,y+26);ctx.textAlign='left'}});drawRealmManual();ctx.fillStyle='#ccc';ctx.font='14px sans-serif';ctx.textAlign='center';ctx.fillText(martialNotice||'再點右上角「武學」關閉',W/2,605)}if(gameOver){ctx.fillStyle='#000c';ctx.fillRect(0,0,W,H);ctx.textAlign='center';ctx.fillStyle='white';ctx.font='bold 58px sans-serif';ctx.fillText('戰鬥失敗',W/2,270);ctx.font='26px sans-serif';ctx.fillText(playerName+'力竭倒下',W/2,325);ctx.fillStyle='#29465f';ctx.fillRect(480,500,320,110);ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.strokeRect(480,500,320,110);ctx.fillStyle='white';ctx.font='bold 32px sans-serif';ctx.fillText('重新挑戰',W/2,568)}if(statsOpen||martialOpen||bagOpen)drawPlayerHUD();drawCombatMenu();drawPotionQuick();drawChestAction();drawHuntPanel();drawFieldChallenge();drawOfflineHunt();if(worldMapOpen)drawWorldMap(route);if(npcDialogue)drawNPCDialogue();if(shopOpen)drawShop();if(questOpen)drawQuests();if(sectOpen)drawSect();}

// A4-58 game state adapter: the original drawing, combat and martial systems remain unchanged.
/* A4-59-J: always initialize a new character from clean game defaults. */
function resetA459NewCharacter(name,job){
 if(!jobProfiles[job])throw Error('職業不正確');
 rapidCastHits=null;
 playerName=name;playerJob=job;regionStates={};openedChests={};chestNoticeT=0;silver=0;enhancement={};forgeOre=0;potions={'金創藥':3,'回春丹':0};potionCD=0;shopOpen=false;shopPending=null;questStates={};firstCommissionEligible=true;bountyReputation=0;bountyLastDay='';questOpen=false;questNPC=null;sectId=null;sectOpen=false;sectArt=null;sectContribution=0;sectTrial=null;highTrial=null;sectRedeemed=false;
 level=1;exp=0;stats={strength:10,vitality:10,agility:10,inner:10};
 statPoints=0;martialPoints=0;score=0;
 swordPath={yude:1,peidao:0,qidi:0};equippedSword='yude';secondarySkill=null;secondaryCD=0;
 bowPath={basic:1,rapid:0};equippedBow='basic';
 spearPath={sweep:0};equippedSpear=null;
 lightPath={water:0,wolf:0};equippedLight=null;
 for(const [key,g] of Object.entries(martialGrowth)){
  const fresh=createGrowth(g.tab,g.tier,g.trial,key==='yude'?1:1);
  Object.assign(g,fresh);
 }
 martialTab=jobProfile().tab;
 inventory=[];gear={};itemQuality={};itemInstances={};nextItemId=1;pendingDiscard=null;equipped=createItem(jobProfile().starter);bagPage=0;
 p.x=310;p.y=390;p.hp=100;p.max=100;p.face=1;p.speed=260;p.attT=0;p.dodgeT=0;
 bagTab='gear';bagSelected=null;bagOpen=false;statsOpen=false;martialOpen=false;combatMenuExpanded=false;worldMapOpen=false;trackedQuestId=mapQuestReturn=null;npcDialogue=null;bagNotice='';
 rapidBurst=null;wolfDash=null;classDodgeMove=null;
 startStage(1);
 fx=[];projectiles=[];resetJoy();
}
window.jianghuGame = {
 setVisualSex(sex){a459VisualSex=sex==='女'?'女':'男';},
 pauseHunting(reason){stopAutoHunt(reason);huntPanel=false;},
 resetNewCharacter(name,job){offlineRecord=null;offlineNotice="";offlineConfirm=false;challengeRun=null;challengePanel=false;challengeNotice="";realmDifficulty=0;realmTraining=restoreRealmTraining();huntSettings=restoreHuntSettings();lastHunt=null;resetA459NewCharacter(name,job);},
 startRendering() { fit(); requestAnimationFrame(loop); },
 snapshot() {
  const field=challengeRun?.field;
  return {
  playerName,playerJob,realmTraining:{...realmTraining},huntSettings:{...huntSettings},lastHunt:lastHunt?{...lastHunt}:null,offlineRecord:offlineRecord?{...offlineRecord}:null,player:{x:field?.x??p.x,y:field?.y??p.y,hp:p.hp,max:p.max,face:p.face,speed:p.speed},
  level,exp,stats,statPoints,martialPoints,inventory,equipped,gear:{...gear},itemQuality:JSON.parse(JSON.stringify(itemQuality)),itemInstances:{...itemInstances},nextItemId,
  swordPath,bowPath,spearPath,lightPath,martialGrowth,
  equippedSword,equippedBow,equippedSpear,equippedLight,martialTab,secondarySkill,
  mapId,stage,score,enemies:field?.enemies??enemies,loot:field?field.loot:loot,groundDrops:field?.groundDrops??groundDrops,regionStates:copyRegion(regionStates),silver,openedChests:{...openedChests},enhancement:{...enhancement},forgeOre,potions:{...potions},potionCD,questStates:copyRegion(questStates),firstCommissionEligible,bountyReputation,bountyLastDay,sectId,sectArt,sectContribution,sectRedeemed,sectTrial:sectTrial?{...sectTrial}:null,highTrial:highTrial?{...highTrial}:null,win,gameOver,bossSpawned,bossDefeated
 }; },
 savedStage(save) {
  if (Number.isInteger(save.stage) && chapterStages[save.stage - 1]) return save.stage;
  if (save.stage !== undefined) return null;
  // Earlier integration saves did not include a stage number.
  if (isHuntingMap(save.mapId) || save.mapId === 3 || save.bossSpawned || save.enemies.some(enemy => enemy.boss)) {
   return chapterStages.length;
  }
  const archers = save.enemies.filter(enemy => enemy.archer).length;
  const index = chapterStages.findIndex(entry =>
   entry.archers === archers && entry.melee + entry.archers === save.enemies.length
  );
  return index < 0 ? null : index + 1;
 },
 restore(save) {
  offlineRecord=restoreOfflineRecord(save.offlineRecord,save.mapId);offlineNotice="";offlineConfirm=false;
  challengeRun=null;challengePanel=false;challengeNotice="";
  stopAutoHunt("重新載入");realmDifficulty=0;realmTraining=restoreRealmTraining(save.realmTraining);huntPanel=false;huntNotice="";huntSettings=restoreHuntSettings(save.huntSettings);lastHunt=restoreHuntReport(save.lastHunt);
  rapidCastHits=null;
  ({playerName,playerJob,level,exp,stats,statPoints,martialPoints,
   inventory,equipped,swordPath,bowPath,spearPath,lightPath,
   equippedSword,equippedBow,equippedSpear,equippedLight,martialTab,
   mapId,stage,score,enemies,loot,win,gameOver,bossSpawned,bossDefeated}=save);
  secondarySkill=save.secondarySkill===secondaryConfig().key&&isLearnedMartial(save.secondarySkill)?save.secondarySkill:null;secondaryCD=0;
  sectId=restoreSect(save.sectId,playerJob);sectArt=restoreSectArt(save.sectArt,sectId);sectContribution=restoreContribution(save.sectContribution,sectId);sectTrial=restoreTrial(save.sectTrial,sectId);highTrial=null;sectRedeemed=!!sectId&&save.sectRedeemed===true;sectOpen=false;questStates=restoreQuests(save.questStates);bountyLastDay=typeof save.bountyLastDay==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(save.bountyLastDay)?save.bountyLastDay:'';bountyReputation=Number.isSafeInteger(save.bountyReputation)?Math.max(0,Math.min(999999,save.bountyReputation)):0;questOpen=false;questNPC=null;silver=safeSilver(save.silver);openedChests=restoreChests(save.openedChests);chestNoticeT=0;potions=restorePotions(save.potions);potionCD=Number.isFinite(save.potionCD)?Math.max(0,Math.min(3,save.potionCD)):0;shopOpen=false;shopPending=null;regionStates=restoreRegions(save.regionStates);groundDrops=validRegionDrops(save.groundDrops);if(isHuntingMap(mapId)&&!enemies.length)enemies=makeHuntingArea(mapId);ensureFieldBoss(mapId,enemies);bagTab='gear';bagSelected=null;bagOpen=statsOpen=martialOpen=false;combatMenuExpanded=false;worldMapOpen=false;trackedQuestId=mapQuestReturn=null;npcDialogue=null;bagNotice='';resetJoy();projectiles=[];fx=[];rapidBurst=null;wolfDash=null;classDodgeMove=null;playerHurtT=0;Object.assign(p,save.player);p.attT=p.dodgeT=0;skillCD=sweepCD=invuln=combo=comboT=comboPop=shake=flash=0;restoreInventory(save);enhancement=restoreEnhancement(save.enhancement);forgeOre=Number.isSafeInteger(save.forgeOre)?Math.max(0,Math.min(999,save.forgeOre)):0;pendingDiscard=null;if(loot&&!loot.picked&&validQuality(loot.quality)){loot={...loot,name:namedDrop(loot.name,Math.max(itemData[loot.name]?.tier||0,loot.quality.tier))};loot.quality={...loot.quality,tier:itemData[loot.name]?.tier||0}}bagPage=0;
  for(const key of Object.keys(martialGrowth)) {
   const g=martialGrowth[key];Object.assign(g,createGrowth(g.tab,g.tier,g.trial,1));if(save.martialGrowth?.[key])Object.assign(g,save.martialGrowth[key]);
  }
  firstCommissionEligible=Boolean(questStates[firstCommissionId])||(
   typeof save.firstCommissionEligible==='boolean'?save.firstCommissionEligible:
   !questStates.pineRegion&&mapId<7&&![7,8,9,10].some(id=>Object.hasOwn(regionStates,id))
  );
  highTrial=restoreHighTrial(save.highTrial);
  refreshDailyQuests();
  normalizeEquippedWeapon();
 }
};
