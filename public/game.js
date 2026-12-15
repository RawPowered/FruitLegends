const B=window.BABYLON, canvas=document.querySelector('#game');
const engine=new B.Engine(canvas,true,{stencil:true});
const scene=new B.Scene(engine); scene.clearColor=new B.Color4(.15,.24,.19,1);
const V=(x,y,z)=>new B.Vector3(x,y,z);
const camera=new B.FreeCamera('camera',V(0,22,-22),scene); camera.setTarget(V(0,0,0)); camera.fov=.75; camera.minZ=.1;
const hemi=new B.HemisphericLight('sky',V(0,1,0),scene);hemi.intensity=.75;
const sun=new B.DirectionalLight('sun',V(-.6,-1,.45),scene);sun.position=V(12,20,-10);sun.intensity=1.8;
const shadows=new B.ShadowGenerator(1024,sun);shadows.useBlurExponentialShadowMap=true;shadows.blurKernel=16;
const mat=(name,color,metal=0,rough=.7)=>{const m=new B.PBRMaterial(name,scene);m.albedoColor=B.Color3.FromHexString(color);m.metallic=metal;m.roughness=rough;return m};
const grass=mat('grass','#44613a'), stone=mat('stone','#9c967b'), gold=mat('gold','#c79a4c',.65,.32),steel=mat('steel','#697077',.7,.35),leaf=mat('leaf','#557a23'),wood=mat('wood','#63462d'),black=mat('eyes','#16191b',0,.16),red=mat('red','#b73532'),blue=mat('blue','#3a96c2'),mango=mat('mango','#e7a027',0,.32),pear=mat('pear','#b6bd38',0,.5);
const box=(n,w,h,d,m,x,y,z,parent)=>{const o=B.MeshBuilder.CreateBox(n,{width:w,height:h,depth:d},scene);o.parent=parent||null;o.position=V(x,y,z);o.material=m;o.isPickable=false;shadows.addShadowCaster(o);return o};
const ball=(n,sx,sy,sz,m,x,y,z,parent)=>{const o=B.MeshBuilder.CreateSphere(n,{diameter:1,segments:16},scene);o.parent=parent||null;o.scaling=V(sx,sy,sz);o.position=V(x,y,z);o.material=m;o.isPickable=false;shadows.addShadowCaster(o);return o};
const ground=B.MeshBuilder.CreateGround('ground',{width:50,height:38},scene);ground.material=grass;ground.receiveShadows=true;
for(let i=-24;i<25;i+=2){const p=box('paving',1.96,.12,4.8,stone,i,.04,0);p.receiveShadows=true}
for(let i=0;i<44;i++){let x=(i*13%47)-23,z=(i*17%15)+5;z*=i%2?1:-1;box('trunk',.36,1.9,.36,wood,x,.95,z);ball('canopy',2.5,2.8,2.5,leaf,x,2.4,z)}
let units=[],time=0,wave=0,ended=false,kills=0,guard=0,aim=V(0,0,0),target=null;
function hero(name,team,x,z,heavy=false){const root=new B.TransformNode(name,scene);root.position=V(x,0,z);const s=heavy?1.25:1;
 const body=ball(name+' body',1.2*s,1.35*s,1*s,heavy?pear:mango,0,1.15*s,0,root);
 for(const a of [-1,1]){ball('eye',.23*s,.29*s,.13,black,a*.23*s,1.39*s,.46*s,root);box('boot',.33*s,.32*s,.55*s,steel,a*.32*s,.18,.09,root);ball('arm',.35*s,.6*s,.38*s,steel,a*.66*s,.78*s,0,root)}
 box('belt',1.04*s,.19*s,.87*s,steel,0,.68*s,0,root);box('stem',.13,.37,.13,wood,0,1.98*s,0,root);let l=ball('leaf',.74,.12,.32,leaf,.28,2.05*s,0,root);l.rotation.z=-.3;
 box('weapon',.18,heavy?1.15:1.4,.15,gold,-.78*s,1.0*s,.35,root);if(heavy)box('mace',.54,.44,.54,steel,-.78*s,1.65*s,.35,root);
 box('shield',.56*s,.76*s,.16,team===0?blue:red,.69*s,.92*s,.42,root);
 let ring=B.MeshBuilder.CreateTorus('team ring',{diameter:1.6*s,thickness:.055,tessellation:32},scene);ring.parent=root;ring.position.y=.05;ring.material=team===0?blue:red;ring.isPickable=false;
 const u={root,body,team,hp:heavy?260:210,max:heavy?260:210,speed:heavy?2.6:4.5,damage:heavy?18:22,cd:0,kind:'hero',goal:root.position.clone()};units.push(u);return u}
