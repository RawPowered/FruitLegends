import {stage,finishBoot,awaitReady} from './match-boot.js';
import {loadTropics} from './tropics.js';
import {CALDERA,dressCaldera,loadCalderaAssets,buildCalderaFortification} from './caldera.js';
import {reviewView} from './caldera-landforms.js';
import {loadProduction,instantiateProduction,actorKey} from './production-art.js';
import {createPointer,chooseTarget,boundedPoint,POINTER_RULES} from './pointer.js';
import {createFruitCombatArt,POWER_COLORS,ammoKind} from './fruit-combat-art.js';
import {loadArtPack,attachPortrait} from './art-pack.js';
import {icon,abilityIcon,portrait} from './hud-icons.js';
import {installMatchInput} from './input.js';
import {resourceFor,resourceItemText} from './resources.js';
import {MATCHUPS,counterItems,damageType} from './balance.js';
import {championName,championInfo,championTitle} from './champions.js';
import {createSculptedArt,ART_REVISION} from './sculpture.js';
import {canRank,rankCap,purchaseQuote,itemById,skillDescription} from './progression.js';
import {installContactShadows,installOptionalAO} from './art-rendering.js';



import {loadOrchardHDR} from './orchard-lighting.js';


import {QUALITY,qualityFor} from './world-quality.js';

import {createJuiceFX} from './juice-fx.js';



import {laneZ,riverX,surfaceHeight,regionAt} from './map-layout.js';
import {connectRoom} from './online.js';

import {Match,RULES,LANES,kitFor,skillFor,ITEMS,distance} from './simulation.js';

