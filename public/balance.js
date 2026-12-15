// Shared counterplay math; no arbitrary champion-versus-champion damage bonuses.
export const GROWTH=Object.freeze({Mango:{hp:45,mana:15,damage:5,armor:2,ward:1.4},Pear:{hp:57,mana:12,damage:3,armor:2.8,ward:2},Grape:{hp:43,mana:19,damage:3.5,armor:1.6,ward:1.8},Cherry:{hp:35,mana:17,damage:4.2,armor:1.3,ward:1.2},Strawberry:{hp:36,mana:14,damage:5.4,armor:1.5,ward:1.4}});
export const BASE_WARD=Object.freeze({Mango:14,Pear:20,Grape:18,Cherry:12,Strawberry:12});
export const MATCHUPS=Object.freeze({
 Mango:{strength:'Reliable duels and wave clearing',weakness:'Kiting and coordinated crowd control',tip:'Hold Charge until ranged enemies retreat; use Guard before their burst.',build:['edge','stride','heart']},
 Pear:{strength:'Absorbing burst and interrupting dives',weakness:'Armor penetration and repeated ranged attacks',tip:'Save Belly Charge or Orchard Quake to interrupt incoming attacks.',build:['shell','stride','heart']},
 Grape:{strength:'Sustained pressure and jungle control',weakness:'Area damage against clustered scouts',tip:'Summon scouts before engaging; avoid clustering them under artillery.',build:['crown','peel','heart']},
 Cherry:{strength:'Ranged zoning and clearing grouped enemies',weakness:'Mobile melee fighters and long cooldowns',tip:'Keep Reverse Gear available and aim artillery where opponents will move.',build:['crown','thorn','stride']},
 Strawberry:{strength:'Diving isolated ranged heroes and sustaining duels',weakness:'Crowd control and healing reduction',tip:'Bait defensive abilities, then dash in; heal while disengaging.',build:['edge','thorn','stride']}
});
export const COUNTER_LIMITS=Object.freeze({pierce:.45,spellPierce:.35,tenacity:.45,antiheal:.35,antihealSeconds:4,antiSummon:.5});
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function damageType(u,slot){return u.name==='Cherry'&&(slot===0||slot===3)||u.name==='Grape'&&slot===3?'nectar':'physical';}
export function damageAmount(target,raw,source,type='physical'){
 const a=source.itemStats||{},ward=target.kind==='hero'?(target.ward??BASE_WARD[target.name]??14):target.armor;
 const resistance=type==='nectar'?ward:target.armor;
 const pierce=source.kind==='hero'?clamp(type==='nectar'?(a.spellPierce||0):(a.pierce||0),0,type==='nectar'?COUNTER_LIMITS.spellPierce:COUNTER_LIMITS.pierce):0;
 const multiplier=target.kind==='summon'&&source.kind==='hero'?1+clamp(a.antiSummon||0,0,COUNTER_LIMITS.antiSummon):1;
 return Math.max(1,Math.round(raw*multiplier*100/(100+Math.max(0,resistance||0)*(1-pierce))*(target.guard>0?(target.guardFactor??(target.name==='Pear'?.25:.35)):1)));
}
export function recoveryFactor(u){return u.wounded>0?1-COUNTER_LIMITS.antiheal:1;}
export function controlDuration(u,seconds){return seconds*(1-clamp(u.itemStats?.tenacity||0,0,COUNTER_LIMITS.tenacity));}
export function counterItems(enemies){
 const heroes=enemies.filter(e=>e.kind==='hero'),suggest=[];
 if(heroes.some(e=>e.name==='Pear'||e.armor>=40))suggest.push({id:'piercer',reason:'Break through heavy armor'});
 if(heroes.some(e=>e.name==='Cherry'||e.name==='Grape'))suggest.push({id:'ward',reason:'Resist nectar ability damage'});
 if(heroes.some(e=>e.name==='Strawberry'||e.itemStats?.lifesteal>=.08))suggest.push({id:'blight',reason:'Reduce healing and lifesteal'});
 if(heroes.some(e=>e.name==='Pear'||e.name==='Grape'))suggest.push({id:'resolve',reason:'Shorten crowd control'});
 if(heroes.some(e=>e.name==='Grape'))suggest.push({id:'reaper',reason:'Clear summoned scouts'});
 if(heroes.some(e=>e.ward>=35))suggest.push({id:'sour',reason:'Pierce nectar resistance'});
 return suggest;
}
export function targetScore(u,e,all){
 const dist=Math.hypot(u.x-e.x,u.z-e.z),hp=e.hp/e.maxHp,near=all.filter(a=>a.kind==='hero'&&a.team===e.team&&a.id!==e.id&&a.hp>0&&Math.hypot(a.x-e.x,a.z-e.z)<3.6).length;
 return 5-dist*.55+(1-hp)*3+(u.name==='Strawberry'&&e.name==='Cherry'?1.3:0)+(u.name==='Pear'&&['Strawberry','Mango'].includes(e.name)?1:0)-(e.guard>0?2.1:0)-(u.name==='Cherry'?0:near*.70);
}
export function combatTarget(u,units,range=7){return units.filter(e=>e.kind==='hero'&&e.team!==u.team&&e.hp>0&&Math.hypot(u.x-e.x,u.z-e.z)<=range).sort((a,b)=>targetScore(u,b,units)-targetScore(u,a,units)||a.id-b.id)[0]||null;}
export function threatenedBy(u,units,hazards){
 for(const h of hazards||[])if(h.ttl>0&&Math.hypot(u.x-h.x,u.z-h.z)<h.radius+u.radius+.18)return h;
 for(const e of units){if(e.team===u.team||e.hp<=0||!e.wind)continue;const w=e.wind;let p=null,r=0;
 if(w.type==='wildSkill'||w.type==='acid'){p=w;r=w.radius||1.8;}
 else if(w.type==='skill'&&['shell','barrage'].includes(w.ability?.style)){p=w.point;r=w.ability.style==='barrage'?2.55:1.35;}
 if(p&&Math.hypot(u.x-p.x,u.z-p.z)<r+u.radius+.18)return {x:p.x,z:p.z,radius:r};
 }return null;
}
export function dodgeGoal(u,h){const dx=u.x-h.x,dz=u.z-h.z,len=Math.hypot(dx,dz),a=len>.01?Math.atan2(dz,dx):u.facing+Math.PI/2,r=h.radius+u.radius+.55;return {x:clamp(h.x+Math.cos(a)*r,-23,23),z:clamp(h.z+Math.sin(a)*r,-15,15)};}
