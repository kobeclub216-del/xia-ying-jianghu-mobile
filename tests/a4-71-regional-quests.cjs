// Run: node tests/a4-71-regional-quests.cjs
const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const source=fs.readFileSync(require('node:path').join(__dirname,'../a4-59-game-runtime.js'),'utf8');
const slice=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);assert(i>=0&&j>i);return source.slice(i,j)};
const ctx=vm.createContext({});
vm.runInContext(slice('const monsterCatalog=','function monsterProfile(')+slice('const regionalQuestCatalog=','function openQuests(')+`
let openedChests={},forgeOre=0,silver=0,exp=0,sectId=null,full=false;
let nextItemId=1,sectContribution=0,level=1,statPoints=0,martialPoints=0,shake=0,fx=[],p={hp:100,max:100};
const window={gameHome:{persist:()=>true}};
function createItem(){return !full} function addSilver(n){silver+=n} function gainExp(n){exp+=n} function addContribution(){}
`,ctx);
let passed=0;
function check(label,expr){assert.equal(vm.runInContext(expr,ctx),true,label);passed++;console.log('PASS '+label)}
for(const [id,map,mob,boss,checks,count] of [['pineRegion',6,'raider',null,[],20],['cliffRegion',7,'sentinel','cliffBoss',[],25],['frostRegion',8,'frostBlade',null,['frostCache','frostEncounter'],30],['moonRegion',9,'moonGuard','moonBoss',['moonCache','moonEncounter'],40]]){
 const q=JSON.stringify(id), run=x=>vm.runInContext(x,ctx);
 run('questStates={};openedChests={};forgeOre=0;silver=0;exp=0');
 check(id+' wrong NPC', '!acceptQuest('+q+',"elder")');
 check(id+' accept', 'acceptQuest('+q+',"traveler")');
 check(id+' duplicate accept', '!acceptQuest('+q+',"traveler")');
 run('questEvent("kill",'+JSON.stringify(mob)+',2)');
 check(id+' wrong map','questStates['+q+'].progress===0');
 if(boss){run('questEvent("kill",'+JSON.stringify(boss)+','+map+')');check(id+' boss separate','questStates['+q+'].bossDone===true&&questStates['+q+'].progress===0')}
 run('for(let i=0;i<'+(count+3)+';i++)questEvent("kill",'+JSON.stringify(mob)+','+map+')');
 check(id+' cap','questStates['+q+'].progress==='+count);
 if(checks.length){check(id+' exploration required','!questReady(questCatalog.find(q=>q.id==='+q+'),questStates['+q+'])');for(const c of checks)run('openedChests['+JSON.stringify(c)+']=true')}
 check(id+' ready','questReady(questCatalog.find(q=>q.id==='+q+'),questStates['+q+'])');
 run('questStates=restoreQuests(JSON.parse(JSON.stringify(questStates)));claimQuest('+q+',"traveler")');
 check(id+' reward','questStates['+q+'].claimed===true&&silver===questRewards['+q+'].silver&&exp===questRewards['+q+'].exp&&forgeOre===questRewards['+q+'].ore');
 run('questStates=restoreQuests(JSON.parse(JSON.stringify(questStates)));claimQuest('+q+',"traveler")');
 check(id+' no repeat','silver===questRewards['+q+'].silver&&forgeOre===questRewards['+q+'].ore');
}
check('legacy save','restoreQuests({patrol:{progress:3,claimed:true}}).patrol.claimed===true');

// A4-72: deterministic clock, daily bounties and reputation milestones.
const run=x=>vm.runInContext(x,ctx);
run('let fakeNow=Date.UTC(2026,11,4,15,59); Date.now=()=>fakeNow; questStates={}; bountyLastDay=""; bountyReputation=0; forgeOre=0; silver=0; exp=0');
check('daily accept','acceptQuest("dailyPine","traveler")');
run('for(let i=0;i<12;i++)questEvent("kill","raider",6);claimQuest("dailyPine","traveler")');
check('daily reward and reputation','bountyReputation===5&&silver===100&&forgeOre===3');
run('claimQuest("dailyPine","traveler")');
check('daily no repeat','bountyReputation===5&&silver===100');
run('const dailyBaseline=restoreQuests(questStates); questStates={};');
check('daily Tide blocks before clearing the local commission','!acceptQuest("dailyTide","ferryman")');
run('questStates.tideRoute={progress:6,bossDone:true,claimed:true};');
check('daily Tide available through local NPC','!acceptQuest("dailyTide","traveler")&&acceptQuest("dailyTide","ferryman")');
run('questEvent("kill","tideRunner",11);questEvent("kill","tideBow",10);');
check('daily Tide exact target and area','questStates.dailyTide.progress===0');
run('for(let i=0;i<4;i++)questEvent("kill","tideBow",11);claimQuest("dailyTide","ferryman");claimQuest("dailyTide","ferryman");');
check('daily Tide reward once','questStates.dailyTide.claimed&&silver===430&&forgeOre===11');
run('questStates=dailyBaseline;silver=100;forgeOre=3;exp=120;bountyReputation=5;');

