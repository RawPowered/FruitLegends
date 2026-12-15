// Original champion designs. Shared by authoritative simulation and client.
const ability=(key,name,cost,cd,range,wind,style,baseDamage,growth,rankDamage,desc)=>Object.freeze({key,name,cost,cd,range,wind,style,baseDamage,growth,rankDamage,desc});
const champ=(title,role,stats,skills)=>Object.freeze({title,role,stats:Object.freeze(stats),skills:Object.freeze(skills)});
export const CHAMPIONS=Object.freeze(['Mango','Pear','Grape','Cherry','Strawberry']);
export const NEW_CHAMPIONS=Object.freeze({
 Grape:champ('The Raisin Regent','Commander',{hp:375,mana:260,armor:17,damage:34,speed:3.95,range:1.8,period:1.10,attackWind:.32,radius:.55},[
 ability('q','Vine Lash',32,5.2,3.6,.29,'cone',57,4,19,'Sweep enemies with a slowing vine.'),
 ability('w','Raisin Guard',35,11,0,0,'guard',0,0,0,'Harden raisin armor and restore energy.'),
 ability('e','Call the Cluster',50,14,3.2,.38,'summon',0,0,0,'Call two loyal grape scouts for 18 seconds.'),
 ability('r','Royal Harvest',85,39,4.4,.55,'rally',90,7,43,'Damage nearby enemies, rally scouts and renew their lives.')]),
 Cherry:champ('The Peel Artillerist','Ranged artillery',{hp:320,mana:240,armor:11,damage:37,speed:3.7,range:5.0,period:1.18,attackWind:.40,radius:.58,ranged:true},[
 ability('q','Pulp Shell',36,5.5,7.0,.36,'shell',74,4,24,'Lob an explosive fruit shell at a ground target.'),
 ability('w','Reinforced Peel',30,11,0,0,'guard',0,0,0,'Brace the tank against incoming damage.'),
 ability('e','Reverse Gear',38,10,3.5,.12,'dash',43,3,14,'Drive toward the cursor, slowing nearby enemies.'),
 ability('r','Orchard Barrage',90,42,8,.72,'barrage',118,8,47,'Bombard a wide targeted area with explosive pulp.')]),
 Strawberry:champ('The Crimson Thorn','Mobile duelist',{hp:310,mana:235,armor:12,damage:39,speed:4.95,range:1.55,period:.82,attackWind:.22,radius:.47},[
 ability('q','Thorn Flurry',29,3.8,2.45,.18,'cone',53,5,21,'Quick cone attack that marks a target with thorns.'),
 ability('w','Wild Bloom',30,12,0,0,'bloom',0,0,0,'Restore health and briefly reduce incoming damage.'),
 ability('e','Bramble Step',37,8,4.7,.11,'dash',51,4,18,'Leap through the grove and strike near the landing.'),
 ability('r','Crimson Tempest',78,35,3.3,.30,'tempest',104,8,43,'Spin through nearby enemies and gain temporary attack power.')])
});
export const championName=name=>CHAMPIONS.includes(name)?name:'Mango';
export const championInfo=name=>Object.hasOwn(NEW_CHAMPIONS,name)?NEW_CHAMPIONS[name]:null;
export const championTitle=name=>championInfo(name)?.title||(name==='Pear'?'The Unmovable':'The Golden Vanguard');
export function teamRoster(first){return [championName(first),...CHAMPIONS.filter(n=>n!==first)].slice(0,5);}
export const WILD_PATTERNS=Object.freeze({
 grape:Object.freeze({leader:'Vine Smash',scoutRange:1.05,leaderRange:1.35,specialRange:2.2,radius:1.35,wind:.68,damage:38,slow:1.3,cd:5.8}),
 strawberry:Object.freeze({leader:'Bramble Burst',scoutRange:.95,leaderRange:1.3,specialRange:2.6,radius:1.18,wind:.52,damage:34,slow:1.8,cd:5}),
 blueberry:Object.freeze({leader:'Blueberry Nova',scoutRange:2.8,leaderRange:3.25,specialRange:3.8,radius:1.4,wind:.85,damage:33,slow:1.15,cd:6.4,ranged:true})
});
