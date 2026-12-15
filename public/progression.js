// Shared, deterministic economy and ability advancement. All mutations go through Match.
export const MAX_LEVEL=16;
export const ULT_LEVELS=Object.freeze([3,7,11]);
export const JUNGLE_BUFF_SECONDS=45;
export const ITEM_SLOTS=6;
const make=(id,name,cost,category,stats,desc,recipe=[],extra={})=>Object.freeze({id,name,cost,category,stats:Object.freeze(stats),desc,recipe:Object.freeze(recipe),...extra});
export const ITEMS=Object.freeze([
 make('blade','Ironblade',300,'Attack',{damage:12},'+12 attack damage'),
 make('plate','Barkplate',300,'Defense',{maxHp:80,armor:10},'+80 health · +10 armor'),
 make('boots','Swiftleaf',250,'Mobility',{speed:.55},'+0.55 move speed',[],{unique:'boots'}),
 make('seed','Amber Seed',250,'Ability',{maxMana:75},'+75 energy'),
 make('fang','Raisin Fang',350,'Attack',{damage:8,lifesteal:.08},'+8 damage · 8% basic attack lifesteal'),
 make('bloom','Blossom Charm',300,'Ability',{regen:2.5,haste:.08},'+2.5 energy/sec · 8% shorter ability cooldowns'),
 make('peel','Citrus Bulwark',450,'Defense',{maxHp:140,armor:16},'+140 health · +16 armor',['plate']),
 make('edge','Mango Sunblade',800,'Attack',{damage:36,lifesteal:.13},'+36 damage · 13% basic attack lifesteal',['blade','fang']),
 make('crown','Crown of the Orchard',850,'Ability',{maxMana:160,regen:5,haste:.18},'+160 energy · +5 energy/sec · 18% shorter cooldowns',['seed','bloom']),
 make('shell','Pineapple Aegis',950,'Defense',{maxHp:245,armor:34},'+245 health · +34 armor',['peel','plate']),
 make('stride','Banana Windwalkers',550,'Mobility',{speed:.95,attackSpeed:.10},'+0.95 speed · 10% faster attacks',['boots'],{unique:'boots'}),
 make('thorn','Bramblebreaker',700,'Attack',{damage:27,attackSpeed:.20},'+27 damage · 20% faster attacks',['blade']),
 make('heart','Dragonfruit Heart',1200,'Defense',{maxHp:220,damage:25,armor:18,haste:.10},'+220 health · +25 damage · +18 armor · 10% shorter cooldowns',['plate','blade','seed']),
 make('nectar','Healing Nectar',55,'Consumable',{},'Restore up to 120 health over 8s',[],{consumable:'health'}),
 make('juice','Blueberry Elixir',55,'Consumable',{},'Restore up to 100 energy over 8s',[],{consumable:'mana'})
]);
export const itemById=id=>ITEMS.find(i=>i.id===id);
export function purchaseQuote(items,id){
 const item=itemById(id);if(!item)return null;const remaining=items.slice(),used=[];let credit=0;
 for(const part of item.recipe){const at=remaining.indexOf(part);if(at>=0){remaining.splice(at,1);used.push(part);credit+=itemById(part).cost;}}
 const conflict=item.unique&&remaining.some(i=>itemById(i)?.unique===item.unique);
 return {item,cost:item.cost-credit,remaining,used,allowed:!conflict&&remaining.length<ITEM_SLOTS};
}
export function inventoryStats(items){const out={damage:0,maxHp:0,armor:0,speed:0,maxMana:0,lifesteal:0,regen:0,haste:0,attackSpeed:0};for(const id of items)for(const [k,v] of Object.entries(itemById(id)?.stats||{}))out[k]+=v;return out;}
export function rankCap(level,slot){return slot===3?ULT_LEVELS.filter(l=>level>=l).length:Math.min(5,1+Math.floor((level-1)/2));}
export function canRank(u,slot){return Number.isInteger(slot)&&slot>=0&&slot<4&&u.skillPoints>0&&u.ranks[slot]<rankCap(u.level,slot);}
export function rankedSkill(u,base,slot){
 const rank=u.ranks[slot],n=Math.max(0,rank-1),heavy=u.name==='Pear',haste=Math.min(.45,u.itemStats?.haste||0);
 return {...base,rank,cap:rankCap(u.level,slot),cost:base.cost+n*(slot===3?6:3),cd:Math.round(base.cd*(1-n*(slot===3?.12:.09))*(1-haste)*100)/100,range:base.range+n*(slot===2?.25:slot===1?0:.12),
 damage:base.baseDamage!==undefined?base.baseDamage+u.level*base.growth+n*base.rankDamage:slot===0?(heavy?76:65)+u.level*5+n*22:slot===2?(heavy?55:48)+u.level*4+n*17:slot===3?(heavy?85:95)+u.level*9+n*55:0,
 guard:(heavy?4:2.8)+n*.55,guardFactor:Math.max(.15,(heavy?.25:.35)-n*.025),empower:7+n*2,slow:1.5+n*.20,stun:(slot===3?1.2:.65)+n*.15};
}
export function skillDescription(k,slot){if(k.style==='summon')return '2 scouts · 18s lifetime · rank '+k.rank;if(k.style==='rally')return 'Rally scouts · '+Math.round(k.damage)+' damage';if(k.style==='bloom')return 'Heal '+(55+Math.max(0,k.rank-1)*22)+' HP · guard';if(slot===1)return k.guard.toFixed(1)+'s guard · '+Math.round((1-k.guardFactor)*100)+'% mitigation';return Math.round(k.damage)+' damage · '+k.range.toFixed(1)+' range';}