run('questStates=restoreQuests(JSON.parse(JSON.stringify(questStates)))');
check('daily restore','questStates.dailyPine.claimed&&questStates.dailyPine.day==="2026-12-04"');
run('fakeNow+=60000;refreshDailyQuests()');
check('Taiwan midnight rollover','!questStates.dailyPine&&bountyLastDay==="2026-12-05"');
check('next day accept','acceptQuest("dailyPine","traveler")');
run('fakeNow-=86400000;refreshDailyQuests()');
check('clock rollback protection','questStates.dailyPine.day==="2026-12-05"&&bountyDay()==="2026-12-05"');
check('elite accept','acceptQuest("dailyElitePine","traveler")');
run('questEvent("kill","raider",6);questEvent("kill","marksman",7)');
check('elite exact target and map','questStates.dailyElitePine.progress===0');
run('for(let i=0;i<5;i++)questEvent("kill","marksman",6);claimQuest("dailyElitePine","traveler")');
check('elite reputation','bountyReputation===15');
check('boss accept','acceptQuest("dailyBossCliff","traveler")');
run('questEvent("kill","sentinel",7)');
check('boss exact target','questStates.dailyBossCliff.progress===0');
run('questEvent("kill","cliffBoss",7);claimQuest("dailyBossCliff","traveler")');
check('boss reputation','bountyReputation===35');
check('milestone accept','acceptQuest("rep100","traveler")');
check('milestone locked','!questReady(questCatalog.find(q=>q.id==="rep100"),questStates.rep100)');
run('bountyReputation=100;claimQuest("rep100","traveler")');
check('milestone reward','questStates.rep100.claimed&&bountyReputation===100&&bountyRank()==="小有名氣"');
run('const beforeSilver=silver;claimQuest("rep100","traveler");fakeNow+=3*86400000;refreshDailyQuests()');
check('milestone permanent and no repeat','questStates.rep100.claimed&&silver===beforeSilver');

// Exercise the tracker through its normal open, tap and draw entry points.
vm.runInContext(slice('function openQuests(', 'let npcDialogue=')+`
let npcDialogue=null, trackedQuestId=null, W=1280, H=720, questText=[], questTextColors={};
const villageNPCs=[{id:'traveler',name:'秦遠'}];
const worldMaps={3:{name:'竹林村'},6:{name:'赤松林'},7:{name:'斷崖谷'}};
function resetJoy() {}
function hudPanel() {ctx.fillStyle='#142420'}
const ctx={save(){},restore(){},fillRect(){},fillText(text){questText.push(text);questTextColors[text]=this.fillStyle}};
function renderTracker(){questText=[];drawQuests()}
`, ctx);
run(`questStates={};fakeNow=Date.UTC(2026,11,5,15,59);bountyLastDay='';
for(const id of ['pineRegion','dailyPine','dailyCliff','dailyBossCliff'])acceptQuest(id,'traveler');
openQuests();questTap({x:900,y:540});renderTracker()`);
check('tracker opens the second page', 'questPage===1&&questText.includes("每日・斷崖狂刀")');
run('fakeNow+=60000;renderTracker()');
check('rollover returns to the last available tracker page', 'questPage===0&&questText.includes("赤松除患")&&!questText.includes("下一頁")');
const luminance=color=>[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255)
 .reduce((total,c,i)=>total+[.2126,.7152,.0722][i]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4),0);
