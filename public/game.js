import {loadFruitModel} from './model-loader.js';
import {Match,RULES,SKILLS,ITEMS,distance} from './simulation.js';
const B=window.BABYLON, canvas=document.querySelector('#game');
const engine=new B.Engine(canvas,true,{stencil:true});
const scene=new B.Scene(engine); scene.clearColor=new B.Color4(.065,.13,.115,1);scene.fogMode=B.Scene.FOGMODE_EXP2;scene.fogDensity=.012;scene.fogColor=new B.Color3(.12,.22,.18);
const V=(x,y,z)=>new B.Vector3(x,y,z);
const camera=new B.FreeCamera('camera',V(0,15,-15),scene); camera.setTarget(V(0,0,0)); camera.fov=.72; camera.minZ=.1;
const hemi=new B.HemisphericLight('sky',V(0,1,0),scene);hemi.intensity=.62;
const sun=new B.DirectionalLight('sun',V(-.6,-1,.45),scene);sun.position=V(12,20,-10);sun.intensity=1.45;
const shadows=new B.ShadowGenerator(1024,sun);shadows.useBlurExponentialShadowMap=true;shadows.blurKernel=16;
const mat=(name,color,metal=0,rough=.7)=>{const m=new B.PBRMaterial(name,scene);m.albedoColor=B.Color3.FromHexString(color);m.metallic=metal;m.roughness=rough;return m};
const grass=mat('grass','#44613a'), stone=mat('stone','#9c967b'), gold=mat('gold','#c79a4c',.65,.32),steel=mat('steel','#697077',.7,.35),leaf=mat('leaf','#557a23'),wood=mat('wood','#63462d'),black=mat('eyes','#16191b',0,.16),red=mat('red','#b73532'),blue=mat('blue','#3a96c2'),mango=mat('mango','#e7a027',0,.32),pear=mat('pear','#b6bd38',0,.5);
const box=(n,w,h,d,m,x,y,z,parent)=>{const o=B.MeshBuilder.CreateBox(n,{width:w,height:h,depth:d},scene);o.parent=parent||null;o.position=V(x,y,z);o.material=m;o.isPickable=false;shadows.addShadowCaster(o);return o};
const ball=(n,sx,sy,sz,m,x,y,z,parent)=>{const o=B.MeshBuilder.CreateSphere(n,{diameter:1,segments:16},scene);o.parent=parent||null;o.scaling=V(sx,sy,sz);o.position=V(x,y,z);o.material=m;o.isPickable=false;shadows.addShadowCaster(o);return o};
const ground=B.MeshBuilder.CreateGround('ground',{width:50,height:38},scene);ground.material=grass;ground.receiveShadows=true;
let seed=1937;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const tex=new B.DynamicTexture('orchard ground',{width:1024,height:1024},scene,false);const ctxTerrain=tex.getContext();ctxTerrain.fillStyle='#526744';ctxTerrain.fillRect(0,0,1024,1024);for(let i=0;i<22000;i++){const n=rand();ctxTerrain.fillStyle=n<.35?'rgba(25,50,30,.17)':n<.7?'rgba(166,153,86,.14)':'rgba(86,111,54,.26)';ctxTerrain.fillRect(rand()*1024,rand()*1024,2+rand()*7,1+rand()*5);}tex.update();grass.albedoColor=B.Color3.White();grass.albedoTexture=tex;
const paving=[stone,mat('warm stone','#a19a7c'),mat('moss stone','#817e62'),mat('dark stone','#736f59')], foliage=[leaf,mat('canopy shadow','#31532c'),mat('canopy sun','#789044')];
for(let row=0;row<4;row++)for(let i=-24;i<25;i+=1.6){const p=box('flagstone',1.54,.09,.99,paving[Math.floor(rand()*4)],i+(row%2)*.6,.035,-1.8+row*1.2);p.rotation.y=(rand()-.5)*.08;p.receiveShadows=true;}
for(let i=0;i<44;i++){const x=i*13%47-23,z=((i*17%15)+5)*(i%2?1:-1);const h=1.55+rand()*1.15;const trunk=B.MeshBuilder.CreateCylinder('oak trunk',{height:h,diameterTop:.24,diameterBottom:.58,tessellation:7},scene);trunk.material=wood;trunk.position=V(x,h/2,z);trunk.isPickable=false;shadows.addShadowCaster(trunk);for(let j=0;j<3;j++){const a=j*2.4,rr=j===0?0:.58;ball('oak foliage',1.9+rand()*.65,1.6+rand()*.6,1.8+rand()*.6,foliage[j%3],x+Math.cos(a)*rr,h+.4+j*.14,z+Math.sin(a)*rr);}}
for(const x of [-22,22]){const disc=B.MeshBuilder.CreateCylinder('base dais',{height:.11,diameter:6.1,tessellation:48},scene);disc.position=V(x,.055,1.4);disc.material=paving[1];disc.isPickable=false;disc.receiveShadows=true;}

