// All distances are world units. Only special boss moves draw a ground preview.
const enemyMoves=Object.freeze({
 slash:{windup:.34,reach:88,angle:1.05,recovery:.66,knockback:22},
 quick:{windup:.27,reach:85,angle:.92,recovery:.72,knockback:9,follow:.36,scale:.88},
 pike:{windup:.48,reach:146,angle:.43,recovery:.85,knockback:38},
 sweep:{windup:.62,reach:125,angle:1.3,recovery:.96,knockback:42},
 counter:{windup:.52,reach:118,angle:.91,recovery:1.15,knockback:32,guard:true},
 pounce:{windup:.50,reach:230,recovery:1.02,dash:.38,speed:410,radius:48,knockback:38},
 bossSlash:{windup:.39,reach:126,angle:1.16,recovery:.78,knockback:32,scale:.76},
 bossHeavy:{windup:.88,reach:150,recovery:1.24,special:true,knockback:70,scale:1.08},
 bossCharge:{windup:.75,reach:350,recovery:1.03,dash:.48,speed:520,radius:66,special:true,knockback:60,scale:.91},
 bossVolley:{windup:.87,reach:420,recovery:1.23,volley:true,special:true}
});
const enemyTactics=Object.freeze({
 bandit:{speed:94,moves:['slash']},guard:{speed:91,moves:['slash']},scout:{speed:112,moves:['slash'],flank:true},
 raider:{speed:139,moves:['quick','slash'],flank:true},
 frostBlade:{speed:117,moves:['quick','slash'],flank:true},tideRunner:{speed:136,moves:['quick','slash'],flank:true},
 sentinel:{speed:84,moves:['pike','sweep']},cliffGuard:{speed:81,moves:['counter','pike']},
 moonGuard:{speed:91,moves:['counter','sweep'],flank:true},realmSeal:{speed:91,moves:['counter','pike']},
 commander:{speed:109,moves:['pounce','pike']},moonCaptain:{speed:120,moves:['pounce','pike']},
 pineWolf:{speed:162,moves:['pounce','quick'],flank:true},
 passScout:{speed:113,moves:['pike','quick'],flank:true}
});
const enemyActions=new WeakMap();
const enemySequences=new WeakMap();