check('active quest displays area', 'questText.includes("赤松林 ›")');
run('trackedQuestId="pineRegion";renderTracker()');
check('tracked quest row identifies the active route', 'questText.includes("赤松除患｜導引中")');
run('trackedQuestId=null');
run('questStates.pineRegion.progress=20;renderTracker()');
check('ready quest displays handoff NPC', 'questText.includes("竹林村・秦遠 ›")&&questText.includes("返回交付")');
run('questStates.pineRegion.progress=0;renderTracker()');
const questColors=run('questTextColors');
for(const label of ['赤松除患','赤松林狩獵20隻怪物','獎勵：經驗 350｜銀兩 300｜強化石 10','0/20']){
 const color=questColors[label];
 assert.ok(color&&/^#[0-9a-f]{6}$/i.test(color), label);
 assert.ok((luminance(color)+.05)/(luminance('#142420')+.05)>=4.5,label+' legible on quest card');
 passed++;
}
run('questStates={};renderTracker()');
check('empty tracker shows where to pick up quests','questText.includes("前往竹林村，與有任務標記的人物交談。")');
check('empty tracker renders on page zero', 'questPage===0&&questText.includes("尚未接取任務")');

// Execute actual runtime functions with isolated dependencies.
const combat=vm.createContext({});
const line=name=>{const m=source.split('\n').find(l=>l.startsWith('function '+name+'('));assert(m,name);return m};
vm.runInContext(line('rollQuality')+'\n'+line('regionalCount')+'\n'+line('regionalBonus')+'\n'+line('combatCrit')+`
let equipped='w',gear={a:'a',b:'b',c:'c'},inventory=['w','a','b','c'],set='moon';
function itemDef(){return {set}} function specialTotal(){return 8}
`,combat);
for(const [n,t] of [[0,0],[.799,0],[.8,1],[.95,2],[.98,3],[.995,4],[.999,5]]){assert.equal(vm.runInContext('rollQuality(()=>'+n+').tier',combat),t);passed++}
for(const [expr,want] of [['regionalCount("moon")',4],['regionalBonus("crit")',8],['combatCrit(100,()=>0)',170],['combatCrit(100,()=>.99)',100],['set="frost";regionalBonus("guard")',7],['regionalBonus("def")',10],['gear.c=null;regionalBonus("def")',0]]){assert.equal(vm.runInContext(expr,combat),want,expr);passed++}

for(const [id,parent,first,second] of [
 ['frostSurvey','frostRegion','frostTrailMarker','frostWatchMarker'],
 ['moonSurvey','moonRegion','moonBridgeMarker','moonRoadMarker']
]){
 const key=JSON.stringify(id), quest='questCatalog.find(q=>q.id==='+key+')';
 run('questStates={};openedChests={};silver=exp=0');
 check(id+' requires regional acceptance', '!acceptQuest('+key+',"traveler")');
 run('acceptQuest('+JSON.stringify(parent)+',"traveler")');
 check(id+' accepts with regional quest still open', 'acceptQuest('+key+',"traveler")');
 run('openedChests['+JSON.stringify(first)+']=true');
 check(id+' first landmark alone insufficient', '!questReady('+quest+',questStates['+key+'])');
 run('openedChests['+JSON.stringify(second)+']=true;claimQuest('+key+',"traveler")');
 check(id+' exploration reward', 'questStates['+key+'].claimed&&exp===questRewards['+key+'].exp');
 run('questStates=restoreQuests(JSON.parse(JSON.stringify(questStates)));claimQuest('+key+',"traveler")');
 check(id+' single reward after restore', 'silver===questRewards['+key+'].silver');
}

const forge=vm.createContext({});
vm.runInContext(['enhanceLevel','forgeCost','enhanceSafe','enhanceChance','enhanceItem'].map(line).join('\n')+`
let inventory=['weapon','armor'],enhancement={},forgeOre=50,silver=1000,destroyed=null;
const itemDef=id=>id==='weapon'?{type:'劍'}:id==='armor'?{slot:'身體'}:null;
const enhancedName=id=>id;
function destroyEnhanced(id){destroyed=id;inventory=inventory.filter(item=>item!==id);delete enhancement[id]}
`,forge);
for(const [id,safe,firstRisk,lastChance] of [['weapon',6,60,15],['armor',4,60,10]]){
 const item=JSON.stringify(id),evaluate=expression=>vm.runInContext(expression,forge);
 evaluate('inventory=["weapon","armor"];enhancement={};forgeOre=50;silver=1000;destroyed=null');
 assert.equal(evaluate('enhanceSafe('+item+')'),safe);
 evaluate('enhancement['+item+']='+ (safe-1));
 assert.equal(evaluate('enhanceItem('+item+',()=>.999)'), '強化成功 +'+safe);
 assert.equal(evaluate('silver'),1000-30*safe);
 assert.equal(evaluate('forgeOre'),50-safe);
 assert.equal(evaluate('enhanceChance('+item+')'),firstRisk);
 assert.equal(evaluate('enhanceItem('+item+',()=>.6)'), '強化失敗！'+id+' 已永久損毀');
 assert.equal(evaluate('destroyed'),id);
 evaluate('inventory=["weapon","armor"];enhancement['+item+']=9');
 assert.equal(evaluate('enhanceChance('+item+')'),lastChance);
 assert.match(evaluate('enhanceItem('+item+',()=>0)'),/成功 \+10/);
 assert.equal(evaluate('enhanceItem('+item+',()=>0)'), '已達強化上限');
 passed+=10;
}
console.log(passed+' checks passed');