const match=new Match(), views=new Map(), effects=[], labels=document.querySelector('#labels'), p=match.player;
let aim={x:p.x,z:0}, attackMode=false, zoom=13, locked=true, focusPoint={x:p.x,z:p.z}, lastHUD=0, accum=0, shopOpen=false;const projectileViews=new Map();
const $=id=>document.getElementById(id);
const teamMat=u=>u.team?red:blue;
const modelCache=new Map();function asset(name,height){if(!modelCache.has(name))modelCache.set(name,loadFruitModel(B,scene,name,height).catch(e=>{console.info(e.message);return null;}));return modelCache.get(name);}
function makeView(u){
 const root=new B.TransformNode('unit'+u.id,scene);let weapon=null,body=null;const s=u.team?1.24:1;
 if(u.kind==='hero'){
 body=ball('fruit',1.2*s,1.35*s,1*s,u.team?pear:mango,0,1.15*s,0,root);
 for(const a of [-1,1]){ball('eye',.23*s,.29*s,.13,black,a*.23*s,1.39*s,.46*s,root);box('boot',.33*s,.32*s,.55*s,steel,a*.32*s,.18,.09,root);ball('arm',.35*s,.6*s,.38*s,steel,a*.66*s,.78*s,0,root);}
 box('belt',1.04*s,.19*s,.87*s,steel,0,.68*s,0,root);box('stem',.13,.37,.13,wood,0,1.98*s,0,root);ball('leaf',.74,.12,.32,leaf,.28,2.05*s,0,root).rotation.z=-.3;
 weapon=new B.TransformNode('weaponPivot',scene);weapon.parent=root;weapon.position=V(-.78*s,.65*s,.3);box('weapon',.18,1.3,.15,gold,0,.5,0,weapon);if(u.team)box('mace',.54,.44,.54,steel,0,1.1,0,weapon);
 box('shield',.56*s,.76*s,.16,teamMat(u),.69*s,.92*s,.42,root);
 }else if(u.kind==='minion'){body=ball('fruit',u.siege?1.1:.7,u.siege?.9:.8,.7,teamMat(u),0,.45,0,root);box('stem',.1,.22,.1,wood,0,.9,0,root);if(u.ranged)box('cannon',.22,.22,.8,gold,0,.45,.5,root);}
 else{const core=u.kind==='core';box('plinth',2,.4,2,stone,0,.2,0,root);box('column',1.2,core?1.3:2.8,1.2,steel,0,core?.9:1.7,0,root);ball('crystal',core?1.7:1,core?2.1:1.3,1,teamMat(u),0,core?2:3.2,0,root);}
 const ring=B.MeshBuilder.CreateTorus('ring',{diameter:(u.radius+.16)*2,thickness:.045,tessellation:24},scene);ring.parent=root;ring.position.y=.12;ring.material=teamMat(u);ring.isPickable=false;
 const label=document.createElement('div');label.className='unit '+(u.team?'enemy':'ally')+' '+u.kind;const title=document.createElement('span');const track=document.createElement('i');const fill=document.createElement('b');track.append(fill);label.append(title,track);labels.append(label);
 const v={root,body,weapon,ring,label,title,fill,x:u.x,z:u.z,attack:0,hit:0,stride:0};root.position=V(u.x,0,u.z);views.set(u.id,v);const model=u.kind==='hero'?(u.team?'pear':'mango'):u.siege?'cherry':null;if(model){const placeholders=root.getChildren().filter(n=>n!==ring);asset(model,u.kind==='hero'?(u.team?2.6:2.25):1.25).then(template=>{if(!template||views.get(u.id)!==v)return;for(const n of placeholders)n.setEnabled(false);const imported=template.clone('asset '+u.id,root);imported.setEnabled(true);imported.isPickable=false;if(model==='cherry')imported.rotation.y=Math.PI/2;shadows.addShadowCaster(imported);v.imported=imported;v.weapon=null;});}return v;
}
function worldScreen(x,y,z){const r=engine.getRenderWidth(),h=engine.getRenderHeight();const out=B.Vector3.Project(V(x,y,z),B.Matrix.Identity(),scene.getTransformMatrix(),camera.viewport.toGlobal(r,h));const rect=canvas.getBoundingClientRect();return {x:out.x/r*rect.width,y:out.y/h*rect.height,ok:out.z>=0&&out.z<=1};}
function ring(x,z,r,material,ttl=.35){const mesh=B.MeshBuilder.CreateTorus('fx',{diameter:r*2,thickness:.065,tessellation:32},scene);mesh.position=V(x,.18,z);mesh.material=material;mesh.isPickable=false;effects.push({mesh,ttl,max:ttl});}
function popup(e){const el=document.createElement('div');el.className='damage';el.textContent=e.amount;labels.append(el);effects.push({el,x:e.x,z:e.z,ttl:.65,max:.65});}
function event(e){const v=views.get(e.id);if(e.type==='attack'&&v)v.attack=e.duration+.18;
 if(e.type==='hit'){popup(e);if(v)v.hit=.13;}
 if(e.type==='cast'){if(e.slot===0||e.slot===2){const angle=Math.atan2(e.dx,e.dz),points=[V(e.x,.15,e.z)];for(let j=0;j<=20;j++){const a=angle+(j/20-.5)*(e.slot===0?2.42:.38);points.push(V(e.x+Math.sin(a)*e.range,.15,e.z+Math.cos(a)*e.range));}points.push(points[0]);const mesh=B.MeshBuilder.CreateLines('aim cone',{points},scene);mesh.color=new B.Color3(1,.65,.15);mesh.isPickable=false;effects.push({mesh,ttl:e.duration+.18,max:e.duration+.18,fixed:true});}else ring(e.x,e.z,e.range,gold,e.duration+.15);}
 if(e.type==='impact')ring(e.x,e.z,e.slot===3?4:e.slot===0?2.8:1.8,gold,.35);
 if(e.type==='guard'&&v)ring(v.x,v.z,1.1,blue,.5);
 if(e.type==='level'&&e.id===p.id)announce('LEVEL '+e.level+(e.level===3?' • Ultimate unlocked':''));
 if(e.type==='death'&&e.id===p.id)announce('You have fallen');
 if(e.type==='respawn'&&e.id===p.id)announce('Returned to the Orchard');
 if(e.type==='purchase'&&e.id===p.id)announce(e.name+' purchased');
 if(e.type==='end'){$('result').hidden=false;$('resultTitle').textContent=e.winner===p.team?'VICTORY':'DEFEAT';}
}
let noticeUntil=0;function announce(t){$('notice').textContent=t;noticeUntil=match.time+3;}
function pick(e){const rect=canvas.getBoundingClientRect();const hit=scene.pick(e.clientX-rect.left,e.clientY-rect.top,m=>m===ground);if(hit?.hit)aim={x:hit.pickedPoint.x,z:hit.pickedPoint.z};return aim;}
function command(type,extra={}){return match.order(p.id,{type,...extra});}
function moveOrder(attack){const enemies=match.units.filter(u=>u.hp>0&&u.team!==p.team).sort((a,b)=>distance(a,aim)-distance(b,aim));const enemy=enemies[0];if(enemy&&distance(enemy,aim)<enemy.radius+.55){command('attack',{target:enemy.id});ring(enemy.x,enemy.z,enemy.radius+.3,red,.25);}else{command(attack?'attackMove':'move',aim);ring(aim.x,aim.z,.45,attack?red:blue,.35);}attackMode=false;canvas.style.cursor='default';}
canvas.addEventListener('pointermove',pick);canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{pick(e);if(e.button===2||e.pointerType!=='mouse'||(e.button===0&&attackMode)){e.preventDefault();moveOrder(attackMode);}});
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(9,Math.min(23,zoom+Math.sign(e.deltaY)*1.1));},{passive:false});
function cast(i){if(!command('cast',{slot:i,...aim})){if(i===3&&p.level<3)announce('Ascension unlocks at level 3');else if(p.mana<SKILLS[i].cost)announce('Not enough energy');}}
const buttons=SKILLS.map((a,i)=>{const b=document.createElement('button');b.className='ability';b.innerHTML='<kbd>'+a.key.toUpperCase()+'</kbd><strong>'+a.name+'</strong><small>'+a.cost+' energy</small>';b.onclick=()=>cast(i);$('abilities').append(b);return b;});
function toggleShop(){shopOpen=!shopOpen;$('shop').hidden=!shopOpen;}
for(const item of ITEMS){const b=document.createElement('button');b.innerHTML='<strong>'+item.name+' · '+item.cost+'g</strong><small>'+item.desc+'</small>';b.onclick=()=>{if(!command('buy',{item:item.id}))announce('Buy at your base with sufficient gold (6 slots max)');};$('shopItems').append(b);}
window.addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key.toLowerCase();const i=SKILLS.findIndex(a=>a.key===k);if(i>=0){cast(i);return;}if(k==='a'){attackMode=true;canvas.style.cursor='crosshair';}if(k==='s'){command('stop');attackMode=false;canvas.style.cursor='default';}if(k==='b')command('recall');if(k==='p')toggleShop();if(k==='y'){locked=!locked;focusPoint={x:p.x,z:p.z};}if(k===' '){e.preventDefault();locked=true;}if(k==='escape'){attackMode=false;canvas.style.cursor='default';if(shopOpen)toggleShop();}});
$('restart').onclick=()=>location.reload();$('again').onclick=()=>location.reload();$('shopButton').onclick=toggleShop;$('closeShop').onclick=toggleShop;
const mini=$('minimap'),ctx=mini.getContext('2d');function drawMap(){const w=mini.width,h=mini.height,mx=x=>(x+25)/50*w,mz=z=>(z+19)/38*h;ctx.fillStyle='#273d2c';ctx.fillRect(0,0,w,h);ctx.fillStyle='#93856a';ctx.fillRect(0,mz(-2.4),w,mz(2.4)-mz(-2.4));ctx.fillStyle='#45613c';for(const o of match.obstacles){ctx.beginPath();ctx.arc(mx(o.x),mz(o.z),3,0,Math.PI*2);ctx.fill();}for(const u of match.units){if(u.hp<=0)continue;ctx.fillStyle=u.team?'#e4776f':'#72c6e4';const size=u.kind==='hero'?4:u.kind==='minion'?1.6:5;ctx.beginPath();ctx.arc(mx(u.x),mz(u.z),size,0,Math.PI*2);ctx.fill();if(u===p){ctx.strokeStyle='#fff1b4';ctx.lineWidth=2;ctx.stroke();}}ctx.strokeStyle='#f5df9b';ctx.lineWidth=1;ctx.strokeRect(mx(camera.position.x)-w*.12,mz(camera.position.z+camera.position.y)-h*.16,w*.24,h*.32);}
mini.addEventListener('pointerdown',e=>{e.preventDefault();const r=mini.getBoundingClientRect(),point={x:(e.clientX-r.left)/r.width*50-25,z:(e.clientY-r.top)/r.height*38-19};if(e.button===2)command('move',point);else{locked=false;focusPoint=point;}});mini.addEventListener('contextmenu',e=>e.preventDefault());
function hud(){const t=Math.floor(match.time);$('score').textContent=match.kills[0]+' — '+match.kills[1]+'   '+Math.floor(t/60)+':'+String(t%60).padStart(2,'0');$('stats').textContent='LEVEL '+p.level+'   •   '+Math.floor(p.gold)+' G   •   '+p.cs+' CS';$('health').style.width=(100*p.hp/p.maxHp)+'%';$('mana').style.width=(100*p.mana/p.maxMana)+'%';$('hpText').textContent=Math.ceil(p.hp)+' / '+p.maxHp;$('manaText').textContent=Math.floor(p.mana)+' / '+p.maxMana;$('xp').style.width=(100*Math.min(1,p.xp/match.xpNeeded(p)))+'%';$('inventory').textContent=p.items.length?p.items.map(i=>ITEMS.find(k=>k.id===i).name).join(' · '):'No items equipped';$('state').textContent=p.hp<=0?'RESPAWN '+Math.ceil(p.respawn)+'s':p.recall>0?'RECALL '+p.recall.toFixed(1)+'s':p.guard>0?'GUARDED':p.empower>0?'ASCENDED':'';
 for(let i=0;i<4;i++){const b=buttons[i],cd=p.skills[i];b.querySelector('small').textContent=i===3&&p.level<3?'LEVEL 3':cd>0?cd.toFixed(1)+'s':SKILLS[i].cost+' energy';b.disabled=cd>0||p.hp<=0||p.mana<SKILLS[i].cost||(i===3&&p.level<3)||match.winner!==null;}
 if(match.time>noticeUntil&&match.winner===null)$('notice').textContent='Right-click move / attack · A + click attack-move · S stop · B recall · P shop · Y camera · wheel zoom';
}
engine.runRenderLoop(()=>{const dt=Math.min(.1,engine.getDeltaTime()/1000);accum+=dt;while(accum>=1/RULES.hz){match.step();accum-=1/RULES.hz;}for(const e of match.drain())event(e);
 const ids=new Set(match.units.map(u=>u.id));for(const [id,v] of views)if(!ids.has(id)){v.root.dispose();v.label.remove();views.delete(id);}
 for(const u of match.units){const v=views.get(u.id)||makeView(u);v.root.setEnabled(u.hp>0);v.label.hidden=u.hp<=0;if(u.hp<=0){v.x=u.x;v.z=u.z;continue;}const blend=1-Math.exp(-22*dt);if(Math.hypot(v.x-u.x,v.z-u.z)>5){v.x=u.x;v.z=u.z;}else{v.x+=(u.x-v.x)*blend;v.z+=(u.z-v.z)*blend;}v.root.position.set(v.x,0,v.z);v.root.rotation.y+=Math.atan2(Math.sin(u.facing-v.root.rotation.y),Math.cos(u.facing-v.root.rotation.y))*blend;v.attack=Math.max(0,v.attack-dt);v.hit=Math.max(0,v.hit-dt);if(v.weapon)v.weapon.rotation.x=v.attack>0?-Math.sin(Math.min(1,v.attack/.5)*Math.PI)*1.5:0;if(v.imported){const moving=Math.hypot(v.x-u.x,v.z-u.z)>.045;v.stride+=moving?dt*13:0;const wind=u.wind?.type==='attack'?Math.max(0,1-u.wind.left/u.attackWind):0;v.imported.rotation.x=wind>0?-.18*Math.sin(wind*Math.PI):moving?.045*Math.sin(v.stride):0;v.imported.rotation.z=moving?.035*Math.sin(v.stride*.5):0;v.imported.position.y=moving?.065*Math.abs(Math.sin(v.stride)):v.hit>0?.04:0;}v.title.textContent=u.kind==='hero'?u.name+' '+u.level:u.kind==='core'&&match.protected(u)?'PROTECTED':'';v.fill.style.width=(100*u.hp/u.maxHp)+'%';}
 const activeShots=new Set(match.projectiles.map(q=>q.id));for(const [id,m] of projectileViews)if(!activeShots.has(id)){m.dispose();projectileViews.delete(id);}for(const q of match.projectiles){let m=projectileViews.get(q.id);if(!m){m=B.MeshBuilder.CreateSphere('projectile',{diameter:q.source.kind==='tower'?.29:.17,segments:8},scene);m.material=q.team?red:blue;m.isPickable=false;projectileViews.set(q.id,m);}m.position=V(q.x,q.source.kind==='tower'?1.5:.75,q.z);}
 const focus=views.get(p.id);const fx=locked?(focus?.x??p.x):focusPoint.x,fz=locked?(focus?.z??p.z):focusPoint.z;const blend=1-Math.exp(-7*dt);camera.position.x+=(fx-camera.position.x)*blend;camera.position.y+=(zoom-camera.position.y)*blend;camera.position.z+=(fz-zoom-camera.position.z)*blend;camera.setTarget(V(camera.position.x,0,camera.position.z+camera.position.y));
 scene.render();
 for(const u of match.units){const v=views.get(u.id);if(u.hp<=0)continue;const h=u.kind==='hero'?(u.team?2.85:2.45):u.kind==='minion'?1.2:3.9;const q=worldScreen(v.x,h,v.z);v.label.hidden=!q.ok;v.label.style.transform='translate('+q.x+'px,'+q.y+'px) translate(-50%,-100%)';}
 for(let i=effects.length-1;i>=0;i--){const e=effects[i];e.ttl-=dt;if(e.ttl<=0){e.mesh?.dispose();e.el?.remove();effects.splice(i,1);continue;}if(e.mesh&&!e.fixed)e.mesh.scaling.setAll(1+(1-e.ttl/e.max)*.16);if(e.el){const q=worldScreen(e.x,1.8+(1-e.ttl/e.max),e.z);e.el.style.transform='translate('+q.x+'px,'+q.y+'px)';e.el.style.opacity=e.ttl/e.max;}}
 lastHUD+=dt;if(lastHUD>.1){hud();drawMap();lastHUD=0;}
});window.addEventListener('resize',()=>engine.resize());hud();
