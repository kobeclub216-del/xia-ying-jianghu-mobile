// Seconds in simulation time. Animation data can be replaced after art acceptance.
const playerAttackTiming=Object.freeze({
 sword:{duration:.20,active:.105,animation:'sword-slash-1',distance:98,width:72},
 spear:{duration:.48,active:.17,animation:'spear-thrust',distance:190,width:95},
 bow:{duration:.42,active:.14,animation:'bow-release'},
 yude:{duration:.44,active:.16,animation:'yude',distance:205,angle:Math.PI/2},
 peidao:{duration:.52,active:.22,animation:'peidao',distance:270,angle:Math.PI/2},
 sweep:{duration:.58,active:.245,animation:'spear-sweep',distance:260,angle:1.3},
 rapid:{duration:.56,active:.12,animation:'bow-rapid',interval:.14},
 qidi:{duration:.60,active:.265,animation:'qidi',distance:330,angle:Math.PI/2},
 thrust:{duration:.60,active:.21,animation:'spear-pierce',distance:290,width:55},
 cloud:{duration:.60,active:.26,animation:'bow-pierce'}
});
// Only the first basic slash is enabled. Subsequent animation slots can nominate separate timing.
const swordBasicSequence=Object.freeze(['sword',null,null,null]);
let playerAttackEvent=null;
let bufferedPlayerAction=null;

function startPlayerAttack(id,resolve){
 const timing=playerAttackTiming[id];
 p.attT=timing.duration;
 playerAttackEvent={remaining:timing.active,weapon:equipped,face:p.face,resolve};
}
function bufferPlayerAttack(action){
 if(playerAttackEvent||p.attT>.12||p.dodgeT>0)return false;
 bufferedPlayerAction=action;
 return true;
}
function cancelPlayerAttack(){
 playerAttackEvent=null;
 bufferedPlayerAction=null;
}
function resolvePlayerAttack(dt){
 const event=playerAttackEvent;
 if(!event)return;
 if(p.hp<=0||p.dodgeT>0||event.weapon!==equipped){cancelPlayerAttack();return;}
 event.remaining-=dt;
 if(event.remaining>1e-8)return;
 playerAttackEvent=null;
 event.resolve(event.face);
}
function flushPlayerAttackBuffer(){
 if(!bufferedPlayerAction||p.attT>0)return;
 const action=bufferedPlayerAction;
 bufferedPlayerAction=null;
 action();
}
function inPlayerStrike(enemy,face,timing,behind=0){
 const forward=(enemy.x-p.x)*face;
 const dy=enemy.y-p.y;
 if(forward< -behind)return false;
 if(timing.angle!==undefined)return Math.hypot(forward,dy)<=timing.distance&&Math.abs(Math.atan2(dy,forward))<=timing.angle;
 return forward<=timing.distance&&Math.abs(dy)<=timing.width&&(timing!==playerAttackTiming.thrust||dist(p,enemy)<=timing.distance);
}
function hitPlayerStrike(move,face,damage,knockback,stagger){
 let hits=0;
 for(const enemy of enemies){
  if(enemy.hp<=0||enemy.returning||!canDamageHuntTarget(enemy)||!inPlayerStrike(enemy,face,playerAttackTiming[move],move==='sword'?15:move==='spear'?20:0))continue;
  const hp=enemy.hp;
  damageEnemy(enemy,typeof damage==='function'?damage(enemy):damage,face*knockback,stagger);
  if(enemy.hp<hp)hits++;
 }
 return hits;
}

// First intersection of a swept projectile with a circular hurtbox, in frame order.
function projectileEntry(x,y,dx,dy,target,radius){
 const rx=target.x-x,ry=target.y-y;
 const len=dx*dx+dy*dy,offset=rx*rx+ry*ry-radius*radius;
 if(offset<=0)return 0;
 if(len===0)return Infinity;
 const dot=rx*dx+ry*dy;
 const discriminant=dot*dot-len*offset;
 if(dot<=0||discriminant<0)return Infinity;
 const t=(dot-Math.sqrt(discriminant))/len;
 return t<=1?t:Infinity;
}
function advanceProjectiles(dt){
 for(const arrow of projectiles){
  if(arrow.life<=0)continue;
  const step=Math.min(dt,arrow.life)*arrow.speed;
  const dx=arrow.dx*step,dy=arrow.dy*step;
  if(arrow.enemy){
   if(p.hp>0&&projectileEntry(arrow.x,arrow.y,dx,dy,p,29)!==Infinity){
    if(invuln<=0)hurtPlayer(arrow.dmg,.45);
    arrow.life=0;
   }
  }else{
   let first=null,best=Infinity;
   for(const enemy of enemies){
    if(enemy.hp<=0||enemy.returning||!canDamageHuntTarget(enemy)||arrow.pierceHits?.has(enemy))continue;
    const entry=projectileEntry(arrow.x,arrow.y,dx,dy,enemy,42);
    if(entry===Infinity)continue;
    if(arrow.pierceHits){
     arrow.pierceHits.add(enemy);
     damageEnemy(enemy,arrow.dmg,arrow.dx*25,.08,arrow);
     if(arrow.pierceHits.size===1)gainProficiency('cloud',1);
     else if(arrow.pierceHits.size===2)addProficiency('cloud',2);
    }else if(entry<best){first=enemy;best=entry;}
   }
   if(first){
    if(arrow.rapidHits)arrow.rapidHits.add(first);
    damageEnemy(first,arrow.dmg,arrow.dx*25,.08,arrow);
    arrow.life=0;
   }
  }
  arrow.x+=dx;arrow.y+=dy;arrow.life-=dt;
 }
 projectiles=projectiles.filter(a=>a.life>0&&a.x>-30&&a.x<W+30&&a.y>120&&a.y<620);
}
