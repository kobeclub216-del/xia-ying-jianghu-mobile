// Stops are deliberately separate from walking portals and monster formation centers.
const waystations=Object.freeze({
 3:{x:447,y:492},6:{x:161,y:527,quest:'pineRegion'},7:{x:161,y:527,quest:'cliffRegion'},
 8:{x:161,y:527,quest:'frostRegion'},9:{x:161,y:527,quest:'moonRegion'},
 10:{x:161,y:527,quest:'starPass'},11:{x:161,y:527,quest:'tideRoute'}
});
let waystationPanel=false;
let waystationNotice='';

let visitedWorldAreas=new Set([1]);
function restoreWorldExploration(saved){
 const values=Array.isArray(saved)?saved.filter(id=>Number.isInteger(id)&&Object.hasOwn(worldMaps,id)):[];
 const areas=new Set([1,mapId,...Object.keys(regionStates).map(Number),...values]);
 if(sectId||questCatalog.some(q=>q.npc!=='ferryman'&&questStates[q.id]))areas.add(3);
 return areas;
}
function exploredWorldArea(id){
 return visitedWorldAreas.has(id);
}
function waystationUnlocked(id){
 const stop=waystations[id];
 return Boolean(stop&&exploredWorldArea(id)&&(!stop.quest||questStates[stop.quest]?.claimed===true));
}
function worldAreaProgress(id){
 const quest=regionalQuestCatalog.find(entry=>entry.map===id);
 const state=questStates[quest?.id];
 let label=exploredWorldArea(id)?'已探索':'未探索';
 if(state?.claimed)label+='｜委託完成';
 else if(state)label+='｜委託中';
 const areaEnemies=id===mapId?(challengeRun?.field.enemies??enemies):regionStates[id]?.enemies;
 if(state?.bossDone||areaEnemies?.some(enemy=>enemy.boss&&enemy.hp<=0))label+='｜首領已敗';
 return label;
}
function waystationBlocker(){
 const from=waystations[mapId];
 if(offlineRecord||huntSession||challengeRun||challengePanel||huntPanel||gameOver||p.hp<=0)
  return '先結束狩獵或挑戰，再前往驛站';
 if(!from||!waystationUnlocked(mapId)||dist(from,p)>85)return '請前往已開放的驛站';
 if(p.attT>0||p.dodgeT>0||playerHurtT>0||
  enemies.some(enemy=>enemy.hp>0&&!enemy.returning&&dist(enemy,p)<(enemy.alert?300:165))||
  projectiles.some(shot=>shot.enemy&&dist(shot,p)<200))return '戰鬥中無法搭乘';
 return '';
}
function takeWaystation(id){
 const blocker=waystationBlocker();
 if(blocker){waystationNotice=blocker;return false;}
 if(!waystationUnlocked(id)||id===mapId){waystationNotice='尚未探索或完成區域委託';return false;}
 const {x,y}=waystations[id];
 if(regionStates[id]?.enemies.some(enemy=>enemy.hp>0&&!enemy.returning&&dist(enemy,{x,y})<(enemy.alert?300:165))){
  waystationNotice='目的驛站附近有敵人，請先由陸路清理';
  return false;
 }
 const before=copyRegion(jianghuGame.snapshot());
 const route={trackedQuestId,mapQuestReturn};
 captureRegion();finishRapidCast();
 if(id===3)enterVillage();
 else enterHuntingMap(id);
 p.x=x;p.y=y;
 if(!persistCurrentCharacter()){
  jianghuGame.restore(before);
  ({trackedQuestId,mapQuestReturn}=route);
  waystationPanel=true;worldMapOpen=true;waystationNotice='存檔失敗，已返回原驛站';
  return false;
 }
 waystationNotice='';waystationPanel=false;worldMapOpen=false;mapQuestReturn=null;
 return true;
}
function drawLocalWaystation(){
 const stop=waystations[mapId];
 if(!stop||!waystationUnlocked(mapId)||challengeRun)return;
 ctx.save();ctx.strokeStyle='#b2e1bc';ctx.lineWidth=3;
 ctx.beginPath();ctx.ellipse(stop.x,stop.y+15,23,9,0,0,Math.PI*2);ctx.stroke();
 ctx.font='bold 17px sans-serif';ctx.textAlign='center';ctx.fillStyle='#dfefcf';
 ctx.fillText('驛站',stop.x,stop.y-18);ctx.restore();
}
