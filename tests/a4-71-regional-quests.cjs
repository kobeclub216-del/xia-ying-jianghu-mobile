// Run: node tests/a4-71-regional-quests.cjs
const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const source=fs.readFileSync(require('node:path').join(__dirname,'../a4-59-game-runtime.js'),'utf8');
const slice=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);assert(i>=0&&j>i);return source.slice(i,j)};
const ctx=vm.createContext({});
vm.runInContext(slice('const monsterCatalog=','function monsterProfile(')+slice('const regionalQuestCatalog=','function openQuests(')+`
let openedChests={},forgeOre=0,silver=0,exp=0,sectId=null,full=false;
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
console.log(passed+' checks passed');
