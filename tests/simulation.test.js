import test from 'node:test';import assert from 'node:assert/strict';import {Match,RULES} from '../public/simulation.js';
const ticks=(m,n)=>{for(let i=0;i<n;i++)m.step()};
test('fixed steps spawn symmetric waves',()=>{let m=new Match();ticks(m,100);assert.equal(m.units.filter(u=>u.kind==='minion').length,10)});
test('movement and stop',()=>{let m=new Match(),p=m.player;assert(m.order(p.id,{type:'move',x:-15,z:2}));ticks(m,12);assert(p.x>-17);m.order(p.id,{type:'stop'});let x=p.x;ticks(m,10);assert.equal(p.x,x)});
test('attack windup can cancel without damage',()=>{let m=new Match(),p=m.player,e=m.bot;p.x=0;e.x=1.4;e.decision=999;m.order(p.id,{type:'attack',target:e.id});m.step();assert(p.wind);m.order(p.id,{type:'stop'});ticks(m,12);assert.equal(e.hp,e.maxHp)});
test('core protected until tower falls',()=>{let m=new Match(),p=m.player,c=m.units.find(u=>u.kind==='core'&&u.team===1),t=m.units.find(u=>u.kind==='tower'&&u.team===1);m.damage(c,9999,p);assert.equal(c.hp,c.maxHp);m.damage(t,9999,p);m.damage(c,9999,p);assert.equal(m.winner,0)});
test('last hit awards gold and CS only once',()=>{let m=new Match(),p=m.player,e=m.minion(1,p.x+1,0);let gold=p.gold;m.damage(e,999,p);m.damage(e,999,p);assert.equal(p.cs,1);assert.equal(p.gold,gold+22)});
test('mana, cooldown, ultimate level lock',()=>{let m=new Match(),p=m.player;assert(!m.order(p.id,{type:'cast',slot:3,x:0,z:0}));assert(m.order(p.id,{type:'cast',slot:0,x:0,z:0}));assert.equal(p.mana,190);assert(!m.order(p.id,{type:'cast',slot:0,x:0,z:0}));});
test('shop restricted to base and cost',()=>{let m=new Match(),p=m.player;assert(!m.order(p.id,{type:'buy',item:'blade'}));p.x=-22;assert(m.order(p.id,{type:'buy',item:'blade'}));assert.equal(p.damage,54);assert(!m.order(p.id,{type:'buy',item:'plate'}));});
test('recall interrupted by damage',()=>{let m=new Match(),p=m.player;assert(m.order(p.id,{type:'recall'}));m.damage(p,1,m.bot);assert.equal(p.recall,0);});
test('death respawns at base',()=>{let m=new Match(),p=m.player;m.damage(p,99999,m.bot);assert.equal(p.hp,0);ticks(m,Math.ceil((RULES.respawn+1)*RULES.hz));assert(p.hp>0);assert(p.x<=-19)});
test('invalid coordinates ignored',()=>{let m=new Match();assert(!m.order(m.player.id,{type:'move',x:NaN,z:0}));});

test('A-star routes around a blocking structure',()=>{let m=new Match(),p=m.player;p.x=-16;p.z=0;const goal={x:-8,z:0};assert(!m.lineClear(p,goal,p.radius,p));const path=m.findPath(p,goal);assert(path.length>=2);let a=p;for(const b of path){assert(m.lineClear(a,b,p.radius,p));a=b;}assert(Math.hypot(a.x-goal.x,a.z-goal.z)<.1);});
test('ranged attack has travel time and only one hit',()=>{let m=new Match(),p=m.player;p.x=0;const r=m.minion(1,3,0,true);const hp=p.hp;m.resolve(r,{type:'attack',target:p.id});assert.equal(m.projectiles.length,1);assert.equal(p.hp,hp);m.advanceShots(.05);assert.equal(p.hp,hp);m.advanceShots(1);assert(p.hp<hp);assert.equal(m.projectiles.length,0);});
test('projectiles expire harmlessly if target dies',()=>{let m=new Match(),p=m.player,r=m.minion(1,0,0,true);m.fire(r,p,20);m.damage(p,99999,m.bot);m.advanceShots(.1);assert.equal(m.projectiles.length,0);});
test('overlapping units separate',()=>{let m=new Match(),a=m.minion(0,0,0),b=m.minion(0,0,0);for(let i=0;i<10;i++)m.separate(1/30);assert(Math.hypot(a.x-b.x,a.z-b.z)>.3);});
test('dash cannot tunnel through a tower',()=>{let m=new Match(),p=m.player;p.x=-15;p.z=0;m.resolve(p,{type:'skill',slot:2,dx:1,dz:0});assert(p.x<-13);assert(!m.blocked(p.x,p.z,p.radius,p));});
test('invalid skill slot rejected',()=>{let m=new Match();assert(!m.order(m.player.id,{type:'cast',slot:'length',x:0,z:0}));});