function structure(team,x,core){const root=new B.TransformNode(core?'core':'tower',scene);root.position=V(x,0,0);box('plinth',2,.4,2,stone,0,.2,0,root);box('column',1.2,core?1.3:2.8,1.2,steel,0,core?.9:1.7,0,root);ball('crystal',core?1.7:1,core?2.1:1.3,1,team===0?blue:red,0,core?2:3.2,0,root);const u={root,team,hp:core?600:240,max:core?600:240,kind:core?'core':'tower',damage:20,cd:0,speed:0};units.push(u);return u}
function minion(team,x,z){const root=new B.TransformNode('minion',scene);root.position=V(x,0,z);ball('fruit',.7,.8,.7,team===0?blue:red,0,.42,0,root);box('stem',.1,.22,.1,wood,0,.9,0,root);units.push({root,team,hp:65,max:65,kind:'minion',speed:2,damage:9,cd:0,goal:V(team===0?22:-22,0,z)});}
const player=hero('Mango',0,-9,0);hero('Pear',1,9,0,true);structure(0,-21,true);structure(0,-13,false);structure(1,13,false);structure(1,21,true);
const pos=u=>u.root.position;const dist=(a,b)=>B.Vector3.Distance(a,b);
function hit(u,dmg,by){if(u.hp<=0)return;u.hp=Math.max(0,u.hp-(u===player&&guard>0?dmg*.35:dmg));if(u.hp===0){u.root.setEnabled(false);if(u.kind==='core'){ended=true;document.querySelector('#notice').textContent=u.team===1?'VICTORY — Enemy Fruit Heart destroyed':'DEFEAT — Your Fruit Heart has fallen'}else if(u.kind==='hero'){if(u.team===1)kills++;u.respawn=7}}}
function closest(u,r){let best=null;for(const e of units)if(e.team!==u.team&&e.hp>0&&dist(pos(u),pos(e))<r){best=e;r=dist(pos(u),pos(e))}return best}
function move(u,g,dt){const d=g.subtract(pos(u));d.y=0;const len=d.length();if(len>.12){u.root.rotation.y=Math.atan2(d.x,d.z);u.root.position.addInPlace(d.scale(Math.min(len,u.speed*dt)/len));u.root.position.x=Math.max(-23,Math.min(23,pos(u).x));u.root.position.z=Math.max(-15,Math.min(15,pos(u).z));if(u.body)u.body.position.y=(u===player?1.15:1.4375)+Math.sin(time*12)*.035}}
function swing(u,e,range){if(e&&u.cd<=0&&dist(pos(u),pos(e))<=range){hit(e,u.damage,u);u.cd=u.kind==='tower'?1.2:.75;}}
const abilities=[{key:'q',name:'Cleave',cool:3,left:0},{key:'w',name:'Guard',cool:8,left:0},{key:'e',name:'Charge',cool:6,left:0},{key:'r',name:'Ascension',cool:16,left:0}];
function cast(i){const a=abilities[i];if(ended||player.hp<=0||a.left>0)return;a.left=a.cool;if(i===1){guard=3;return}if(i===2){const d=aim.subtract(pos(player));d.y=0;if(d.length()>.01)player.root.position.addInPlace(d.normalize().scale(Math.min(4,dist(aim,pos(player)))));player.root.position.x=Math.max(-23,Math.min(23,pos(player).x));player.root.position.z=Math.max(-15,Math.min(15,pos(player).z));player.goal=pos(player).clone()}const radius=i===3?4:i===2?2:2.4;for(const e of units)if(e.team===1&&e.hp>0&&dist(pos(e),pos(player))<radius)hit(e,i===3?80:42,player);const ring=B.MeshBuilder.CreateTorus('cast',{diameter:radius*2,thickness:.12,tessellation:48},scene);ring.position=pos(player).add(V(0,.15,0));ring.material=gold;ring.isPickable=false;setTimeout(()=>ring.dispose(),220)}
const panel=document.querySelector('#abilities');abilities.forEach((a,i)=>{a.button=document.createElement('button');a.button.onclick=()=>cast(i);panel.append(a.button)});
function pointer(){const p=scene.pick(scene.pointerX,scene.pointerY,m=>m===ground);if(p.hit)aim=p.pickedPoint.clone()}
canvas.addEventListener('pointermove',pointer);canvas.addEventListener('contextmenu',e=>e.preventDefault());canvas.addEventListener('pointerdown',e=>{if(e.button!==2&&e.pointerType==='mouse')return;pointer();target=units.find(u=>u.team===1&&u.hp>0&&dist(pos(u),aim)<1.6)||null;player.goal=aim.clone()});
window.addEventListener('keydown',e=>{let i=abilities.findIndex(a=>a.key===e.key.toLowerCase());if(i>=0&&!e.repeat)cast(i)});document.querySelector('#restart').onclick=()=>location.reload();
let accum=0;function step(dt){if(ended)return;time+=dt;guard=Math.max(0,guard-dt);for(const a of abilities)a.left=Math.max(0,a.left-dt);wave-=dt;if(wave<=0){wave=12;for(let i=0;i<3;i++){minion(0,-19,(i-1)*.9);minion(1,19,(i-1)*.9)}}
 for(const u of units){u.cd=Math.max(0,u.cd-dt);if(u.hp<=0){if(u.respawn!==undefined){u.respawn-=dt;if(u.respawn<=0){u.hp=u.max;u.root.position=V(u.team===0?-19:19,0,0);u.goal=pos(u).clone();u.root.setEnabled(true);delete u.respawn;if(u===player)target=null}}continue}
 if(u.kind==='tower'||u.kind==='core'){if(u.kind==='tower')swing(u,closest(u,5),5);continue}
 if(u===player){if(target&&target.hp>0){if(dist(pos(u),pos(target))>1.6)move(u,pos(target),dt);else swing(u,target,1.8)}else move(u,u.goal,dt);continue}
 const enemy=closest(u,u.kind==='hero'?12:4);if(enemy){if(dist(pos(u),pos(enemy))>1.6)move(u,pos(enemy),dt);else swing(u,enemy,1.8)}else move(u,u.kind==='hero'?V(-19,0,0):u.goal,dt)
 }for(let i=units.length-1;i>=0;i--)if(units[i].kind==='minion'&&units[i].hp<=0){units[i].root.dispose();units.splice(i,1)}}
engine.runRenderLoop(()=>{accum+=Math.min(engine.getDeltaTime()/1000,.1);while(accum>=1/30){step(1/30);accum-=1/30}const p=pos(player);camera.position.x+=(p.x-camera.position.x)*.08;camera.position.z+=(p.z-20-camera.position.z)*.08;camera.setTarget(V(camera.position.x,0,camera.position.z+20));document.querySelector('#health').style.width=(220*player.hp/player.max)+'px';document.querySelector('#stats').textContent=Math.ceil(player.hp)+' / '+player.max+' HP'+(guard>0?' • GUARD':'');document.querySelector('#score').textContent='KILLS '+kills+'  /  '+Math.floor(time)+'s';for(const a of abilities){a.button.textContent=a.key.toUpperCase()+' '+a.name+(a.left>0?' '+Math.ceil(a.left):'');a.button.disabled=a.left>0||player.hp<=0||ended}scene.render()});window.addEventListener('resize',()=>engine.resize());
