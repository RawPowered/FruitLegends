// Pure fixed-step simulation. No DOM, rendering or wall-clock dependencies.
export const RULES=Object.freeze({hz:30,limitX:23,limitZ:15,wave:18,firstWave:3,respawn:8,baseRange:3.4,startingGold:350,levels:10});
export const SKILLS=Object.freeze([
 {key:'q',name:'Cleave',cost:30,cd:4,range:2.8,wind:.22},
 {key:'w',name:'Royal Guard',cost:25,cd:10,range:0,wind:0},
 {key:'e',name:'Charge',cost:40,cd:9,range:5,wind:.12},
 {key:'r',name:'Ascension',cost:75,cd:36,range:4,wind:.35}
]);
export const ITEMS=Object.freeze([{id:'blade',name:'Ironblade',cost:300,desc:'+12 attack damage'},{id:'plate',name:'Barkplate',cost:300,desc:'+80 maximum health, +10 armor'},{id:'boots',name:'Swiftleaf',cost:250,desc:'+0.55 move speed'}]);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const direction=(a,b)=>{const d=distance(a,b);return d>1e-6?{x:(b.x-a.x)/d,z:(b.z-a.z)/d}:{x:0,z:1}};
const alive=u=>u&&u.hp>0;
export class Match{
 constructor(){this.time=0;this.nextWave=RULES.firstWave;this.units=[];this.events=[];this.serial=0;this.winner=null;this.kills=[0,0];this.deaths=[0,0];this.obstacles=[];for(let i=0;i<44;i++){const x=i*13%47-23,z=((i*17%15)+5)*(i%2?1:-1);if(Math.abs(z)<14)this.obstacles.push({x,z,r:.55});}
 this.player=this.hero(0,-17,0);this.bot=this.hero(1,17,0);for(let t=0;t<2;t++){const s=t?1:-1;this.structure(t,s*21,true);this.structure(t,s*12,false);} }
 add(u){u.id=++this.serial;u.cd=0;u.wind=null;u.facing=u.team? -Math.PI/2:Math.PI/2;u.goal=null;u.target=null;u.moveAttack=false;u.slow=0;u.stun=0;u.radius??=.4;this.units.push(u);return u;}
 hero(team,x,z){const heavy=team===1;return this.add({kind:'hero',name:heavy?'Pear':'Mango',team,x,z,hp:heavy?440:350,maxHp:heavy?440:350,mana:220,maxMana:220,armor:heavy?25:14,damage:heavy?36:42,speed:heavy?3.35:4.6,range:heavy?1.65:1.85,period:heavy?1.25:.92,attackWind:heavy?.46:.28,radius:heavy?.68:.52,level:1,xp:0,gold:RULES.startingGold,cs:0,skills:SKILLS.map(()=>0),guard:0,empower:0,recall:0,respawn:0,items:[],decision:0,streak:0});}
 structure(team,x,core){return this.add({kind:core?'core':'tower',name:core?'Fruit Heart':'Watchtower',team,x,z:0,hp:core?1200:750,maxHp:core?1200:750,armor:25,damage:70,speed:0,range:5.5,period:1.25,attackWind:.3,radius:1.05});}
 minion(team,x,z,ranged=false,siege=false){const hp=siege?155:ranged?68:95;return this.add({kind:'minion',name:siege?'Siege':ranged?'Caster':'Melee',team,x,z,hp,maxHp:hp,armor:0,damage:siege?28:ranged?14:15,speed:siege?1.9:2.5,range:siege?4:ranged?3.6:1.05,period:ranged?1.45:1.05,attackWind:.3,radius:siege?.48:.27,lane:z,ranged:ranged||siege,siege});}
 get(id){return this.units.find(u=>u.id===id);}
 emit(type,data={}){this.events.push({type,...data});}
 drain(){return this.events.splice(0);}
 base(u){return {x:u.team?22:-22,z:2};}
 inBase(u){return distance(u,this.base(u))<RULES.baseRange;}
 xpNeeded(u){return 90+u.level*55;}
 grantXP(u,amount){if(u.level>=RULES.levels)return;u.xp+=amount;while(u.level<RULES.levels&&u.xp>=this.xpNeeded(u)){u.xp-=this.xpNeeded(u);u.level++;u.maxHp+=45;u.hp=Math.min(u.maxHp,u.hp+45);u.maxMana+=15;u.mana=Math.min(u.maxMana,u.mana+15);u.damage+=5;u.armor+=2;this.emit('level',{id:u.id,level:u.level});}}
 order(id,cmd){const u=this.get(id);if(this.winner!==null||!alive(u)||u.kind!=='hero'||!cmd||u.stun>0)return false;
 if(cmd.type==='buy'){const item=ITEMS.find(i=>i.id===cmd.item);if(!item||!this.inBase(u)||u.gold<item.cost||u.items.length>=6)return false;u.gold-=item.cost;u.items.push(item.id);if(item.id==='blade')u.damage+=12;if(item.id==='plate'){u.maxHp+=80;u.hp+=80;u.armor+=10;}if(item.id==='boots')u.speed+=.55;this.emit('purchase',{id:u.id,name:item.name});return true;}
 if(cmd.type==='recall'){if(u.wind||u.recall>0)return false;u.goal=null;u.target=null;u.moveAttack=false;u.recall=5;this.emit('recall',{id:u.id});return true;}
 if(cmd.type==='stop'){u.goal=null;u.target=null;u.moveAttack=false;u.recall=0;if(u.wind?.type==='attack')u.wind=null;return true;}
 if(cmd.type==='cast')return this.cast(u,cmd.slot,cmd.x,cmd.z);
 if(!['move','attack','attackMove'].includes(cmd.type))return false;
 if(cmd.type==='attack'){const e=this.get(cmd.target);if(!alive(e)||e.team===u.team)return false;u.target=e.id;u.goal=null;u.moveAttack=false;}
 else{if(!Number.isFinite(cmd.x)||!Number.isFinite(cmd.z))return false;u.goal={x:clamp(cmd.x,-23,23),z:clamp(cmd.z,-15,15)};u.target=null;u.moveAttack=cmd.type==='attackMove';}
 u.recall=0;if(u.wind?.type==='attack')u.wind=null;return true;}
 cast(u,slot,x,z){const k=SKILLS[slot];if(!k||u.skills[slot]>0||u.mana<k.cost||u.wind?.type==='skill'||(slot===3&&u.level<3))return false;if(!Number.isFinite(x)||!Number.isFinite(z))return false;u.recall=0;u.wind=null;u.mana-=k.cost;u.skills[slot]=k.cd;const d=direction(u,{x,z});u.facing=Math.atan2(d.x,d.z);
 if(slot===1){u.guard=2.8;this.emit('guard',{id:u.id});return true;}
 u.wind={type:'skill',slot,left:k.wind,dx:d.x,dz:d.z};this.emit('cast',{id:u.id,slot,x:u.x,z:u.z,dx:d.x,dz:d.z,range:k.range,duration:k.wind});return true;}
 blocked(x,z,r,ignore){return this.obstacles.some(o=>Math.hypot(x-o.x,z-o.z)<o.r+r)||this.units.some(o=>o!==ignore&&alive(o)&&(o.kind==='tower'||o.kind==='core')&&Math.hypot(x-o.x,z-o.z)<o.radius+r);}
 travel(u,d,amount){if(amount<=0)return;const a=Math.atan2(d.z,d.x);for(const off of [0,.48,-.48,.95,-.95,1.5,-1.5]){const x=clamp(u.x+Math.cos(a+off)*amount,-23,23),z=clamp(u.z+Math.sin(a+off)*amount,-15,15);if(!this.blocked(x,z,u.radius,u)){u.x=x;u.z=z;return;}}}
 move(u,g,dt){const d=direction(u,g),len=distance(u,g);if(len<.08)return;u.facing=Math.atan2(d.x,d.z);this.travel(u,d,Math.min(len,u.speed*(u.slow>0?.65:1)*dt));}
 reach(u,e){return u.range+e.radius;}
 nearest(u,r,filter=()=>true){let best=null;for(const e of this.units){if(e.team===u.team||!alive(e)||!filter(e))continue;const d=distance(u,e);if(d<r){best=e;r=d;}}return best;}
 startAttack(u,e){if(u.cd>0||u.wind||!alive(e))return;u.cd=u.period;u.wind={type:'attack',target:e.id,left:u.attackWind};const d=direction(u,e);u.facing=Math.atan2(d.x,d.z);this.emit('attack',{id:u.id,target:e.id,duration:u.attackWind});}
 protected(e){return e.kind==='core'&&this.units.some(u=>u.team===e.team&&u.kind==='tower'&&alive(u));}
 damage(e,raw,u){if(!alive(e)||this.protected(e)||this.winner!==null)return;let amount=Math.max(1,Math.round(raw*100/(100+e.armor)*(e.guard>0?.35:1)));amount=Math.min(e.hp,amount);e.hp-=amount;e.recall=0;this.emit('hit',{id:e.id,source:u.id,amount,x:e.x,z:e.z});
 if(e.kind==='hero'&&u.kind==='hero')for(const t of this.units)if(t.kind==='tower'&&t.team===e.team&&alive(t)&&distance(t,u)<=t.range){t.aggro=u.id;t.aggroTime=3;}
 if(e.hp>0)return;e.wind=null;e.target=null;e.goal=null;e.guard=0;e.empower=0;this.emit('death',{id:e.id});
 if(e.kind==='core'){this.winner=u.team;this.emit('end',{winner:u.team});return;}
 if(e.kind==='hero'){this.deaths[e.team]++;if(u.kind==='hero'){this.kills[u.team]++;u.gold+=250;}e.respawn=RULES.respawn+e.level*.5;}
 if(e.kind==='minion'&&u.kind==='hero'){u.cs++;u.gold+=e.siege?55:22;}
 if(e.kind==='tower'){for(const h of this.units.filter(h=>h.kind==='hero'&&h.team===u.team))h.gold+=150;}
 for(const h of this.units)if(h.kind==='hero'&&h.team!==e.team&&alive(h)&&distance(h,e)<8)this.grantXP(h,e.kind==='hero'?120:e.kind==='tower'?150:e.siege?55:35);
 }
 resolve(u,w){if(w.type==='attack'){const e=this.get(w.target);if(alive(e)&&distance(u,e)<=this.reach(u,e)+.4){this.damage(e,u.damage*(u.empower>0?1.3:1),u);if(u.kind==='hero')u.streak=(u.streak+1)%3;}return;}
 const slot=w.slot,d={x:w.dx,z:w.dz};if(slot===2){u.goal=null;u.target=null;for(let i=0;i<20;i++)this.travel(u,d,.25);}
 if(slot===3)u.empower=7;
 for(const e of this.units){if(e.team===u.team||!alive(e))continue;const len=distance(u,e),v=direction(u,e);const cone=v.x*d.x+v.z*d.z;if(slot===0&&len<=2.8+e.radius&&cone>=.35)this.damage(e,65+u.level*5,u);
 if(slot===2&&len<=1.8+e.radius){this.damage(e,48+u.level*4,u);if(e.kind==='hero'||e.kind==='minion')e.slow=1.5;}
 if(slot===3&&len<=4+e.radius){this.damage(e,95+u.level*9,u);if(e.kind==='hero'||e.kind==='minion')e.slow=2;}}
 this.emit('impact',{id:u.id,slot,x:u.x,z:u.z});}
 botThink(u,dt){u.decision-=dt;if(u.decision>0||u.wind)return;u.decision=.22;const enemy=this.player;const tower=this.units.find(t=>t.team!==u.team&&t.kind==='tower'&&alive(t));
 if(u.hp/u.maxHp<.28){if(this.inBase(u)){u.goal=null;u.target=null;if(u.gold>=300&&u.items.length<6)this.order(u.id,{type:'buy',item:'plate'});}else this.order(u.id,{type:'move',...this.base(u)});return;}
 if(alive(enemy)&&distance(u,enemy)<2.4){if(u.hp/u.maxHp<.55&&this.cast(u,1,enemy.x,enemy.z))return;if(this.cast(u,0,enemy.x,enemy.z))return;this.order(u.id,{type:'attack',target:enemy.id});return;}
 if(tower&&distance(u,tower)<tower.range+1&&!this.units.some(m=>m.team===u.team&&m.kind==='minion'&&alive(m)&&distance(m,tower)<tower.range)){this.order(u.id,{type:'move',x:tower.x+7,z:0});return;}
 const farm=this.nearest(u,6,e=>e.kind==='minion'&&e.hp<=u.damage);const e=farm||this.nearest(u,6,e=>e.kind!=='core'||!this.protected(e));if(e)this.order(u.id,{type:'attack',target:e.id});else this.order(u.id,{type:'attackMove',x:-19,z:0});}
 step(dt=1/RULES.hz){if(this.winner!==null)return;this.time+=dt;if(this.time>=this.nextWave){this.nextWave+=RULES.wave;const siege=Math.round((this.nextWave-RULES.firstWave)/RULES.wave)%3===0;for(let t=0;t<2;t++){let x=t?19:-19;for(let j=0;j<3;j++)this.minion(t,x,(j-1)*.75);for(let j=0;j<2;j++)this.minion(t,x+(t?1:-1),(j-.5)*1.2,true);if(siege)this.minion(t,x+(t?2:-2),0,false,true);}this.emit('wave');}
 for(const u of this.units){if(this.winner!==null)break;if(!alive(u)){if(u.kind==='hero'){u.respawn-=dt;if(u.respawn<=0){Object.assign(u,this.base(u));u.hp=u.maxHp;u.mana=u.maxMana;u.recall=0;u.stun=0;u.slow=0;this.emit('respawn',{id:u.id});}}continue;}
 u.cd=Math.max(0,u.cd-dt);u.slow=Math.max(0,u.slow-dt);u.stun=Math.max(0,u.stun-dt);
 if(u.kind==='hero'){u.gold+=1.4*dt;u.mana=Math.min(u.maxMana,u.mana+(this.inBase(u)?65:3.5)*dt);u.hp=Math.min(u.maxHp,u.hp+(this.inBase(u)?u.maxHp*.24:1.1)*dt);u.guard=Math.max(0,u.guard-dt);u.empower=Math.max(0,u.empower-dt);u.skills=u.skills.map(c=>Math.max(0,c-dt));if(u.recall>0){u.recall-=dt;if(u.recall<=0){Object.assign(u,this.base(u));this.emit('recalled',{id:u.id});}continue;}}
 if(u.stun>0)continue;
 if(u.wind){u.wind.left-=dt;if(u.wind.left<=0){const w=u.wind;u.wind=null;this.resolve(u,w);}continue;}
 if(u.kind==='core')continue;
 if(u.kind==='tower'){u.aggroTime=Math.max(0,(u.aggroTime||0)-dt);let e=u.aggroTime>0?this.get(u.aggro):null;if(!alive(e)||distance(u,e)>this.reach(u,e))e=this.nearest(u,u.range,e=>e.kind==='minion')||this.nearest(u,u.range);if(e)this.startAttack(u,e);continue;}
 if(u===this.bot)this.botThink(u,dt);
 if(u.kind==='minion'){const e=this.nearest(u,4.8,e=>!this.protected(e));if(e){if(distance(u,e)<=this.reach(u,e))this.startAttack(u,e);else this.move(u,e,dt);}else this.move(u,{x:u.team?-21:21,z:u.lane},dt);continue;}
 let e=this.get(u.target);if(!alive(e)){u.target=null;e=null;}if(!e&&u.moveAttack){e=this.nearest(u,5,e=>!this.protected(e));if(e)u.target=e.id;}
 if(e){if(distance(u,e)<=this.reach(u,e))this.startAttack(u,e);else this.move(u,e,dt);}else if(u.goal){if(distance(u,u.goal)<.12)u.goal=null;else this.move(u,u.goal,dt);}
 }
 this.units=this.units.filter(u=>alive(u)||u.kind!=='minion');}
}
