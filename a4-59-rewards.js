// Existing field, quest, chest and shop tables remain available for legacy rewards.
const automaticLootTier=2;
const rewardRestrictions=Object.freeze({
 '月脈斷星劍':{kind:'equipment',source:'moon-challenge'},
 '月脈逐星弓':{kind:'equipment',source:'moon-challenge'},
 '月脈破辰槍':{kind:'equipment',source:'moon-challenge'},
 '落星玄符':{kind:'equipment',source:'pass-warden'},
 '渡潮束帶':{kind:'equipment',source:'tide-keeper'},
 '霜印佩':{kind:'equipment',source:'frost-realm'},
 '秘境玄衣':{kind:'equipment',source:'frost-realm'},
 'frost-jade':{kind:'material',source:'frost-realm'},
 'frost-sword':{kind:'manual',source:'frost-realm'},
 'frost-bow':{kind:'manual',source:'frost-realm'},
 'frost-spear':{kind:'manual',source:'frost-realm'}
});
function rewardAllowed(name,kind,source){
 const rule=Object.hasOwn(rewardRestrictions,name)?rewardRestrictions[name]:null;
 return rule?kind===rule.kind&&source===rule.source:kind==='equipment';
}
function automaticGearAllowed(name,quality){
 const item=itemData[name];
 return Boolean(item&&item.tier<=automaticLootTier&&quality?.tier===item.tier&&
  rewardAllowed(name,'equipment','online')&&equipmentFamilies.some(family=>family[item.tier]===name));
}
function groundRewardSource(drop){
 if(huntSession||drop.automatic===true)return 'online';
 // C03 did not tag ground drops. Its only legitimate talisman drop was on map 10.
 if(mapId===10&&drop.name==='落星玄符'&&drop.source===undefined)return 'pass-warden';
 if(mapId===10&&drop.source==='pass-warden')return 'pass-warden';
 return mapId===11&&drop.source==='tide-keeper'?'tide-keeper':'field';
}