const B=window.BABYLON, canvas=document.querySelector('#game');
if(!B?.MeshoptCompression)throw Error('Babylon Meshopt support is unavailable');
B.MeshoptCompression.Configuration.decoder={url:'/vendor/meshopt_decoder.js'};
await stage(8,'Initializing graphics','Preparing local rendering engine');
const qualityName=qualityFor(new URLSearchParams(location.search).get('quality'));const quality=QUALITY[qualityName];
const engine=new B.Engine(canvas,true,{stencil:true});engine.setHardwareScalingLevel(quality.scale);
const scene=new B.Scene(engine); scene.clearColor=new B.Color4(.095,.15,.23,1);scene.fogMode=B.Scene.FOGMODE_EXP2;scene.fogDensity=CALDERA.fog;scene.fogColor=new B.Color3(.105,.17,.25);
const V=(x,y,z)=>new B.Vector3(x,y,z);
const camera=new B.FreeCamera('camera',V(0,15,-15),scene); camera.setTarget(V(0,0,0)); camera.fov=.66; camera.minZ=.1;camera.maxZ=160;
scene.imageProcessingConfiguration.toneMappingEnabled=true;scene.imageProcessingConfiguration.toneMappingType=B.ImageProcessingConfiguration.TONEMAPPING_ACES;scene.imageProcessingConfiguration.exposure=CALDERA.exposure;scene.imageProcessingConfiguration.contrast=CALDERA.contrast;
if(quality.glow){try{const glow=new B.GlowLayer('golden bloom',scene,{mainTextureRatio:.5,blurKernelSize:32});glow.intensity=.19;}catch(e){console.warn('Glow unavailable',e);}}
const hemi=new B.HemisphericLight('sky',V(0,1,0),scene);hemi.intensity=CALDERA.sky;hemi.diffuse=new B.Color3(.65,.80,1);hemi.groundColor=new B.Color3(.16,.22,.16);
const sun=new B.DirectionalLight('sun',V(-.6,-1,.45),scene);sun.position=V(12,20,-10);sun.intensity=CALDERA.sun;sun.diffuse=new B.Color3(1,.84,.69);
const fillLight=new B.HemisphericLight('warm bounce',V(.4,.25,-.8),scene);fillLight.diffuse=new B.Color3(.9,.78,.62);fillLight.intensity=CALDERA.bounce;
const shadows=new B.ShadowGenerator(quality.shadow,sun);shadows.useBlurExponentialShadowMap=true;shadows.blurKernel=quality.blur;shadows.bias=.0015;shadows.normalBias=.045;shadows.setDarkness(CALDERA.shadowDarkness);
const mat=(name,color,metal=0,rough=.7)=>{const m=new B.PBRMaterial(name,scene);m.albedoColor=B.Color3.FromHexString(color).toLinearSpace();m.metallic=metal;m.roughness=rough;return m};
const grass=mat('grass','#44613a'), stone=mat('stone','#9c967b'), gold=mat('gold','#c79a4c',.65,.32),steel=mat('steel','#697077',.7,.35),leaf=mat('leaf','#557a23'),wood=mat('wood','#63462d'),black=mat('eyes','#16191b',0,.16),red=mat('red','#b73532'),blue=mat('blue','#3a96c2'),mango=mat('mango','#e7a027',0,.32),pear=mat('pear','#b6bd38',0,.5);
const box=(n,w,h,d,m,x,y,z,parent)=>{const o=B.MeshBuilder.CreateBox(n,{width:w,height:h,depth:d},scene);o.parent=parent||null;o.position=V(x,y,z);o.material=m;o.isPickable=false;shadows.addShadowCaster(o);return o};
const ball=(n,sx,sy,sz,m,x,y,z,parent)=>{const o=B.MeshBuilder.CreateSphere(n,{diameter:1,segments:16},scene);o.parent=parent||null;o.scaling=V(sx,sy,sz);o.position=V(x,y,z);o.material=m;o.isPickable=false;shadows.addShadowCaster(o);return o};
const requested=new URLSearchParams(location.search).get('mode');const mode=['duel','orchard','team','online'].includes(requested)?requested:'team';const lanes=mode==='duel'?[0]:LANES;
const ground=B.MeshBuilder.CreateGround('ground',{width:50,height:38,subdivisions:qualityName==='low'?100:144,updatable:true},scene);ground.material=grass;ground.receiveShadows=true;
const forest=new Match('Mango',mode==='online'?'team':mode).obstacles;
await stage(16,'Loading world geometry','Reading local asset packs');
const [tropics,artPack]=await Promise.all([loadTropics(B,scene),loadArtPack(B,scene)]);
const calderaAssets=await loadCalderaAssets(B,scene,tropics,artPack,(done,total,key)=>{void stage(18+Math.floor(done/total*32),'Loading world geometry',key+' · '+done+'/'+total);});
await stage(52,'Building Caldera','PBR surfaces, vegetation, water and volcanic shaders');
const environment=await dressCaldera(B,scene,{ground,mat,lanes,mode,qualityName,quality,forest,shadows,camera,assets:calderaAssets});
const contact=installContactShadows(B,scene,lanes,mode);
installOptionalAO(B,scene,camera,qualityName,new URLSearchParams(location.search).get('ao')!=='0');
await stage(65,'Preparing lighting','Environment reflections and shadows');
const lightStatus=await loadOrchardHDR(B,scene,qualityName,CALDERA.hdr);if(qualityName!=='low'&&lightStatus==='DAYLIGHT')throw Error('Required environment lighting could not be loaded. Repair assets in the launcher.');
const juiceFX=createJuiceFX(B,scene,lanes,mode);const powerFX=createFruitCombatArt(B,scene,qualityName);
const importedGarden=environment.counts.imported;
await stage(72,'Loading champions','Reading staged actor meshes and animations');
const trial=mode!=='online'&&new URLSearchParams(location.search).get('art')==='preview';const production=await loadProduction(B,scene,{trialKeys:trial?['dragon','mango','pear','grape','cherry','strawberry']:[]});
const selection=championName(new URLSearchParams(location.search).get('hero'));
let match;try{match=mode==='online'?await connectRoom(new URLSearchParams(location.search).get('room')||'orchard',selection):new Match(selection,mode);}catch(e){document.getElementById('notice').textContent='Cannot join: '+e.message;document.getElementById('assetStatus').textContent='Change room code or return to local training';document.getElementById('joinRoom').onclick=()=>{location.search='?mode=online&room='+encodeURIComponent(document.getElementById('roomCode').value);};document.getElementById('modeSelect').onchange=e=>{location.search='?mode='+e.target.value;};throw e;}const views=new Map(), effects=[], labels=document.querySelector('#labels'), p=match.player, SKILLS=kitFor(p);
const artView=mode==='online'?null:reviewView(new URLSearchParams(location.search).get('view'));
let aim={x:p.x,z:0}, attackMode=false, zoom=artView?.zoom??14, locked=!artView, focusPoint=artView?{x:artView.x,z:artView.z}:{x:p.x,z:p.z}, lastHUD=0, accum=0, shopOpen=false;const projectileViews=new Map(),hazardViews=new Map();
const $=id=>document.getElementById(id);
const wildLeaf=mat('wild calyx','#3f733d'),wildSeed=mat('wild berry seed','#e3be79');
const neutralMat=mat('dragon magenta','#cc497c'),teamMat=u=>u.team===2?neutralMat:u.team?red:blue;
const acidMat=new B.StandardMaterial('acid hazard',scene);acidMat.diffuseColor=new B.Color3(.9,.08,.36);acidMat.emissiveColor=new B.Color3(.45,.015,.15);acidMat.alpha=.48;acidMat.backFaceCulling=false;
const glowBlue=new B.StandardMaterial('azure spell',scene);glowBlue.emissiveColor=new B.Color3(.14,.62,.95);glowBlue.diffuseColor=new B.Color3(.2,.5,.8);const glowRed=new B.StandardMaterial('scarlet spell',scene);glowRed.emissiveColor=new B.Color3(.9,.22,.1);const glowGold=new B.StandardMaterial('gold spell',scene);glowGold.emissiveColor=new B.Color3(1,.65,.16);
function assetStatus(){$('assetStatus').textContent='CALDERA · '+importedGarden+' IMPORTED PROPS · '+production.entries.size+(trial?' ACTOR MODELS (TRIAL) · ':' APPROVED MODELS · ')+ART_REVISION;$('assetStatus').title=['Trial '+(trial?'ON':'OFF'),...['mango','pear','grape','cherry','strawberry','dragon'].map(k=>k+': '+(production.statuses.get(k)||'Not staged'))].join('\n');}
function makeView(u){
 const root=new B.TransformNode('unit'+u.id,scene);let structureGem=null,customArt=null;
 if(['hero','minion','wild','boss','summon'].includes(u.kind)){customArt=instantiateProduction(B,scene,production,u,root,shadows);if(!customArt){if(trial&&u.kind==='hero'&&production.entries.has(actorKey(u)))assetStatus();customArt=createSculptedArt(B,scene,{u,root,mat,shadows,qualityName});}}
 else structureGem=buildCalderaFortification(B,scene,{root,u,mat,shadows,assets:calderaAssets});
 const ring=B.MeshBuilder.CreateTorus('ring',{diameter:(u.radius+.16)*2,thickness:u.id===p.id?.055:.022,tessellation:32},scene);ring.parent=root;ring.position.y=.12;ring.material=teamMat(u);ring.isPickable=false;
 const label=document.createElement('div');label.className='unit '+(u.team===2?'neutral':u.team!==p.team?'enemy':'ally')+' '+u.kind;const title=document.createElement('span'),track=document.createElement('i'),fill=document.createElement('b');track.append(fill);label.append(title,track);labels.append(label);
 const v={root,structureGem,customArt,ring,label,title,fill,x:u.x,z:u.z,attack:0,hit:0,stride:0};root.position=V(u.x,0,u.z);views.set(u.id,v);return v;
}
function worldScreen(x,y,z){const r=engine.getRenderWidth(),h=engine.getRenderHeight();const out=B.Vector3.Project(V(x,y,z),B.Matrix.Identity(),scene.getTransformMatrix(),camera.viewport.toGlobal(r,h));const rect=canvas.getBoundingClientRect();return {x:out.x/r*rect.width,y:out.y/h*rect.height,ok:out.z>=0&&out.z<=1};}
function ring(x,z,r,material,ttl=.35){const mesh=B.MeshBuilder.CreateTorus('fx',{diameter:r*2,thickness:.065,tessellation:32},scene);mesh.position=V(x,.18,z);mesh.material=material;mesh.isPickable=false;effects.push({mesh,ttl,max:ttl});}
function popup(e){const el=document.createElement('div');el.className='damage';el.textContent=String(Math.max(1,Math.round(e.amount)));labels.append(el);effects.push({el,x:e.x,z:e.z,ttl:.65,max:.65});}
function event(e){const v=views.get(e.id);if(e.type==='attack'&&v)v.attack=e.duration+.18;if(e.type==='death'&&e.fruit)juiceFX.burst(e.fruit,e.x,e.z,true);if(e.type==='campClear'&&e.heroId===p.id)announce(e.name+' cleared · +35 gold · restored vitality');
 if(e.type==='meleeImpact'){const a=match.get(e.id);if(a&&a.kind==='hero')powerFX.slash(a.name,e.x,surfaceHeight(e.x,e.z,lanes,mode),e.z,e.facing);}
 if(e.type==='shot'){const a=match.get(e.source);if(a&&(a.kind==='tower'||a.kind==='core'||a.name==='Cherry'))powerFX.pulse(POWER_COLORS[ammoKind(a)]||'#ffdc72',e.x,surfaceHeight(e.x,e.z,lanes,mode)+.1,e.z,.72,.26);}
 if(e.type==='hit'){if(e.fruit&&(e.source===p.id||e.id===p.id||e.amount>=35||Math.random()<.18)){const a=match.get(e.source);juiceFX.burst(e.fruit,e.x,e.z,false,a?{dx:e.x-a.x,dz:e.z-a.z,power:e.amount>=35?1.5:1}:null);}popup(e);if(v)v.hit=.13;if(e.source===p.id||e.id===p.id)playSound('hit');}
 if(e.type==='wildWarn'){ring(e.x,e.z,e.radius,glowRed,e.duration);if(e.id===p.id)announce(e.name);}if(e.type==='wildImpact'){ring(e.x,e.z,e.radius,neutralMat,.35);juiceFX.burst(e.fruit,e.x,e.z,true);}
 if(e.type==='cast'){if(v){v.skillSlot=e.slot;v.skillDuration=e.duration;v.skillFX=e.duration+.25;}if(['shell','barrage','summon'].includes(e.style)&&e.point){ring(e.point.x,e.point.z,e.radius,glowGold,e.duration+.18);}else if(e.slot===0||e.slot===2){const angle=Math.atan2(e.dx,e.dz),points=[V(e.x,.15,e.z)];for(let j=0;j<=20;j++){const a=angle+(j/20-.5)*(e.slot===0?2.42:.38);points.push(V(e.x+Math.sin(a)*e.range,.15,e.z+Math.cos(a)*e.range));}points.push(points[0]);const mesh=B.MeshBuilder.CreateLines('aim cone',{points},scene);mesh.color=new B.Color3(1,.65,.15);mesh.isPickable=false;effects.push({mesh,ttl:e.duration+.18,max:e.duration+.18,fixed:true});}else ring(e.x,e.z,e.range,gold,e.duration+.15);}
 if(e.type==='impact'){const a=match.get(e.id);if(a){const y=surfaceHeight(e.x,e.z,lanes,mode),hex=POWER_COLORS[a.name]||'#ffd063';if(a.name!=='Cherry'&&(e.slot===0||e.slot===3))powerFX.slash(a.name,e.x,y,e.z,Math.atan2(e.dx||0,e.dz||1),e.slot,Math.min(3.2,e.range||1.6));if(e.slot===2||e.slot===3||a.name==='Cherry')powerFX.pulse(hex,e.x,y,e.z,Math.min(3.5,e.range||1.8),.42);}if(v){v.skillSlot=e.slot;v.skillFX=.25;}if(e.id===p.id)playSound('skill');ring(e.x,e.z,e.range??1.8,e.id===p.id?glowGold:(match.get(e.id)?.team===p.team?glowBlue:glowRed),.28);for(let i=0;i<10;i++){const a=i*Math.PI/5,m=B.MeshBuilder.CreateSphere('nectar spark',{diameter:i%2?.10:.15,segments:8},scene);m.material=e.id===p.id?glowGold:match.get(e.id)?.team===p.team?glowBlue:glowRed;m.position=V(e.x,.25,e.z);m.isPickable=false;effects.push({mesh:m,ttl:.34,max:.34,vx:Math.sin(a)*4,vz:Math.cos(a)*4});}}
 if(e.type==='guard'&&v)ring(v.x,v.z,1.1,blue,.5);
 if(e.type==='level'&&e.id===p.id)announce('LEVEL '+e.level+' · Ability point earned');if(e.type==='rank'&&e.id===p.id)announce(SKILLS[e.slot].name+' · Rank '+e.rank);if(e.type==='sold'&&e.id===p.id)announce(e.name+' sold');if(e.type==='itemUsed'&&e.id===p.id)announce(e.name+' consumed');
 if(e.type==='death'&&e.id===p.id)announce('You have fallen');
 if(e.type==='respawn'&&e.id===p.id)announce('Returned to the Orchard');
 if(e.type==='purchase'&&e.id===p.id)announce(e.name+' purchased');
 if(e.type==='acidWarn'){ring(e.x,e.z,e.radius,glowRed,e.duration);const source=views.get(e.id);if(source){const points=[V(source.x,1.35,source.z),V((source.x+e.x)/2,1.7,(source.z+e.z)/2),V(e.x,.2,e.z)];const m=B.MeshBuilder.CreateLines('acid breath warning',{points},scene);m.color=new B.Color3(1,.18,.42);m.isPickable=false;effects.push({mesh:m,ttl:e.duration,max:e.duration,fixed:true});}}if(e.type==='acidPool')ring(e.x,e.z,e.radius,acidMat,.6);
 if(e.type==='heroKill'){const row=document.createElement('div');row.innerHTML='<span class="feedPortrait">'+portrait(e.killer)+'</span><span class="feedStrike">'+icon('blade')+'</span><span class="feedPortrait">'+portrait(e.victim)+'</span>';row.title=e.killer+' defeated '+e.victim;row.className=e.killerTeam===p.team?'friendlyKill':'hostileKill';$('killFeed').prepend(row);while($('killFeed').children.length>4)$('killFeed').lastElementChild.remove();setTimeout(()=>row.remove(),6500);}
 if(e.type==='bossSpawn')announce('DRAGONFRUIT DRAGON HAS AWAKENED');if(e.type==='bossSlain')announce((e.team===p.team?'YOUR TEAM':'ENEMY TEAM')+' CLAIMED THE DRAGON');
 if(e.type==='end'){if(shopOpen){shopOpen=false;$('shop').hidden=true;} $('result').hidden=false;$('resultTitle').textContent=e.winner===p.team?'VICTORY':'DEFEAT';}
}
let audio=null,muted=false,lastHit=-1;function unlockAudio(){if(!audio){const A=window.AudioContext||window.webkitAudioContext;if(A)audio=new A();}if(audio?.state==='suspended')audio.resume().catch(()=>{});}window.addEventListener('pointerdown',unlockAudio,{once:true});function playSound(kind){if(!audio||muted||audio.state!=='running')return;const now=audio.currentTime;if(kind==='hit'&&now-lastHit<.08)return;if(kind==='hit')lastHit=now;const o=audio.createOscillator(),gain=audio.createGain();o.type=kind==='hit'?'triangle':'sine';o.frequency.setValueAtTime(kind==='hit'?170:320,now);o.frequency.exponentialRampToValueAtTime(kind==='hit'?65:105,now+.13);gain.gain.setValueAtTime(.055,now);gain.gain.exponentialRampToValueAtTime(.001,now+.18);o.connect(gain).connect(audio.destination);o.start(now);o.stop(now+.2);}$('soundToggle').onclick=()=>{unlockAudio();muted=!muted;$('soundToggle').textContent=muted?'Sound off':'Sound on';};
let noticeUntil=0;function announce(t){$('notice').textContent=t;noticeUntil=match.time+3;}
let hovered=null,aimValid=false,aimClock=0;
function updateAim(pos){if(!pos)return;const hit=scene.pick(pos.x,pos.y,m=>m===ground);aimValid=!!hit?.hit;if(aimValid)aim=boundedPoint(hit.pickedPoint.x,hit.pickedPoint.z);
 const candidates=[];for(const u of match.units){if(u.hp<=0||u.team===p.team||match.protected(u))continue;const v=views.get(u.id);if(!v)continue;const h=v.customArt?.height??2.8,y=surfaceHeight(v.x,v.z,lanes,mode),foot=worldScreen(v.x,y,v.z),top=worldScreen(v.x,y+h,v.z),edge=worldScreen(v.x+u.radius,y+h*.45,v.z);if(!foot.ok||!top.ok)continue;const center=worldScreen(v.x,y+h*.45,v.z);candidates.push({id:u.id,kind:u.kind,x:(foot.x+top.x)*.5,y:(foot.y+top.y)*.5,rx:Math.max(12,Math.abs(edge.x-center.x)*1.25),ry:Math.max(12,Math.abs(foot.y-top.y)*.58)});}
 hovered=chooseTarget(candidates,pos.x,pos.y);pointer.style(attackMode?'attackMove':hovered!==null?'attack':'move');}
