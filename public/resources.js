// Resource archetypes share a numeric backing field for network snapshots, but differ in how they are earned and spent.
const define=(name,color,cap,regen,delay,capacityScale,regenScale,costs,passive)=>Object.freeze({name,color,cap,regen,delay,capacityScale,regenScale,costs:costs&&Object.freeze(costs),passive});
export const RESOURCES=Object.freeze({
 Mango:define('Energy','#55a9d6',220,3.5,0,1,1,null,'Golden Rhythm: every third successful basic attack deals 20% more damage and restores 8 energy.'),
 Pear:define('Resolve','#d5aa65',100,1.6,0,.35,.65,[20,25,30,55],'Stalwart: taking damage restores resolve, up to 10 per hit.'),
 Grape:define('Sap','#b58adb',260,2.3,0,1,1,null,'Living Cluster: successful scout attacks restore 3 sap to their commander.'),
 Cherry:define('Pressure','#ef9c4f',120,10,1.3,.40,.65,[27,18,25,60],'Reload: abilities and basic shots pause pressure recovery. Basic shots spend up to 4 pressure but can still fire when empty.'),
 Strawberry:define('Stamina','#a5d96a',100,12,.85,.30,.75,[22,25,32,55],'Thorn Mark: Q marks one surviving enemy for 4s; a basic attack consumes it for bonus damage and restores 12 stamina.')
});
export const resourceFor=u=>RESOURCES[typeof u==='string'?u:u.name]||RESOURCES.Mango;
export function resourceCost(u,base,slot,rank){const p=resourceFor(u),n=Math.max(0,rank-1);return p.costs?p.costs[slot]+n*(slot===3?3:2):base.cost+n*(slot===3?6:3);}
export function resourceCapacityDelta(u,amount){return amount*resourceFor(u).capacityScale;}
export function addResource(u,amount){u.mana=Math.min(u.maxMana,Math.max(0,u.mana+amount));}
export function spendResource(u,amount){if(!Number.isFinite(amount)||amount<0||u.mana<amount)return false;u.mana-=amount;u.resourceLock=Math.max(u.resourceLock||0,resourceFor(u).delay);return true;}
export function tickResource(u,dt,inBase,dose=0){
 const p=resourceFor(u),locked=Math.min(dt,Math.max(0,u.resourceLock||0));u.resourceLock=Math.max(0,(u.resourceLock||0)-dt);
 const active=inBase?dt:dt-locked,rate=inBase?Math.max(35,p.cap*.30):p.regen+((u.itemStats?.regen||0)+(u.blueberryBuff>0?5:0))*p.regenScale;
 addResource(u,rate*active+(u.potionKind==='mana'?12.5*dose*p.capacityScale:0));
 if(u.markUntil>0){u.markUntil=Math.max(0,u.markUntil-dt);if(!u.markUntil)u.markTarget=null;}
}
export function resetResource(u){u.mana=u.maxMana;u.resourceLock=0;u.markTarget=null;u.markUntil=0;u.streak=0;}
export function basicBonus(u,e){return u.name==='Strawberry'&&u.markUntil>0&&u.markTarget===e.id?1.20:1;}
export function markTarget(u,e){if(u.name==='Strawberry'&&e.hp>0&&['hero','minion','wild','boss','summon'].includes(e.kind)){u.markTarget=e.id;u.markUntil=4;}}
export function confirmBasic(u,e){if(u.name==='Mango'){if(u.streak===2)addResource(u,8);u.streak=(u.streak+1)%3;}if(u.name==='Strawberry'&&u.markUntil>0&&u.markTarget===e.id){addResource(u,12);u.markUntil=0;u.markTarget=null;}}
export function incomingResource(u,damage){if(u.kind==='hero'&&u.name==='Pear'&&damage>0)addResource(u,Math.min(10,damage*.18));}
export function resourceItemText(u,item){const p=resourceFor(u),parts=[];if(item.stats.maxMana)parts.push('+'+Math.round(item.stats.maxMana*p.capacityScale*10)/10+' '+p.name+' capacity');if(item.stats.regen)parts.push('+'+(item.stats.regen*p.regenScale).toFixed(2)+' '+p.name+'/s when recovering');if(item.consumable==='mana')parts.push('Restores up to '+Math.round(100*p.capacityScale)+' '+p.name+' over 8s');return parts.join(' · ');}
