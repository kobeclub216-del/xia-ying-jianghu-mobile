const tideCrossing=Object.freeze({west:565,east:705,bridgeTop:374,bridgeBottom:447});
function tideFooting(actor){
 const {west,east,bridgeTop,bridgeBottom}=tideCrossing;
 const inShallows=mapId===11&&actor.x>west&&actor.x<east&&(actor.y<bridgeTop||actor.y>bridgeBottom);
 return inShallows ? .57 : 1;
}
function drawTideCrossing(){
 const {west,east,bridgeTop,bridgeBottom}=tideCrossing;
 ctx.save();
 const water=ctx.createLinearGradient(0,260,W,565);
 water.addColorStop(0,'#335f62');
 water.addColorStop(.5,'#437382');
 water.addColorStop(1,'#253d41');
 ctx.fillStyle='#294540';ctx.fillRect(-20,256,W+40,H-230);
 ctx.fillStyle=water;ctx.fillRect(west,253,east-west,H-230);
 ctx.fillStyle='#568881';
 for(let y=270;y<670;y+=23){
  ctx.fillRect(west+18,y,52,2);ctx.fillRect(west+79,y+9,42,2);
 }
 ctx.fillStyle='#8c6e45';ctx.fillRect(west-20,bridgeTop,east-west+40,bridgeBottom-bridgeTop);
 ctx.strokeStyle='#3d3325';
 for(let x=west-13;x<east+17;x+=15)ctx.strokeRect(x,bridgeTop,12,bridgeBottom-bridgeTop);
 ctx.textAlign='center';ctx.fillStyle='#fff1cf';ctx.font='bold 22px sans-serif';
 ctx.fillText('蘆灣渡・舊棧道',635,343);
 ctx.font='16px sans-serif';ctx.fillText('淺灘減速',635,534);
 ctx.restore();
}