function command(type,extra={}){return match.order(p.id,{type,...extra});}
function moveOrder(attack,repeat=false){if(p.hp<=0||shopOpen||match.winner!==null)return;const enemy=hovered===null?null:match.get(hovered);let accepted=false;if(!repeat&&enemy&&enemy.hp>0&&!match.protected(enemy)){accepted=command('attack',{target:enemy.id});if(accepted)ring(enemy.x,enemy.z,enemy.radius+.25,red,.28);pointer.stop();}else if(aimValid&&(!repeat||!enemy)){accepted=command(attack?'attackMove':'move',aim);if(accepted&&!repeat)ring(aim.x,aim.z,.32,attack?red:blue,.28);}attackMode=false;pointer.style(hovered!==null?'attack':'move');}
const pointer=createPointer({canvas,onMove:updateAim,report:locked=>{$('pointerLock').textContent=locked?'Release cursor (Esc)':'Confine cursor';}});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{if(shopOpen||match.winner!==null||p.hp<=0)return;const pos=pointer.down(e);updateAim(pos);if(e.button===2||e.pointerType!=='mouse'||(e.button===0&&attackMode)){e.preventDefault();moveOrder(attackMode);}});
$('pointerLock').onclick=()=>{$('settings').open=false;input.focus();void pointer.toggle();};
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(9,Math.min(23,zoom+Math.sign(e.deltaY)*1.1));},{passive:false});
function cast(i){updateAim(pointer.point());const k=skillFor(p,i);if(!k.rank){announce(k.cap?'Learn '+k.name+' using + or Shift+'+k.key.toUpperCase():'Ultimate available at level 3');return;}if(p.skills[i]>0||p.hp<=0||p.mana<k.cost)return;command('cast',{slot:i,...aim});}
function rank(i){if(!command('rank',{slot:i}))announce('No available ability point or rank locked');}
const rankButtons=[],buttons=SKILLS.map((a,i)=>{const wrap=document.createElement('div');wrap.className='abilitySlot';const up=document.createElement('button');up.className='rankUp';up.textContent='+';up.title='Rank up · Shift+'+a.key.toUpperCase()+' · Ctrl in captured fullscreen';up.onclick=e=>{rank(i);if(e.detail)input.focus();};rankButtons.push(up);const b=document.createElement('button');b.className='ability';b.innerHTML='<span class="abilityArt">'+abilityIcon(p.name,i)+'</span><kbd>'+a.key.toUpperCase()+'</kbd><span class="abilityShade"></span><strong class="sr-only">'+a.name+'</strong><small></small><span class="rankPips"></span>';b.onclick=e=>{cast(i);if(e.detail)input.focus();};wrap.append(up,b);$('abilities').append(wrap);return b;});
let filter='All',shopSignature='',selectedItem='blade',shopCards=new Map(),ownedSignature='';
const shopTabs=$('shopTabs');
function toggleShop(){if(match.winner!==null)return;shopOpen=!shopOpen;$('shop').hidden=!shopOpen;if(shopOpen){pointer.release();input.suspend();shopSignature='';refreshShop();$('closeShop').focus({preventScroll:true});}else input.focus();}
for(const category of ['All','Counters','Attack','Defense','Ability','Mobility','Consumable']){const b=document.createElement('button');b.textContent=category;b.onclick=()=>{filter=category;shopSignature='';refreshShop();};shopTabs.append(b);}
function refreshShop(){
 const enemies=match.units.filter(u=>u.kind==='hero'&&u.team!==p.team),counters=counterItems(enemies),trade=match.canTrade(p),dead=p.hp<=0;
 const filtered=ITEMS.filter(i=>filter==='All'||i.category===filter||filter==='Counters'&&counters.some(c=>c.id===i.id)),signature=filter+'|'+filtered.map(i=>i.id).join(',');
 $('shopGold').textContent=Math.floor(p.gold)+' g';$('shopLocation').textContent=dead?'Respawning · forge open':trade?'Fruit Heart · forge open':'Return to Fruit Heart';$('shopLocation').classList.toggle('available',trade);
 for(const b of shopTabs.children)b.classList.toggle('selected',b.textContent===filter);
 if(signature!==shopSignature){shopSignature=signature;shopCards.clear();$('shopItems').replaceChildren();for(const item of filtered){
 const b=document.createElement('button');b.className='shopItem';b.innerHTML='<span class="shopArt">'+icon(item.id)+'</span><span class="shopItemName"></span><em></em>';b.querySelector('.shopItemName').textContent=item.name;b.onclick=()=>{selectedItem=item.id;refreshShop();};b.ondblclick=()=>{selectedItem=item.id;purchaseSelected();};$('shopItems').append(b);shopCards.set(item.id,b);
 }if(filtered.length&&!filtered.some(i=>i.id===selectedItem))selectedItem=filtered[0].id;}
 for(const [id,b] of shopCards){const q=purchaseQuote(p.items,id);b.querySelector('em').textContent=q.cost+' g';b.classList.toggle('selected',id===selectedItem);b.classList.toggle('unaffordable',!q.allowed||p.gold<q.cost);b.classList.toggle('counterItem',counters.some(c=>c.id===id));b.title=q.item.name+' · '+q.item.desc;}
 const item=itemById(selectedItem),q=item&&purchaseQuote(p.items,item.id);if(q){
 if($('inspectArt').dataset.item!==item.id){$('inspectArt').dataset.item=item.id;$('inspectArt').innerHTML=icon(item.id);}
 $('inspectName').textContent=item.name;$('inspectCategory').textContent=item.category;$('inspectDesc').textContent=item.desc;
 $('inspectResource').textContent=resourceItemText(p,item);$('inspectRecipe').textContent=item.recipe.length?'Components: '+item.recipe.map(id=>itemById(id).name).join(' + ')+(q.used.length?' · owned components credited':''):'';
 $('shopAdvice').textContent=counters.find(c=>c.id===item.id)?.reason||'';$('buySelected').textContent='Purchase · '+q.cost+' g';$('buySelected').disabled=!trade||!q.allowed||p.gold<q.cost;
 }else $('buySelected').disabled=true;
 const owned=p.items.join(',')+'|'+trade;if(owned!==ownedSignature){ownedSignature=owned;$('shopOwned').replaceChildren();for(const [slot,id] of p.items.entries()){const item=itemById(id),b=document.createElement('button');b.className='ownedItem';b.innerHTML=icon(id)+'<span>'+Math.floor(item.cost*.65)+' g</span>';b.title='Sell '+item.name;b.setAttribute('aria-label',b.title);b.disabled=!trade;b.onclick=()=>{if(command('sell',{slot}))refreshShop();};$('shopOwned').append(b);}}
}
function purchaseSelected(){const q=purchaseQuote(p.items,selectedItem);if(!q||!q.allowed||!match.canTrade(p)||p.gold<q.cost)return;if(command('buy',{item:selectedItem}))refreshShop();else announce('Purchase unavailable');}
$('buySelected').onclick=purchaseSelected;
const inventorySlots=Array.from({length:6},(_,slot)=>{const b=document.createElement('button');b.className='inventorySlot';b.innerHTML='<span class="slotArt"></span><kbd>'+(slot+1)+'</kbd>';b.onclick=e=>{command('useItem',{slot});if(e.detail)input.focus();};$('inventorySlots').append(b);return b;});
const input=installMatchInput({canvas,modal:()=>shopOpen,ended:()=>match.winner!==null,
 report:(status,lockedKeys)=>{$('keyboardStatus').textContent=status;$('keyboardStatus').classList.toggle('captured',lockedKeys);$('fullscreenButton').textContent=document.fullscreenElement?'Exit fullscreen':'F · Fullscreen';},
 reset:()=>{attackMode=false;pointer.release();pointer.style('move');$('scoreboard').hidden=true;},
 release:binding=>{if(binding.action==='scoreboard')$('scoreboard').hidden=true;if(binding.action==='cast')buttons[binding.slot]?.classList.remove('keyHeld');},
 dispatch(binding){switch(binding.action){
 case 'cast':buttons[binding.slot]?.classList.add('keyHeld');cast(binding.slot);break;
 case 'rank':rank(binding.slot);break;
 case 'item':command('useItem',{slot:binding.slot});break;
 case 'attackMove':attackMode=true;pointer.style('attackMove');break;
 case 'stop':command('stop');attackMode=false;pointer.style('move');break;
 case 'recall':command('recall');break;
 case 'shop':toggleShop();break;
 case 'camera':locked=!locked;focusPoint={x:p.x,z:p.z};break;
 case 'center':locked=true;break;
 case 'scoreboard':drawScoreboard();$('scoreboard').hidden=false;break;
 case 'cancel':pointer.release();attackMode=false;pointer.style('move');if(shopOpen)toggleShop();break;
 case 'fullscreen':void input.toggleFullscreen();break;
 }}});
