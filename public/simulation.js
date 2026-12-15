import {laneZ,laneStep,forestLayout,CAMPS} from './map-layout.js';
// Pure fixed-step simulation. No DOM, rendering or wall-clock dependencies.
export const RULES=Object.freeze({hz:30,limitX:23,limitZ:15,wave:18,firstWave:3,respawn:8,baseRange:3.4,startingGold:350,levels:10,projectileSpeed:11,repathSeconds:.55});
export const LANES=Object.freeze([-10,0,10]);
export const SKILLS=Object.freeze([
 {key:'q',name:'Cleave',cost:30,cd:4,range:2.8,wind:.22},
 {key:'w',name:'Royal Guard',cost:25,cd:10,range:0,wind:0},
 {key:'e',name:'Charge',cost:40,cd:9,range:5,wind:.12},
 {key:'r',name:'Ascension',cost:75,cd:36,range:4,wind:.35}
]);
export const PEAR_SKILLS=Object.freeze([
 {key:'q',name:'Pulp Crusher',cost:35,cd:5,range:2.5,wind:.48},
 {key:'w',name:'Unmovable',cost:30,cd:12,range:0,wind:0},
 {key:'e',name:'Belly Charge',cost:45,cd:11,range:3.5,wind:.28},
 {key:'r',name:'Orchard Quake',cost:80,cd:42,range:4.6,wind:.65}
]);
export const kitFor=u=>u.name==='Pear'?PEAR_SKILLS:SKILLS;
export const ITEMS=Object.freeze([{id:'blade',name:'Ironblade',cost:300,desc:'+12 attack damage'},{id:'plate',name:'Barkplate',cost:300,desc:'+80 maximum health, +10 armor'},{id:'boots',name:'Swiftleaf',cost:250,desc:'+0.55 move speed'}]);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const direction=(a,b)=>{const d=distance(a,b);return d>1e-6?{x:(b.x-a.x)/d,z:(b.z-a.z)/d}:{x:0,z:1}};
const alive=u=>u&&u.hp>0;
export class Match{
 constructor(selection='Mango',mode='duel'){this.mode=mode;this.lanes=mode==='duel'?[0]:LANES;this.boss=null;this.camps=mode==='duel'?[]:CAMPS.map(c=>({...c,nextSpawn:12,alive:0}));this.hazards=[];this.hazardSerial=0;this.bossAt=65;this.time=0;this.nextWave=RULES.firstWave;this.units=[];this.projectiles=[];this.shotSerial=0;this.events=[];this.serial=0;this.winner=null;this.kills=[0,0];this.deaths=[0,0];this.obstacles=mode==='duel'?[]:forestLayout(this.lanes,mode);if(mode==='duel')for(let i=0;i<44;i++){const x=i*13%47-23,z=((i*17%15)+5)*(i%2?1:-1);if(Math.abs(z)<14&&Math.abs(z)>2.4)this.obstacles.push({x,z,r:.55});}
 this.player=this.hero(0,-17,0,selection==='Pear'?'Pear':'Mango');this.bot=this.hero(1,17,0,selection==='Pear'?'Mango':'Pear');this.player.human=true;if(mode==='team'){for(let t=0;t<2;t++)for(let j=0;j<4;j++){const lane=j<2?-10:10;const h=this.hero(t,(t?1:-1)*(17+(j%2)*1.4),laneZ(lane,(t?1:-1)*(17+(j%2)*1.4))+(j%2?1:-1),j%2?'Pear':'Mango');h.homeLane=lane;}}for(let t=0;t<2;t++){const s=t?1:-1;this.structure(t,s*21,true);for(const lane of this.lanes)this.structure(t,s*12,false,lane);} }
 add(u){u.id=++this.serial;u.cd=0;u.wind=null;u.facing=u.team? -Math.PI/2:Math.PI/2;u.goal=null;u.target=null;u.moveAttack=false;u.slow=0;u.stun=0;u.radius??=.4;this.units.push(u);return u;}
 hero(team,x,z,name=team===1?'Pear':'Mango'){const heavy=name==='Pear';return this.add({kind:'hero',name:heavy?'Pear':'Mango',team,x,z,homeLane:0,human:false,hp:heavy?440:350,maxHp:heavy?440:350,mana:220,maxMana:220,armor:heavy?25:14,damage:heavy?36:42,speed:heavy?3.35:4.6,range:heavy?1.65:1.85,period:heavy?1.25:.92,attackWind:heavy?.46:.28,radius:heavy?.68:.52,level:1,xp:0,gold:RULES.startingGold,cs:0,skills:SKILLS.map(()=>0),guard:0,empower:0,recall:0,respawn:0,items:[],decision:0,streak:0});}
 structure(team,x,core,z=0){return this.add({kind:core?'core':'tower',name:core?'Fruit Heart':'Watchtower',team,x,z,lane:z,hp:core?1200:750,maxHp:core?1200:750,armor:25,damage:70,speed:0,range:5.5,period:1.25,attackWind:.3,radius:1.05});}
 minion(team,x,z,ranged=false,siege=false,lane=z){const hp=siege?155:ranged?68:95;return this.add({kind:'minion',name:siege?'Siege':ranged?'Caster':'Melee',team,x,z,hp,maxHp:hp,armor:0,damage:siege?28:ranged?14:15,speed:siege?1.9:2.5,range:siege?4:ranged?3.6:1.05,period:ranged?1.45:1.05,attackWind:.3,radius:siege?.48:.27,lane,ranged:ranged||siege,siege});}
 spawnBoss(){const u=this.add({kind:'boss',name:'Dragonfruit Dragon',team:2,x:0,z:5,hp:850,maxHp:850,armor:18,damage:44,speed:0,range:4.2,period:2.1,attackWind:.7,radius:1.75,ranged:true});this.boss=u;this.emit('bossSpawn',{id:u.id});return u;}
 spawnCamp(c){if(c.alive>0)return;const types=c.fruit==='grape'?['grape','grape','grape']:c.fruit==='strawberry'?['strawberry','strawberry','strawberry']:['blueberry','blueberry','blueberry'];for(let i=0;i<types.length;i++){const leader=i===0,a=(i-1)*2.094+.5,x=c.x+Math.cos(a)*(leader?0:.83),z=c.z+Math.sin(a)*(leader?0:.83),hp=leader?215:90;this.add({kind:'wild',name:leader?(c.fruit==='grape'?'Grape Warden':c.fruit==='strawberry'?'Bramble Bruiser':'Blueberry Sentinel'):(c.fruit==='grape'?'Grape Scout':c.fruit==='strawberry'?'Berry Sprout':'Blueberry Scout'),fruit:types[i],leader,team:2,campId:c.id,homeX:x,homeZ:z,x,z,hp,maxHp:hp,armor:leader?12:3,damage:leader?24:11,speed:leader?2.8:3.2,range:leader?1.15:.9,period:leader?1.3:1.05,attackWind:leader?.42:.28,radius:leader?.48:.29,aggro:0,returning:false});}c.alive=types.length;this.emit('campSpawn',{campId:c.id});}
 wildThink(u,dt){const c=this.camps.find(c=>c.id===u.campId);if(!c)return;const home={x:u.homeX,z:u.homeZ};let e=this.get(u.aggro);if(!alive(e)||e.kind!=='hero'||distance(c,e)>5.1||distance(c,u)>4.1){if(u.aggro||distance(u,home)>.3){u.aggro=0;u.returning=true;u.wind=null;}}
 if(u.returning){u.hp=Math.min(u.maxHp,u.hp+u.maxHp*.42*dt);if(distance(u,home)<.17){u.x=home.x;u.z=home.z;u.hp=u.maxHp;u.returning=false;}else this.move(u,home,dt);return;}
 e=this.get(u.aggro);if(!alive(e)){const near=this.nearest(u,1.35,h=>h.kind==='hero'&&h.human);if(near){for(const w of this.units)if(w.kind==='wild'&&w.campId===c.id&&alive(w)&&!w.returning)w.aggro=near.id;e=near;}}
 if(alive(e)){if(distance(u,e)<=this.reach(u,e))this.startAttack(u,e);else this.move(u,e,dt);}}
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
 if(cmd.type==='stop'){u.goal=null;u.target=null;u.moveAttack=false;u.recall=0;if(u.wind?.type==='attack'){u.wind=null;u.cd=Math.min(u.cd,.12);}return true;}
 if(cmd.type==='cast')return this.cast(u,cmd.slot,cmd.x,cmd.z);
 if(!['move','attack','attackMove'].includes(cmd.type))return false;
 if(cmd.type==='attack'){const e=this.get(cmd.target);if(!alive(e)||e.team===u.team||this.protected(e))return false;if(u.target===e.id&&u.wind?.type==='attack')return true;u.target=e.id;u.goal=null;u.moveAttack=false;}
 else{if(!Number.isFinite(cmd.x)||!Number.isFinite(cmd.z))return false;u.goal={x:clamp(cmd.x,-23,23),z:clamp(cmd.z,-15,15)};u.target=null;u.moveAttack=cmd.type==='attackMove';}
 u.recall=0;if(u.wind?.type==='attack'){u.wind=null;u.cd=Math.min(u.cd,.12);}return true;}
 cast(u,slot,x,z){const k=kitFor(u)[slot];if(!Number.isInteger(slot)||!k||u.skills[slot]>0||u.mana<k.cost||u.wind?.type==='skill'||(slot===3&&u.level<3))return false;if(!Number.isFinite(x)||!Number.isFinite(z))return false;u.recall=0;u.wind=null;u.mana-=k.cost;u.skills[slot]=k.cd;const d=direction(u,{x,z});u.facing=Math.atan2(d.x,d.z);
 if(slot===1){u.guard=u.name==='Pear'?4:2.8;if(u.name==='Pear'){u.slow=0;u.stun=0;}this.emit('guard',{id:u.id});return true;}
 u.wind={type:'skill',slot,left:k.wind,dx:d.x,dz:d.z};this.emit('cast',{id:u.id,slot,x:u.x,z:u.z,dx:d.x,dz:d.z,range:k.range,duration:k.wind});return true;}
 blocked(x,z,r,ignore){return this.obstacles.some(o=>Math.hypot(x-o.x,z-o.z)<o.r+r)||this.units.some(o=>o!==ignore&&alive(o)&&(o.kind==='tower'||o.kind==='core')&&Math.hypot(x-o.x,z-o.z)<o.radius+r);}
 travel(u,d,amount){if(amount<=0)return;const a=Math.atan2(d.z,d.x);for(const off of [0,.48,-.48,.95,-.95,1.5,-1.5]){const x=clamp(u.x+Math.cos(a+off)*amount,-23,23),z=clamp(u.z+Math.sin(a+off)*amount,-15,15);if(!this.blocked(x,z,u.radius,u)){u.x=x;u.z=z;return;}}}
 lineClear(a,b,r,u){const len=distance(a,b),n=Math.max(1,Math.ceil(len/.3));for(let i=1;i<=n;i++){const t=i/n;if(this.blocked(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,r,u))return false;}return true;}
 findPath(u,g){const W=47,H=31,toId=(x,z)=>(z+15)*W+x+23,point=id=>({x:id%W-23,z:Math.floor(id/W)-15});
 const ok=id=>{const p=point(id);return !this.blocked(p.x,p.z,u.radius,u);};
 const closest=p=>{let best=-1,cost=Infinity;for(let z=Math.max(-15,Math.round(p.z)-3);z<=Math.min(15,Math.round(p.z)+3);z++)for(let x=Math.max(-23,Math.round(p.x)-3);x<=Math.min(23,Math.round(p.x)+3);x++){const id=toId(x,z),d=distance(p,{x,z});if(d<cost&&ok(id)){best=id;cost=d;}}return best;};
 const start=closest(u),goal=closest(g);if(start<0||goal<0)return [];
 const open=[start],inOpen=new Set(open),cost=new Float64Array(W*H).fill(Infinity),prev=new Int32Array(W*H).fill(-1);cost[start]=0;const dest=point(goal);let visits=0;
 while(open.length&&visits++<1600){let b=0,score=Infinity;for(let i=0;i<open.length;i++){const id=open[i],f=cost[id]+distance(point(id),dest);if(f<score){score=f;b=i;}}const id=open.splice(b,1)[0];inOpen.delete(id);
 if(id===goal){const path=[];for(let k=id;k!==start&&k>=0;k=prev[k])path.unshift(point(k));if(this.lineClear(dest,g,u.radius,u))path.push({...g});const smooth=[];let a=u;while(path.length){let i=path.length-1;while(i>0&&!this.lineClear(a,path[i],u.radius,u))i--;a=path[i];smooth.push(a);path.splice(0,i+1);}return smooth;}
 const p=point(id);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){const x=p.x+dx,z=p.z+dz;if(x< -23||x>23||z< -15||z>15)continue;const next=toId(x,z);if(!ok(next)||!this.lineClear(p,{x,z},u.radius,u))continue;const g2=cost[id]+Math.hypot(dx,dz);if(g2>=cost[next])continue;cost[next]=g2;prev[next]=id;if(!inOpen.has(next)){open.push(next);inOpen.add(next);}}
 }return [];}
 move(u,g,dt){let dest=g;if(!this.lineClear(u,g,u.radius,u)){if(!u.route||!u.routeGoal||distance(g,u.routeGoal)>1.25||this.time>=u.repathAt){u.route=this.findPath(u,g);u.routeGoal={x:g.x,z:g.z};u.repathAt=this.time+RULES.repathSeconds;}while(u.route.length&&distance(u,u.route[0])<.25)u.route.shift();dest=u.route[0]||g;}else{u.route=null;}
 const d=direction(u,dest),len=distance(u,dest);if(len<.08)return;u.facing=Math.atan2(d.x,d.z);this.travel(u,d,Math.min(len,u.speed*(u.slow>0?.65:1)*dt));}
 separate(dt){const mobile=this.units.filter(u=>alive(u)&&u.speed>0);for(let i=0;i<mobile.length;i++)for(let j=i+1;j<mobile.length;j++){const a=mobile[i],b=mobile[j],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),min=(a.radius+b.radius)*.9;if(len>=min)continue;const nx=len>1e-5?dx/len:1,nz=len>1e-5?dz/len:0,shift=Math.min((min-len)*.5,dt*2.8);for(const [u,sign] of [[a,-1],[b,1]]){const x=clamp(u.x+nx*shift*sign,-23,23),z=clamp(u.z+nz*shift*sign,-15,15);if(!this.blocked(x,z,u.radius,u)){u.x=x;u.z=z;}}}}
 fire(u,e,raw){const shot={id:++this.shotSerial,source:u,target:e.id,team:u.team,x:u.x,z:u.z,raw,speed:u.kind==='tower'?15:u.siege?8:RULES.projectileSpeed,ttl:3};this.projectiles.push(shot);this.emit('shot',{id:shot.id,source:u.id,target:e.id});}
 advanceShots(dt){const active=[];for(const q of this.projectiles){const e=this.get(q.target);q.ttl-=dt;if(!alive(e)||q.ttl<=0||this.winner!==null)continue;const len=distance(q,e);if(len<=q.speed*dt+e.radius*.35){this.damage(e,q.raw,q.source);continue;}const d=direction(q,e);q.x+=d.x*q.speed*dt;q.z+=d.z*q.speed*dt;active.push(q);}this.projectiles=active;}
 advanceHazards(dt){for(const h of this.hazards){h.ttl-=dt;h.tick-=dt;if(h.ttl<=0||h.tick>0)continue;h.tick=.5;for(const u of this.units){if(u.kind==='hero'&&alive(u)&&distance(u,h)<=h.radius+u.radius){this.damage(u,12,h.source);u.slow=Math.max(u.slow,.65);}}}this.hazards=this.hazards.filter(h=>h.ttl>0);}
 reach(u,e){return u.range+e.radius;}
 nearest(u,r,filter=()=>true){let best=null;for(const e of this.units){if(e.team===u.team||!alive(e)||!filter(e)||((e.kind==='boss'||e.kind==='wild')&&u.kind!=='hero'))continue;const d=distance(u,e);if(d<r){best=e;r=d;}}return best;}
 startAttack(u,e){if(u.cd>0||u.wind||!alive(e))return;u.cd=u.period;u.wind={type:'attack',target:e.id,left:u.attackWind};const d=direction(u,e);u.facing=Math.atan2(d.x,d.z);this.emit('attack',{id:u.id,target:e.id,duration:u.attackWind});}
 protected(e){return e.kind==='core'&&this.units.some(u=>u.team===e.team&&u.kind==='tower'&&alive(u));}
 damage(e,raw,u){if(!alive(e)||this.protected(e)||this.winner!==null||e.kind==='wild'&&e.returning)return;let amount=Math.max(1,Math.round(raw*100/(100+e.armor)*(e.guard>0?(e.name==='Pear'?.25:.35):1)));amount=Math.min(e.hp,amount);e.hp-=amount;e.recall=0;this.emit('hit',{id:e.id,source:u.id,amount,x:e.x,z:e.z,fruit:e.fruit||(e.kind==='boss'?'dragon':e.kind==='hero'?e.name.toLowerCase():e.kind==='minion'?(e.siege?'cherry':e.team?'strawberry':'blueberry'):null)});if(e.kind==='wild'&&u.kind==='hero'){for(const w of this.units)if(w.kind==='wild'&&w.campId===e.campId&&alive(w)&&!w.returning)w.aggro=u.id;}
 if(e.kind==='hero'&&u.kind==='hero')for(const t of this.units)if(t.kind==='tower'&&t.team===e.team&&alive(t)&&distance(t,u)<=t.range){t.aggro=u.id;t.aggroTime=3;}
 if(e.kind==='hero'&&u.kind==='hero'&&u.team!==e.team){e.contributors??={};e.contributors[u.id]=this.time;}if(e.hp>0)return;e.wind=null;e.target=null;e.goal=null;e.guard=0;e.empower=0;this.emit('death',{id:e.id,x:e.x,z:e.z,fruit:e.fruit||(e.kind==='boss'?'dragon':e.kind==='hero'?e.name.toLowerCase():e.kind==='minion'?(e.siege?'cherry':e.team?'strawberry':'blueberry'):null)});
 if(e.kind==='wild'){const c=this.camps.find(c=>c.id===e.campId);if(u.kind==='hero'){u.gold+=e.leader?65:22;this.grantXP(u,e.leader?85:28);u.jungle=(u.jungle||0)+1;}if(c){c.alive=Math.max(0,c.alive-1);if(c.alive===0){c.nextSpawn=this.time+c.respawn;if(u.kind==='hero'){u.gold+=35;u.hp=Math.min(u.maxHp,u.hp+45);u.mana=Math.min(u.maxMana,u.mana+35);}this.emit('campClear',{campId:c.id,heroId:u.id,team:u.team,name:c.name});}}return;}
 if(e.kind==='boss'){this.bossAt=this.time+90;for(const h of this.units.filter(h=>h.kind==='hero'&&h.team===u.team)){h.gold+=225;h.blessing=45;this.grantXP(h,160);}this.emit('bossSlain',{team:u.team});return;}
 if(e.kind==='core'){this.winner=u.team;this.emit('end',{winner:u.team});return;}
 if(e.kind==='hero'){e.blessing=0;this.deaths[e.team]++;e.deaths=(e.deaths||0)+1;let killer=u.kind==='hero'?u:null;if(!killer&&u.team<2){killer=Object.entries(e.contributors||{}).map(([id,t])=>({h:this.get(Number(id)),t})).filter(a=>a.h&&a.h.team===u.team&&this.time-a.t<8).sort((a,b)=>b.t-a.t)[0]?.h;}if(u.team<2){this.kills[u.team]++;if(killer){killer.kills=(killer.kills||0)+1;killer.gold+=250;}for(const [id,t] of Object.entries(e.contributors||{})){const h=this.get(Number(id));if(h&&h!==killer&&h.team===u.team&&this.time-t<8){h.assists=(h.assists||0)+1;h.gold+=75;}}}this.emit('heroKill',{victim:e.name,victimTeam:e.team,killer:killer?.name||u.name,killerTeam:u.team});e.contributors={};e.respawn=RULES.respawn+e.level*.5;}
 if(e.kind==='minion'&&u.kind==='hero'){u.cs++;u.gold+=e.siege?55:22;}
 if(e.kind==='tower'){for(const h of this.units.filter(h=>h.kind==='hero'&&h.team===u.team))h.gold+=150;}
 for(const h of this.units)if(h.kind==='hero'&&h.team!==e.team&&alive(h)&&distance(h,e)<8)this.grantXP(h,e.kind==='hero'?120:e.kind==='tower'?150:e.siege?55:35);
 }
 resolve(u,w){if(w.type==='acid'){this.hazards.push({id:++this.hazardSerial,x:w.x,z:w.z,radius:1.8,ttl:4,tick:0,source:u});this.emit('acidPool',{x:w.x,z:w.z,radius:1.8,duration:4});return;}if(w.type==='attack'){const e=this.get(w.target);if(alive(e)&&distance(u,e)<=this.reach(u,e)+.4){const raw=u.damage*(u.empower>0?1.3:1)*(u.blessing>0?1.15:1)*(u.kind==='hero'&&u.name==='Mango'&&u.streak===2?1.2:1);if(u.ranged||u.kind==='tower')this.fire(u,e,raw);else this.damage(e,raw,u);if(u.kind==='hero')u.streak=(u.streak+1)%3;}return;}
 const slot=w.slot,d={x:w.dx,z:w.dz},heavy=u.name==='Pear',kit=kitFor(u);if(slot===2){u.goal=null;u.target=null;for(let i=0;i<Math.round(kit[2].range/.25);i++){const x=clamp(u.x+d.x*.25,-23,23),z=clamp(u.z+d.z*.25,-15,15);if(this.blocked(x,z,u.radius,u))break;u.x=x;u.z=z;}}
 if(slot===3&&!heavy)u.empower=7;
 for(const e of this.units){if(e.team===u.team||!alive(e))continue;const len=distance(u,e),v=direction(u,e);const cone=v.x*d.x+v.z*d.z;if(slot===0&&len<=kit[0].range+e.radius&&(heavy?cone>=-.1:cone>=.35)){this.damage(e,(heavy?76:65)+u.level*5,u);if(heavy&&e.speed>0)e.slow=Math.max(e.slow,1.8);}
 if(slot===2&&len<=1.8+e.radius){this.damage(e,(heavy?55:48)+u.level*4,u);if(e.speed>0){e.slow=1.5;if(heavy){e.stun=.65;e.wind=null;const v=direction(u,e);for(let j=0;j<6;j++)this.travel(e,v,.15);}}}
 if(slot===3&&len<=kit[3].range+e.radius){this.damage(e,(heavy?85:95)+u.level*9,u);if(e.speed>0){e.slow=2;if(heavy){e.stun=1.2;e.wind=null;}}}}
 this.emit('impact',{id:u.id,slot,x:u.x,z:u.z,dx:w.dx,dz:w.dz,range:slot===2?1.8:kit[slot].range});}
 botThink(u,dt){u.decision-=dt;if(u.decision>0||u.wind)return;u.decision=.28;const enemy=this.nearest(u,7,e=>e.kind==='hero'&&Math.abs(e.z-laneZ(u.homeLane||0,e.x))<6);const tower=this.units.filter(t=>t.team!==u.team&&t.kind==='tower'&&alive(t)).sort((a,b)=>distance(u,a)-distance(u,b))[0];
 if(u.hp/u.maxHp<.28||u.retreating&&u.hp/u.maxHp<.85){u.retreating=true;if(this.inBase(u)){u.goal=null;u.target=null;if(u.gold>=300&&u.items.length<6)this.order(u.id,{type:'buy',item:'plate'});}else this.order(u.id,{type:'move',...this.base(u)});return;}
 u.retreating=false;if(tower&&distance(u,tower)<tower.range+1&&!this.units.some(m=>m.team===u.team&&m.kind==='minion'&&alive(m)&&distance(m,tower)<tower.range)){this.order(u.id,{type:'move',x:tower.x+(u.team?7:-7),z:tower.z});return;}if(alive(enemy)&&distance(u,enemy)<2.4){if(u.level>=3&&this.cast(u,3,enemy.x,enemy.z))return;if(u.hp/u.maxHp<.55&&this.cast(u,1,enemy.x,enemy.z))return;if(this.cast(u,0,enemy.x,enemy.z))return;this.order(u.id,{type:'attack',target:enemy.id});return;}
 if(tower&&distance(u,tower)<tower.range+1&&!this.units.some(m=>m.team===u.team&&m.kind==='minion'&&alive(m)&&distance(m,tower)<tower.range)){this.order(u.id,{type:'move',x:tower.x+(u.team?7:-7),z:tower.z});return;}
 const farm=this.nearest(u,6,e=>e.kind==='minion'&&e.hp<=u.damage&&Math.abs(e.lane-u.z)<4);const e=farm||this.nearest(u,6,e=>e.kind!=='boss'&&e.kind!=='wild'&&(e.kind!=='core'||!this.protected(e))&&(e.kind==='core'||Math.abs(e.z-laneZ(u.homeLane||0,e.x))<5));if(e)this.order(u.id,{type:'attack',target:e.id});else this.order(u.id,{type:'attackMove',...laneStep(u.homeLane||0,u.x,u.team)});}
 step(dt=1/RULES.hz){if(this.winner!==null)return;this.time+=dt;for(const c of this.camps)if(!c.alive&&this.time>=c.nextSpawn)this.spawnCamp(c);if(this.mode!=='duel'&&this.time>=this.bossAt&&(!this.boss||!alive(this.boss)))this.spawnBoss();if(this.time>=this.nextWave){this.nextWave+=RULES.wave;const siege=Math.round((this.nextWave-RULES.firstWave)/RULES.wave)%3===0;for(let t=0;t<2;t++)for(const lane of this.lanes){let x=t?19:-19;for(let j=0;j<3;j++)this.minion(t,x,laneZ(lane,x)+(j-1)*.75,false,false,lane);for(let j=0;j<2;j++)this.minion(t,x+(t?-.2:.2),laneZ(lane,x)+(j-.5)*2.1,true,false,lane);if(siege)this.minion(t,x+(t?-.5:.5),laneZ(lane,x)+1.8,false,true,lane);}this.emit('wave');}
 for(const u of this.units){if(this.winner!==null)break;if(!alive(u)){if(u.kind==='hero'){u.respawn-=dt;if(u.respawn<=0){Object.assign(u,this.base(u));u.hp=u.maxHp;u.mana=u.maxMana;u.recall=0;u.stun=0;u.slow=0;u.moveAttack=false;u.route=null;u.cd=0;this.emit('respawn',{id:u.id});}}continue;}
 u.cd=Math.max(0,u.cd-dt);u.slow=Math.max(0,u.slow-dt);u.stun=Math.max(0,u.stun-dt);
 if(u.kind==='hero'){u.blessing=Math.max(0,(u.blessing||0)-dt);u.gold+=1.4*dt;u.mana=Math.min(u.maxMana,u.mana+(this.inBase(u)?65:3.5)*dt);u.hp=Math.min(u.maxHp,u.hp+(this.inBase(u)?u.maxHp*.24:1.1)*dt);u.guard=Math.max(0,u.guard-dt);u.empower=Math.max(0,u.empower-dt);u.skills=u.skills.map(c=>Math.max(0,c-dt));if(u.recall>0){u.recall-=dt;if(u.recall<=0){Object.assign(u,this.base(u));this.emit('recalled',{id:u.id});}continue;}}
 if(u.stun>0)continue;
 if(u.kind==='wild'&&u.wind){const c=this.camps.find(c=>c.id===u.campId),target=this.get(u.aggro);if(!alive(target)||distance(c,target)>5.1||distance(c,u)>4.1){u.wind=null;u.aggro=0;u.returning=true;}}
 if(u.wind){u.wind.left-=dt;if(u.wind.left<=0){const w=u.wind;u.wind=null;this.resolve(u,w);}continue;}
 if(u.kind==='wild'){this.wildThink(u,dt);continue;}
 if(u.kind==='core')continue;
 if(u.kind==='boss'){const e=this.nearest(u,u.range,e=>e.kind==='hero');if(e&&u.cd<=0){u.breathCount=(u.breathCount||0)+1;const enraged=u.hp/u.maxHp<.35;if(u.breathCount%(enraged?2:3)===0){u.cd=enraged?2.3:3;const d=direction(u,e);u.facing=Math.atan2(d.x,d.z);u.wind={type:'acid',left:.9,x:e.x,z:e.z};this.emit('acidWarn',{id:u.id,x:e.x,z:e.z,radius:1.8,duration:.9});}else this.startAttack(u,e);}else if(!e){u.hp=Math.min(u.maxHp,u.hp+14*dt);}continue;}
 if(u.kind==='tower'){u.aggroTime=Math.max(0,(u.aggroTime||0)-dt);let e=u.aggroTime>0?this.get(u.aggro):null;if(!alive(e)||distance(u,e)>this.reach(u,e))e=this.nearest(u,u.range,e=>e.kind==='minion')||this.nearest(u,u.range);if(e)this.startAttack(u,e);continue;}
 if(u.kind==='hero'&&!u.human){this.botThink(u,dt);if(u.wind)continue;}
 if(u.kind==='minion'){const e=this.nearest(u,4.8,e=>!this.protected(e)&&e.kind!=='boss'&&(e.kind==='hero'||e.kind==='core'||Math.abs(e.lane-u.lane)<3));if(e){if(distance(u,e)<=this.reach(u,e))this.startAttack(u,e);else this.move(u,e,dt);}else{const goal=laneStep(u.lane,u.x,u.team);const core=this.units.find(e=>e.kind==='core'&&e.team!==u.team);if(core&&!this.protected(core)&&distance(u,core)<=this.reach(u,core))this.startAttack(u,core);else this.move(u,goal,dt);}continue;}
 let e=this.get(u.target);if(!alive(e)){u.target=null;e=null;}if(!e&&u.moveAttack){e=this.nearest(u,5,e=>!this.protected(e)&&(u.human||e.kind!=='boss'&&e.kind!=='wild'));if(e)u.target=e.id;}
 if(e){if(distance(u,e)<=this.reach(u,e))this.startAttack(u,e);else this.move(u,e,dt);}else if(u.goal){if(distance(u,u.goal)<.12)u.goal=null;else this.move(u,u.goal,dt);}
 }
 this.advanceShots(dt);this.advanceHazards(dt);this.separate(dt);this.units=this.units.filter(u=>alive(u)||(u.kind!=='minion'&&u.kind!=='boss'&&u.kind!=='wild'));}
}