function cancelEnemyAttack(enemy){
 enemyActions.delete(enemy);
 enemy.warn=enemy.chargeWarn=enemy.chargeT=0;
 enemy.volleyPending=false;
}
function resetEnemyAttacks(list){
 for(const enemy of list){
  cancelEnemyAttack(enemy);
  enemySequences.delete(enemy);
  enemy.aimT=enemy.burstT=enemy.burstLeft=0;
 }
}
function chooseEnemyMove(enemy,distance,sequence){
 if(enemy.boss){
  const phase=bossPhase(enemy);
  if(distance>117){
   if(phase>=2&&sequence%3===2&&distance<=420)return 'bossVolley';
   if(distance<=320&&sequence%3!==0)return 'bossCharge';
   if(distance>210)return null;
  }
  if(sequence%3===1&&distance<=143)return 'bossHeavy';
  return distance<=117?'bossSlash':null;
 }
 const tactics=enemyTactics[rareBase(enemy.monsterId)]||enemyTactics.bandit;
 const move=tactics.moves[sequence%tactics.moves.length];
 const spec=enemyMoves[move];
 return distance<=spec.reach-(spec.dash?18:7)?move:null;
}
function startEnemyMove(enemy,id){
 const move=enemyMoves[id];
 const angle=Math.atan2(p.y-enemy.y,p.x-enemy.x);
 enemyActions.set(enemy,{id,angle,remaining:move.windup,phase:'ready',landed:false});
 enemy.artFace=Math.cos(angle)<0?-1:1;
 enemy.warn=move.dash?0:move.windup;
 enemy.chargeWarn=move.dash?move.windup:0;
}
function enemyGuardDamage(enemy,damage,source=p){
 const action=enemyActions.get(enemy);
 if(!action||action.phase!=='ready'||!enemyMoves[action.id].guard)return damage;
 const angle=Math.atan2(source.y-enemy.y,source.x-enemy.x);
 return Math.cos(angle-action.angle)>.45?Math.max(1,Math.round(damage*.63)):damage;
}
function enemySpecialPreview(enemy){
 const action=enemyActions.get(enemy);
 return enemy.boss&&action?.phase==='ready'&&enemyMoves[action.id].special?action:null;
}
function enemyBraced(enemy){
 return Boolean(enemySpecialPreview(enemy));
}
function enemyStrike(enemy,action){
 const move=enemyMoves[action.id];
 if(p.hp<=0||invuln>0)return;
 const distance=dist(p,enemy);
 const bearing=Math.atan2(p.y-enemy.y,p.x-enemy.x);
 if(distance>move.reach||(move.angle&&Math.cos(bearing-action.angle)<Math.cos(move.angle)))return;
 const direction=Math.cos(action.angle)<0?-1:1;
 const scale=move.scale??1;
 hurtPlayer(Math.round(monsterProfile(enemy).attack*scale),move.follow?.29:.45);
 p.x=clamp(p.x+direction*move.knockback,70,1210);
 shake=Math.max(shake,move.special?8:4);
}
function finishEnemyAttack(enemy,move){
 cancelEnemyAttack(enemy);
 // Late-phase bosses recover faster while still leaving room to punish the committed move.
 enemy.cd=move.recovery*(enemy.boss&&bossPhase(enemy)===3?.83:1);
}
function advanceEnemyMove(enemy,action,dt){
 const move=enemyMoves[action.id];
 action.remaining-=dt;
 if(action.phase==='dash'){
  const step=Math.min(dt,Math.max(0,action.remaining+dt));
  const fromX=enemy.x,fromY=enemy.y;
  enemy.x=clamp(fromX+Math.cos(action.angle)*move.speed*step,55,1225);
  enemy.y=clamp(fromY+Math.sin(action.angle)*move.speed*step*.82,185,555);
  enemy.chargeT=Math.max(0,action.remaining);
  if(!action.landed&&projectileEntry(fromX,fromY,enemy.x-fromX,enemy.y-fromY,p,move.radius)!==Infinity){
   action.landed=true;
   if(p.hp>0&&invuln<=0){
    hurtPlayer(Math.round(monsterProfile(enemy).attack*(move.scale??1)),.52);
    p.x=clamp(p.x+Math.cos(action.angle)*move.knockback,70,1210);
   }
  }
  if(action.remaining<=0)finishEnemyAttack(enemy,move);
  return;
 }
 enemy.warn=move.dash?0:Math.max(0,action.remaining);
 enemy.chargeWarn=move.dash?Math.max(0,action.remaining):0;
 if(action.remaining>1e-8)return;
 enemy.artStrike=.24;
 if(move.dash){
  action.phase='dash';action.remaining=move.dash;enemy.chargeT=move.dash;
  return;
 }
 if(move.volley){
  enemy.volleyAngle=action.angle;
  bossVolley(enemy);
 }else enemyStrike(enemy,action);
 if(move.follow&&action.phase==='ready'){
  action.phase='follow';action.remaining=move.follow;
 }else finishEnemyAttack(enemy,move);
}
function updateEnemyCombat(enemy,dt){
 if(enemy.hp<=0||p.hp<=0)return;
 enemy.cd=Math.max(0,enemy.cd-dt);enemy.down=Math.max(0,enemy.down-dt);enemy.hit=Math.max(0,enemy.hit-dt);
 enemy.artStrike=Math.max(0,(enemy.artStrike||0)-dt);
 if(!huntingAI(enemy,dt)||enemy.monsterId==='realmKeeper'&&(challengeRun?.shield||challengeRun?.ring)){
  cancelEnemyAttack(enemy);
  return;
 }
 if(enemy.archer){updateBanditArcher(enemy,dt);return;}
 if((enemy.down>0||enemy.hit>0)&&!enemyBraced(enemy)){cancelEnemyAttack(enemy);return;}
 const action=enemyActions.get(enemy);
 if(action){advanceEnemyMove(enemy,action,dt);return;}
 const dx=p.x-enemy.x,dy=p.y-enemy.y,distance=Math.hypot(dx,dy);
 const sequence=enemySequences.get(enemy)||0;
 const move=chooseEnemyMove(enemy,distance,sequence);
 if(move&&enemy.cd<=0){
  startEnemyMove(enemy,move);
  enemySequences.set(enemy,sequence+1);
  return;
 }
 const tactics=enemyTactics[rareBase(enemy.monsterId)]||enemyTactics.bandit;
 const speed=enemy.boss?99:tactics.speed;
 const side=enemy.spawnY>410?1:-1;
 const flank=tactics.flank&&distance>112&&distance<260?side*36:0;
 const height=dy+flank;
 const walk=Math.hypot(dx,height)||1;
 if(distance>(move?70:49)){
  enemy.x=clamp(enemy.x+dx/walk*speed*dt,55,1225);
  enemy.y=clamp(enemy.y+height/walk*speed*.78*dt,185,555);
 }
}
function drawSpecialEnemyPreview(enemy){
 const action=enemySpecialPreview(enemy);
 if(!action)return;
 ctx.save();ctx.strokeStyle='#ff6154';ctx.fillStyle='#ff46352b';ctx.lineWidth=4;
 ctx.translate(enemy.x,enemy.y);
 if(action.id==='bossCharge'){
  const {speed,dash,radius}=enemyMoves.bossCharge;
  const x=Math.cos(action.angle)*speed*dash;
  const y=Math.sin(action.angle)*speed*dash*.82;
  const length=Math.hypot(x,y);
  ctx.rotate(Math.atan2(y,x));
  ctx.beginPath();
  ctx.moveTo(0,-radius);ctx.lineTo(length,-radius);
  ctx.arc(length,0,radius,-Math.PI/2,Math.PI/2);
  ctx.lineTo(0,radius);ctx.arc(0,0,radius,Math.PI/2,3*Math.PI/2);
  ctx.closePath();ctx.fill();ctx.stroke();
 }else{
  ctx.beginPath();
  if(action.id==='bossVolley'){
   const angle=bossVolleyCount(enemy)*.11;
   ctx.moveTo(0,0);ctx.arc(0,0,400,action.angle-angle,action.angle+angle);ctx.closePath();
  }else ctx.arc(0,0,enemyMoves.bossHeavy.reach,0,Math.PI*2);
  ctx.fill();ctx.stroke();
 }
 ctx.restore();
}
function drawEnemyWindup(enemy){
 const action=enemyActions.get(enemy);
 if(!action||action.phase==='dash'||enemySpecialPreview(enemy))return;
 const face=enemy.artFace||1;
 // Small weapon glint, anchored to the enemy. Formal animation may replace it.
 ctx.save();ctx.strokeStyle='#ffe4a4';ctx.lineWidth=3;
 ctx.beginPath();ctx.moveTo(enemy.x+12*face,enemy.y-34);
 ctx.lineTo(enemy.x+33*face,enemy.y-52);ctx.stroke();
 ctx.restore();
}