$('fullscreenButton').onclick=()=>void input.toggleFullscreen();
$('focusMatch').onclick=()=>{$('settings').open=false;input.focus();};$('respawnShop').onclick=toggleShop;$('settings').addEventListener('toggle',()=>{if($('settings').open)input.suspend();});

$('restart').onclick=()=>location.reload();$('again').onclick=()=>location.reload();$('shopButton').onclick=toggleShop;$('shopQuick').onclick=toggleShop;$('closeShop').onclick=toggleShop;
const mini=$('minimap'),ctx=mini.getContext('2d');function drawMap(){const w=mini.width,h=mini.height,mx=x=>(x+25)/50*w,mz=z=>(z+19)/38*h;ctx.fillStyle='#243a38';ctx.fillRect(0,0,w,h);if(mode!=='duel'){ctx.strokeStyle='#459baf';ctx.lineWidth=w*4.3/50;ctx.beginPath();for(let z=-19;z<=19;z++){const x=mx(riverX(z));if(z===-19)ctx.moveTo(x,mz(z));else ctx.lineTo(x,mz(z));}ctx.stroke();}ctx.strokeStyle='#a49573';ctx.lineWidth=w*3.9/50;for(const l of lanes){ctx.beginPath();for(let x=-24;x<=24;x++){if(x===-24)ctx.moveTo(mx(x),mz(laneZ(l,x)));else ctx.lineTo(mx(x),mz(laneZ(l,x)));}ctx.stroke();}ctx.fillStyle='#45613c';for(const o of match.obstacles){ctx.beginPath();ctx.arc(mx(o.x),mz(o.z),3,0,Math.PI*2);ctx.fill();}for(const c of match.camps||[]){ctx.strokeStyle=c.alive?'#f1c78c':'#817966';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(mx(c.x),mz(c.z),5,0,Math.PI*2);ctx.stroke();}for(const u of match.units){if(u.hp<=0)continue;ctx.fillStyle=u.kind==='wild'?'#b98cd8':u.team===2?'#e4b84f':u.team?'#e4776f':'#72c6e4';const size=u.kind==='hero'?4:u.kind==='minion'||u.kind==='summon'?1.6:u.kind==='wild'?2:5;ctx.beginPath();ctx.arc(mx(u.x),mz(u.z),size,0,Math.PI*2);ctx.fill();if(u===p){ctx.strokeStyle='#fff1b4';ctx.lineWidth=2;ctx.stroke();}}ctx.strokeStyle='#f5df9b';ctx.lineWidth=1;ctx.strokeRect(mx(camera.position.x)-w*.12,mz(camera.position.z+camera.position.y)-h*.16,w*.24,h*.32);}
mini.addEventListener('pointerdown',e=>{if(shopOpen||match.winner!==null)return;e.preventDefault();input.focus();const r=mini.getBoundingClientRect(),point={x:(e.clientX-r.left)/r.width*50-25,z:(e.clientY-r.top)/r.height*38-19};if(e.button===2)command('move',point);else{locked=false;focusPoint=point;}});mini.addEventListener('contextmenu',e=>e.preventDefault());
$('heroTitle').textContent=p.name;$('portrait').innerHTML=portrait(p.name);attachPortrait($('portrait'),p.name);$('portrait').title=championTitle(p.name);$('shopQuick').innerHTML=icon('bag')+'<span>Shop</span><kbd>P</kbd>';$('goldIcon').innerHTML=icon('coin');$('settingsIcon').innerHTML=icon('gear');$('heroTitle').title=MATCHUPS[p.name].strength+' | Weakness: '+MATCHUPS[p.name].weakness;$('qualitySelect').value=qualityName;$('qualitySelect').onchange=e=>{const q=new URLSearchParams(location.search);q.set('quality',e.target.value);location.search=q.toString();};$('heroSelect').value=p.name;$('heroSelect').onchange=e=>{const params=new URLSearchParams(location.search);params.set('hero',e.target.value);location.search=params.toString();};assetStatus();
if(trial){const missing=['mango','pear','grape','cherry','strawberry'].filter(k=>!production.entries.has(k));if(missing.length)announce('Art trial: '+(5-missing.length)+'/5 human champions loaded · see Settings');}
$('roomCode').value=new URLSearchParams(location.search).get('room')||'orchard';$('joinRoom').onclick=()=>{const q=new URLSearchParams(location.search);q.set('mode','online');q.set('room',$('roomCode').value.trim()||'orchard');q.set('hero',$('heroSelect').value);location.search=q.toString();};if(mode==='online')$('heroSelect').disabled=true;$('modeSelect').value=mode;$('modeSelect').onchange=e=>{const params=new URLSearchParams(location.search);params.set('mode',e.target.value);params.set('room',$('roomCode').value.trim()||'orchard');location.search=params.toString();};
function drawScoreboard(){const el=$('scoreRows');el.replaceChildren();for(const team of [0,1])for(const h of match.units.filter(u=>u.kind==='hero'&&u.team===team)){const tr=document.createElement('tr');tr.className=team===p.team?'friendlyKill':'hostileKill';for(const value of [h.name+(h===p?' (YOU)':''),h.human?'PLAYER':'BOT',h.level,(h.kills||0)+'/'+(h.deaths||0)+'/'+(h.assists||0),h.cs,Math.floor(h.gold)]){const td=document.createElement('td');td.textContent=value;tr.append(td);}el.append(tr);}}
let inputEnded=false;
function hud(){if(match.winner!==null&&!inputEnded){inputEnded=true;input.suspend();}const rp=resourceFor(p);$('resourceName').textContent=rp.name;$('resourceName').title=rp.passive;$('passiveInfo').textContent=rp.passive;$('mana').style.background=rp.color;if(!$('scoreboard').hidden)drawScoreboard();const t=Math.floor(match.time);$('regionName').textContent=regionAt(p.x,p.z,mode);$('riverStatus').textContent=environment.status()+' · '+lightStatus;$('campStatus').textContent=mode==='duel'?'':(match.camps||[]).filter(c=>c.alive).length+'/4 WILD CAMPS · '+(p.jungle||0)+' JUNGLE KILLS';$('rigStatus').textContent=Array.from(views.values()).filter(v=>v.customArt).length+' ARTICULATED ACTORS';$('fps').textContent=Math.round(engine.getFps())+' FPS · '+qualityName.toUpperCase();$('teamStatus').textContent=match.online?'ROOM '+match.roomCode+' · '+match.humans+'/10 HUMAN · '+match.connection:mode==='team'?'5v5 · BOT MATCH':'LOCAL TRAINING';$('objective').textContent=mode==='duel'?'DUEL / ONE LANE':match.boss&&match.boss.hp>0?'DRAGON ALIVE • '+Math.ceil(match.boss.hp)+' HP':'DRAGON IN '+Math.max(0,Math.ceil(match.bossAt-match.time))+'s';$('score').textContent=match.kills[0]+' : '+match.kills[1];$('matchClock').textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0');$('stats').textContent=(p.kills||0)+' / '+(p.deaths||0)+' / '+(p.assists||0)+' · '+p.cs+' CS';$('levelBadge').textContent=p.level;$('goldAmount').textContent=Math.floor(p.gold);$('portrait').classList.toggle('dead',p.hp<=0);if(p.hp<=0&&pointer.isLocked())pointer.release();$('respawnPanel').hidden=p.hp>0;$('respawnTime').textContent=Math.max(0,Math.ceil(p.respawn));$('health').style.width=(100*p.hp/p.maxHp)+'%';$('mana').style.width=(100*p.mana/p.maxMana)+'%';$('hpText').textContent=Math.ceil(p.hp)+' / '+Math.round(p.maxHp);$('manaText').textContent=Math.floor(p.mana)+' / '+Math.round(p.maxMana);$('xp').style.width=(100*Math.min(1,p.xp/match.xpNeeded(p)))+'%';$('inventory').textContent=p.skillPoints?p.skillPoints+' skill '+(p.skillPoints===1?'point':'points'):'';$('buffs').textContent=[p.grapeBuff>0?'Grape fury '+Math.ceil(p.grapeBuff)+'s':'',p.strawberryBuff>0?'Berry vitality '+Math.ceil(p.strawberryBuff)+'s':'',p.blueberryBuff>0?'Blue energy '+Math.ceil(p.blueberryBuff)+'s':'',p.potion>0?'Nectar '+Math.ceil(p.potion)+'s':'',p.wounded>0?'Wounded '+Math.ceil(p.wounded)+'s':'',p.resourceLock>0&&rp.delay?'Recovering '+p.resourceLock.toFixed(1)+'s':'',p.markUntil>0?'Thorn mark '+Math.ceil(p.markUntil)+'s':''].filter(Boolean).join(' · ');for(let j=0;j<6;j++){const b=inventorySlots[j],item=itemById(p.items[j]);const id=item?.id||'';if(b.dataset.item!==id){b.dataset.item=id;b.querySelector('.slotArt').innerHTML=item?icon(id):'';}b.classList.toggle('filled',!!item);b.classList.toggle('usable',!!item?.consumable&&p.potionCD<=0&&p.hp>0);b.title=item?item.name+' · '+item.desc:'Empty slot';b.setAttribute('aria-label',b.title);b.disabled=!item?.consumable||p.potionCD>0||p.hp<=0;}if(shopOpen)refreshShop();$('state').textContent=p.hp<=0?'':p.recall>0?'RECALL '+p.recall.toFixed(1)+'s':p.guard>0?'GUARDED':p.empower>0?'ASCENDED':p.blessing>0?'DRAGON BLESSING '+Math.ceil(p.blessing)+'s':'';
 for(let i=0;i<4;i++){const b=buttons[i],k=skillFor(p,i),cd=p.skills[i];b.querySelector('strong').textContent=k.name;b.querySelector('small').textContent=!k.rank?'—':cd>0?(cd>=10?Math.ceil(cd):cd.toFixed(1)):k.cost;b.style.setProperty('--cooldown',Math.min(100,100*cd/Math.max(.01,k.cd))+'%');b.classList.toggle('onCooldown',cd>0);b.classList.toggle('unlearned',!k.rank);b.querySelector('.rankPips').textContent='●'.repeat(k.rank)+'○'.repeat((i===3?3:5)-k.rank);b.title=k.name+' · Rank '+k.rank+' · '+(k.desc?k.desc+' · ':'')+skillDescription(k,i)+' · '+k.cd+'s cooldown'+(i!==1&&k.style!=='summon'?' · '+damageType(p,i)+' damage':'');b.disabled=!k.rank||cd>0||p.hp<=0||p.mana<k.cost||match.winner!==null;rankButtons[i].disabled=!canRank(p,i)||p.hp<=0;rankButtons[i].classList.toggle('ready',!rankButtons[i].disabled);rankButtons[i].hidden=rankButtons[i].disabled;b.setAttribute('aria-label',b.title);}

 if(match.time>noticeUntil&&match.winner===null)$('notice').textContent='';
}
await stage(84,'Preparing match','Instantiating starting champions and structures');
for(const u of match.units){if(u.hp<=0)continue;const v=makeView(u);v.root.position.set(u.x,surfaceHeight(u.x,u.z,lanes,mode),u.z);v.customArt?.tick(0,false,u,v);}
camera.position.set(focusPoint.x,zoom,focusPoint.z-zoom);camera.setTarget(V(focusPoint.x,0,focusPoint.z));
await stage(92,'Compiling graphics','Waiting for textures, materials and the first rendered frame');
await awaitReady(scene);scene.render();await awaitReady(scene);
await finishBoot();
engine.runRenderLoop(()=>{const dt=Math.min(.1,engine.getDeltaTime()/1000);accum+=dt;while(accum>=1/RULES.hz){match.step();accum-=1/RULES.hz;}for(const e of match.drain())event(e);
 const ids=new Set(match.units.map(u=>u.id));for(const [id,v] of views)if(!ids.has(id)){v.customArt?.dispose?.();v.root.dispose();v.label.remove();views.delete(id);}
 for(const u of match.units){const v=views.get(u.id)||makeView(u);v.root.setEnabled(u.hp>0);v.label.hidden=u.hp<=0;if(u.hp<=0){v.x=u.x;v.z=u.z;continue;}const blend=1-Math.exp(-22*dt);if(Math.hypot(v.x-u.x,v.z-u.z)>5){v.x=u.x;v.z=u.z;}else{v.x+=(u.x-v.x)*blend;v.z+=(u.z-v.z)*blend;}v.root.position.set(v.x,surfaceHeight(v.x,v.z,lanes,mode),v.z);if(v.structureGem)v.structureGem.rotation.y=match.time*.35;v.root.rotation.y+=Math.atan2(Math.sin(u.facing-v.root.rotation.y),Math.cos(u.facing-v.root.rotation.y))*blend;if(v.customArt)v.customArt.tick(dt,Math.hypot(v.x-u.x,v.z-u.z)>.012||!!u.goal&&!u.wind,u,v);v.attack=Math.max(0,v.attack-dt);v.hit=Math.max(0,v.hit-dt);v.skillFX=Math.max(0,(v.skillFX||0)-dt);v.title.textContent=u.kind==='summon'?'':u.kind==='wild'?'':u.kind==='boss'?u.name:u.kind==='hero'?String(u.level):u.kind==='core'&&match.protected(u)?'PROTECTED':'';v.fill.style.width=(100*u.hp/u.maxHp)+'%';}
 const liveHazards=new Set(match.hazards.map(h=>h.id));for(const [id,m] of hazardViews)if(!liveHazards.has(id)){m.dispose();hazardViews.delete(id);}for(const h of match.hazards)if(!hazardViews.has(h.id)){const m=B.MeshBuilder.CreateDisc('acid pool',{radius:h.radius,tessellation:40},scene);m.rotation.x=Math.PI/2;m.position=V(h.x,.14,h.z);m.material=acidMat;m.isPickable=false;hazardViews.set(h.id,m);}
 const activeShots=new Set(match.projectiles.map(q=>q.id));for(const [id,m] of projectileViews)if(!activeShots.has(id)){m.dispose();projectileViews.delete(id);}for(const q of match.projectiles){let m=projectileViews.get(q.id);if(!m){m=powerFX.projectile(q.source);projectileViews.set(q.id,m);}m.tick(q,dt);}
 const focus=views.get(p.id);const fx=locked?(focus?.x??p.x):focusPoint.x,fz=locked?(focus?.z??p.z):focusPoint.z;const blend=1-Math.exp(-7*dt);camera.position.x+=(fx-camera.position.x)*blend;camera.position.y+=(zoom-camera.position.y)*blend;camera.position.z+=(fz-zoom-camera.position.z)*blend;camera.setTarget(V(camera.position.x,0,camera.position.z+camera.position.y));
 environment.tick(match.time);contact.tick(match.units,views);juiceFX.tick(dt);powerFX.tick(dt);scene.render();aimClock+=dt;if(aimClock>=POINTER_RULES.aimInterval){aimClock=0;if(!shopOpen&&p.hp>0)updateAim(pointer.point());}pointer.tick(dt,aim,()=>moveOrder(false,true));
 for(const u of match.units){const v=views.get(u.id);if(u.hp<=0)continue;const h=v.customArt?v.customArt.height+.15:u.kind==='core'?2.8:3.2;const q=worldScreen(v.x,h+surfaceHeight(v.x,v.z,lanes,mode),v.z);v.label.hidden=!q.ok;v.label.style.transform='translate('+q.x+'px,'+q.y+'px) translate(-50%,-100%)';}
 for(let i=effects.length-1;i>=0;i--){const e=effects[i];e.ttl-=dt;if(e.ttl<=0){e.mesh?.dispose();e.el?.remove();effects.splice(i,1);continue;}if(e.mesh&&e.vx!==undefined){e.mesh.position.x+=e.vx*dt;e.mesh.position.z+=e.vz*dt;e.mesh.position.y+=dt*1.4;}if(e.mesh&&!e.fixed)e.mesh.scaling.setAll(1+(1-e.ttl/e.max)*.16);if(e.el){const q=worldScreen(e.x,1.8+(1-e.ttl/e.max),e.z);e.el.style.transform='translate('+q.x+'px,'+q.y+'px)';e.el.style.opacity=e.ttl/e.max;}}
 lastHUD+=dt;if(lastHUD>.1){hud();drawMap();lastHUD=0;}
});window.addEventListener('resize',()=>engine.resize());input.focus();hud();