test('Pear selection changes role not team',()=>{let m=new Match('Pear');assert.equal(m.player.name,'Pear');assert.equal(m.player.team,0);assert.equal(m.player.hp,440);assert.equal(m.bot.name,'Mango');});
test('Pear guard lasts longer and mitigates more',()=>{let m=new Match('Pear'),p=m.player;assert(m.order(p.id,{type:'cast',slot:1,x:0,z:0}));assert.equal(p.guard,4);const hp=p.hp;m.damage(p,100,m.bot);assert(hp-p.hp<=20);});
test('Pear ultimate stuns while Mango empowers',()=>{let m=new Match('Pear'),p=m.player,e=m.bot;p.x=0;e.x=2;p.level=3;p.skillPoints=1;assert(m.order(p.id,{type:'rank',slot:3}));assert(m.order(p.id,{type:'cast',slot:3,x:2,z:0}));m.resolve(p,p.wind);assert.equal(e.stun,1.2);assert.equal(p.empower,0);});
test('protected heart cannot be targeted directly',()=>{let m=new Match();const c=m.units.find(u=>u.kind==='core'&&u.team===1);assert(!m.order(m.player.id,{type:'attack',target:c.id}));});

test('orchard spawns three symmetrical lanes with six towers',()=>{let m=new Match('Mango','orchard');assert.equal(m.units.filter(u=>u.kind==='tower').length,6);ticks(m,100);const minions=m.units.filter(u=>u.kind==='minion');assert.equal(minions.length,30);assert.equal(new Set(minions.map(u=>u.lane)).size,3);});
test('orchard core requires every tower to fall',()=>{let m=new Match('Mango','orchard'),p=m.player,c=m.units.find(u=>u.kind==='core'&&u.team===1),ts=m.units.filter(u=>u.kind==='tower'&&u.team===1);m.damage(ts[0],9999,p);assert(m.protected(c));for(const t of ts.slice(1))m.damage(t,9999,p);assert(!m.protected(c));});
test('dragon reward and respawn timer',()=>{let m=new Match('Mango','orchard'),p=m.player,b=m.spawnBoss(),gold=p.gold;m.damage(b,99999,p);assert.equal(p.gold,gold+225);assert.equal(p.blessing,45);assert.equal(m.bossAt,90);assert.equal(m.winner,null);});
test('dragon is neutral and does not attract minion aggro',()=>{let m=new Match('Mango','orchard'),b=m.spawnBoss(),u=m.minion(0,0,5);assert.equal(m.nearest(u,2),null);assert.equal(b.team,2);});

test('team mode creates five heroes per side and a single human',()=>{const m=new Match('Mango','team');for(const t of [0,1])assert.equal(m.units.filter(u=>u.kind==='hero'&&u.team===t).length,5);assert.equal(m.units.filter(u=>u.human).length,1);});
test('dragon acid damages both teams in the pool and expires',()=>{const m=new Match('Mango','orchard'),b=m.spawnBoss(),p=m.player,e=m.bot;p.x=e.x=0;p.z=e.z=5;const hp=p.hp,ehp=e.hp;m.resolve(b,{type:'acid',x:0,z:5});m.advanceHazards(.1);assert(p.hp<hp);assert(e.hp<ehp);m.advanceHazards(5);assert.equal(m.hazards.length,0);});

test('repeat attack does not reset its windup',()=>{let m=new Match(),p=m.player,e=m.bot;p.x=0;e.x=1.4;e.decision=999;m.order(p.id,{type:'attack',target:e.id});m.step();const w=p.wind;assert(w);m.order(p.id,{type:'attack',target:e.id});assert.equal(p.wind,w);});
test('hero contributors receive assists and kills are counted',()=>{let m=new Match('Mango','team'),p=m.player,e=m.bot,a=m.units.find(u=>u.kind==='hero'&&u.team===0&&u!==p);m.damage(e,10,a);m.damage(e,99999,p);assert.equal(p.kills,1);assert.equal(e.deaths,1);assert.equal(a.assists,1);assert.equal(m.kills[0],1);});
test('tower kill credit goes to recent hostile hero',()=>{let m=new Match(),p=m.player,e=m.bot,t=m.units.find(u=>u.kind==='tower'&&u.team===0);m.damage(e,20,p);m.damage(e,99999,t);assert.equal(p.kills,1);assert.equal(m.kills[0],1);});
