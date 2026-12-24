const realmManuals=Object.freeze({
 '劍俠':{id:'frost-sword',name:'疊霜劍譜',skill:'yude',effect:'氣血七成以上，持劍近擊傷害 +6%'},
 '遊俠':{id:'frost-bow',name:'候風弓卷',skill:'rapid',effect:'距目標 220 以上時，弓箭傷害 +6%'},
 '武者':{id:'frost-spear',name:'沉鋒槍訣',skill:'sweep',effect:'施展橫掃後一秒內，承受傷害 -8%'}
});
const realmManualCost=Object.freeze({jade:3,silver:500,level:25,mastery:5});
let realmTraining={jade:0,scroll:false,learned:false};
function restoreRealmTraining(raw){
 const jade=Number.isInteger(raw?.jade)?clamp(raw.jade,0,99):0;
 const learned=raw?.learned===true;
 return {jade,scroll:!learned&&raw?.scroll===true,learned};
}
function realmTrainingLoot(config,random=Math.random){
 if(!config.jade)return null;
 const manual=realmManuals[playerJob];
 return {
  jade:rewardAllowed('frost-jade','material',config.source)?config.jade:0,
  scroll:!realmTraining.learned&&!realmTraining.scroll&&
   rewardAllowed(manual.id,'manual',config.source)&&random()<config.manualChance
 };
}
function learnRealmManual(){
 const manual=realmManuals[playerJob],cost=realmManualCost;
 if(realmTraining.learned)return '已習得 '+manual.name;
 if(!realmTraining.scroll)return '先從霜印秘境取得職業秘籍';
 if(level<cost.level||!isLearnedMartial(manual.skill)||martialGrowth[manual.skill].level<cost.mastery)
  return '需要角色 Lv.'+cost.level+' 與基礎武學 Lv.'+cost.mastery;
 if(realmTraining.jade<cost.jade||silver<cost.silver)return '需要霜印玉 '+cost.jade+' 枚及 '+cost.silver+' 銀兩';
 const prior=realmTraining;
 realmTraining={jade:prior.jade-cost.jade,scroll:false,learned:true};
 silver-=cost.silver;
 if(!persistCurrentCharacter()){
  realmTraining=prior;silver+=cost.silver;
  return '存檔失敗，研讀已撤回';
 }
 return '習得 '+manual.name;
}
function realmManualDamage(enemy,damage){
 if(huntSession||!realmTraining.learned||!canEquipWeapon(equipped))return damage;
 const distance=dist(p,enemy);
 if((playerJob==='劍俠'&&p.hp>=p.max*.7&&distance<=155)||(playerJob==='遊俠'&&distance>=220))
  return Math.round(damage*1.06);
 return damage;
}
function realmManualDefense(damage){
 return !huntSession&&realmTraining.learned&&playerJob==='武者'&&weaponType()==='長槍'&&sweepCD>2.8
  ?damage*.92:damage;
}
function drawRealmManual(){
 if(martialTab==='light'||(!realmTraining.scroll&&!realmTraining.learned&&!realmTraining.jade&&!realmUnlocked()))return;
 const manual=realmManuals[playerJob];
 ctx.save();hudPanel(395,531,492,55,false);
 ctx.fillStyle='#f4ddb0';ctx.font='bold 17px sans-serif';ctx.textAlign='left';
 ctx.fillText(manual.name+'｜'+manual.effect,407,553,465);
 ctx.fillStyle='#fff1d6';ctx.font='14px sans-serif';
 ctx.fillText(realmTraining.learned?'已習得，手動戰鬥生效':(realmTraining.scroll?'秘籍已取得':'秘籍未取得')+
  '｜霜印玉 '+realmTraining.jade+'／3｜500 銀兩',407,576,355);
 if(realmTraining.scroll){
  hudPanel(792,553,84,27,true);ctx.fillStyle='#fff1d6';ctx.fillText('研讀',820,572);
 }
 ctx.restore();
}
