import {validReviewEntry,MOTION_ROLES,suggestRoles} from './mango-review-contract.js';
const $=id=>document.getElementById(id),B=window.BABYLON;
async function main(){
 const response=await fetch('/art/renaissance/mango/manifest.json',{cache:'no-store'});
 if(response.status===404){$('status').textContent='Download and convert the selected warrior, then run the Mango intake command. No legacy fallback.';return;}
 if(!response.ok)throw Error('Cannot read candidate manifest');
 const e=await response.json();if(!validReviewEntry(e))throw Error('Invalid review manifest');
 if(!B)throw Error('Babylon unavailable');
 if(B.MeshoptCompression)B.MeshoptCompression.Configuration.decoder={url:'/vendor/meshopt_decoder.js'};
 const canvas=$('preview'),engine=new B.Engine(canvas,true,{stencil:true}),scene=new B.Scene(engine);
 scene.clearColor=new B.Color4(.035,.065,.08,1);
 const V=(x,y,z)=>new B.Vector3(x,y,z),camera=new B.ArcRotateCamera('review',Math.PI/2,1.32,6,V(0,1.15,0),scene);
 camera.attachControl(canvas,true);camera.lowerRadiusLimit=.8;camera.upperRadiusLimit=12;
 const fill=new B.HemisphericLight('fill',V(0,1,0),scene);fill.intensity=.85;
 const key=new B.DirectionalLight('warm key',V(-.5,-1,-.5),scene);key.intensity=2.1;key.diffuse=new B.Color3(1,.93,.8);
 const rim=new B.DirectionalLight('cool rim',V(.6,-.3,.6),scene);rim.intensity=1.2;rim.diffuse=new B.Color3(.65,.82,1);
 scene.imageProcessingConfiguration.toneMappingEnabled=true;scene.imageProcessingConfiguration.toneMappingType=B.ImageProcessingConfiguration.TONEMAPPING_ACES;
 const c=await B.SceneLoader.LoadAssetContainerAsync('/art/renaissance/mango/',e.file,scene);
 if(!c.meshes.some(m=>m.getTotalVertices()>0)||!c.skeletons.length)throw Error('Candidate geometry or rig did not decode');
 c.addAllToScene();for(const g of c.animationGroups)g.stop();
 const root=new B.TransformNode('review fit',scene);for(const n of c.rootNodes)n.parent=root;
 const lo=V(Infinity,Infinity,Infinity),hi=V(-Infinity,-Infinity,-Infinity);
 const meshes=c.meshes.filter(m=>m.getTotalVertices()>0);
 for(const m of meshes){m.computeWorldMatrix(true);const b=m.getBoundingInfo().boundingBox;lo.minimizeInPlace(b.minimumWorld);hi.maximizeInPlace(b.maximumWorld);}
 const span=hi.y-lo.y;if(!Number.isFinite(span)||span<=.001)throw Error('Invalid source bounds');
 const s=2.48/span;root.scaling.setAll(s);root.position.set(-(lo.x+hi.x)*s/2,-lo.y*s,-(lo.z+hi.z)*s/2);
 const floor=B.MeshBuilder.CreateGround('inspection floor',{width:12,height:12},scene);const ground=new B.StandardMaterial('floor',scene);ground.diffuseColor=new B.Color3(.12,.17,.18);floor.material=ground;
 const groups=c.animationGroups.filter(g=>g.targetedAnimations.length);if(!groups.length)throw Error('No native animation groups decoded');
 let active=null,wire=false,paused=false;
 const speed=()=>Number($('speed').value);
 function choose(index){active?.stop();active=groups[index];if(!active)return;active.start(true,speed());paused=false;$('frame').value=0;}
 groups.forEach((g,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=g.name||'Unnamed '+i;$('clip').append(o);});
 $('clip').onchange=()=>choose(Number($('clip').value));
 $('play').onclick=()=>{active?.play(true);paused=false;};
 $('pause').onclick=()=>{active?.pause();paused=true;};
 $('reset').onclick=()=>choose(Number($('clip').value));
 $('speed').onchange=()=>{if(active)active.speedRatio=speed();};
 $('frame').oninput=()=>{if(!active)return;active.pause();paused=true;active.goToFrame(active.from+(active.to-active.from)*Number($('frame').value)/1000);};
 $('front').onclick=()=>{camera.alpha=Math.PI/2;camera.beta=1.32;};
 $('back').onclick=()=>{camera.alpha=-Math.PI/2;camera.beta=1.32;};
 $('detail').onclick=()=>{camera.target=V(0,2.05,0);camera.radius=2.1;};
 $('full').onclick=()=>{camera.target=V(0,1.15,0);camera.radius=6;};
 $('wire').onclick=()=>{wire=!wire;for(const m of c.materials)m.wireframe=wire;};
 for(const id of ['clip','play','pause','reset','frame'])$(id).disabled=false;
 const rows=[['Triangles',e.stats.triangles.toLocaleString()],['Textures',String(e.stats.textures)],['Skins',String(e.stats.skins)],['Native clips',String(groups.length)],['Source',e.source],['License record',e.license]];
 for(const [k,v] of rows){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=v;$('stats').append(dt,dd);}
 const roles=suggestRoles(groups.map(g=>g.name));for(const role of MOTION_ROLES){const li=document.createElement('li');li.textContent=role+': '+(roles[role]||'missing');$('coverage').append(li);}
 choose(0);await scene.whenReadyAsync();$('empty').hidden=true;$('status').textContent='Candidate decoded. Visual and licensing approval still required.';
 engine.runRenderLoop(()=>{if(active&&!paused&&active.to>active.from){const a=active.animatables?.[0];if(a&&Number.isFinite(a.masterFrame))$('frame').value=Math.round(1000*(a.masterFrame-active.from)/(active.to-active.from));}scene.render();});
 window.addEventListener('resize',()=>engine.resize());
}
main().catch(e=>{$('status').textContent='Review blocked: '+e.message;console.error(e);});
