import {createMangoFX} from './mango-combat-fx.js';
// Presentation only: visual identities, slash ribbons and fruit ammunition.
export const POWER_COLORS=Object.freeze({Mango:'#ffc34e',Pear:'#b9e659',Grape:'#a16df4',Cherry:'#ff5273',Strawberry:'#ff6190',dragon:'#f77ed2',pineapple:'#ffd05a',orange:'#ff993c',blueberry:'#85baff'});
export const FX_BUDGET=Object.freeze({low:18,high:36,ultra:56});
export function ammoKind(source){if(source.kind==='tower')return 'pineapple';if(source.kind==='core')return 'orange';if(source.kind==='boss')return 'dragon';if(source.name==='Cherry'||source.siege)return 'cherry';if(source.fruit==='blueberry'||source.kind==='minion')return 'blueberry';return 'grape';}
export function ammoHeight(source){return source.kind==='tower'?2.65:source.kind==='core'?1.95:source.kind==='boss'?1.85:(source.name==='Cherry'||source.siege)?.72:.85;}
export function slashProfile(name,slot=-1){const heavy=name==='Pear',quick=name==='Strawberry';return {color:POWER_COLORS[name]||'#d6f0ab',arc:slot===3?Math.PI*2:heavy?2.8:quick?2.15:2.45,radius:heavy?1.72:quick?1.45:1.65,width:heavy?.48:quick?.28:.38,life:heavy?.39:quick?.24:.31};}
export function slashGeometry(radius,arc,width,segments=32){const positions=[],indices=[],colors=[];for(let i=0;i<=segments;i++){const t=i/segments,a=(t-.5)*arc,fade=Math.sin(Math.PI*t)**.65;for(const side of [0,1]){const r=radius-(side?width*(.25+.75*fade):0);positions.push(Math.sin(a)*r,.06+.25*Math.sin(t*Math.PI),Math.cos(a)*r);colors.push(1,1,1,side?fade*.15:fade);}if(i){const k=i*2;indices.push(k-2,k,k-1,k-1,k,k+1);}}return {positions,indices,colors};}
export function createFruitCombatArt(B,scene,qualityName){
 const limit=FX_BUDGET[qualityName]||36,live=[],materials=new Map(),V=(x,y,z)=>new B.Vector3(x,y,z);
 function material(hex,glow=false){const key=hex+'|'+glow;if(!materials.has(key)){const c=B.Color3.FromHexString(hex),m=new B.StandardMaterial('fruit power '+key,scene);m.diffuseColor=c;m.emissiveColor=c.scale(glow?.85:.20);m.specularColor=new B.Color3(.8,.7,.45);m.specularPower=48;m.backFaceCulling=false;if(glow){m.disableLighting=true;m.alpha=.92;}materials.set(key,m);}return materials.get(key);}
 function add(mesh,life,update){while(live.length>=limit)live.shift().mesh.dispose();live.push({mesh,life,max:life,update});}
 const mango=createMangoFX(B,scene,qualityName,material,add);
 function slash(name,x,y,z,facing,slot=-1,radius){if(name==='Mango'){mango.impact(slot,x,y,z,facing,radius);return;}const p=slashProfile(name,slot),d=slashGeometry(radius||p.radius,p.arc,p.width),m=new B.Mesh('fruit blade crescent',scene),vd=new B.VertexData(),n=[];B.VertexData.ComputeNormals(d.positions,d.indices,n);Object.assign(vd,{positions:d.positions,indices:d.indices,normals:n,colors:d.colors});vd.applyToMesh(m);m.hasVertexAlpha=true;m.material=material(p.color,true);m.position.set(x,y+.25,z);m.rotation.y=facing;m.isPickable=false;add(m,p.life,(t)=>{m.visibility=1-t;m.scaling.setAll(.88+t*.25);m.rotation.y=facing+(t-.35)*.52;});}
 function pulse(hex,x,y,z,radius=1,life=.36){const m=B.MeshBuilder.CreateTorus('nectar shockwave',{diameter:radius*2,thickness:.085,tessellation:40},scene);m.material=material(hex,true);m.position.set(x,y+.07,z);m.isPickable=false;add(m,life,t=>{m.scaling.setAll(.45+t*.65);m.visibility=(1-t)**.7;});}
 function projectile(source){const kind=ammoKind(source),root=new B.TransformNode('fruit ammunition '+kind,scene),size=kind==='pineapple'?.28:kind==='orange'?.33:kind==='dragon'?.24:.17;const hex=POWER_COLORS[kind]||'#a7dd72';
 const ball=(n,sx,sy,sz,x,y,z,color)=>{const m=B.MeshBuilder.CreateSphere(n,{diameter:1,segments:10},scene);m.parent=root;m.scaling.set(sx,sy,sz);m.position.set(x,y,z);m.material=material(color);m.isPickable=false;return m;};
 ball(kind,size,size*.95,size*1.45,0,0,0,hex);
 if(kind==='pineapple'){for(let i=0;i<6;i++){const a=i*Math.PI/3;const m=ball('pineapple crown',size*.18,size*.18,size*.70,Math.sin(a)*size*.24,Math.cos(a)*size*.24,-size*.70,'#75c950');m.rotation.y=-Math.sin(a)*.5;m.rotation.x=Math.cos(a)*.5;}for(let i=0;i<8;i++){const a=i*2.399;ball('rind eye',size*.15,size*.15,size*.15,Math.sin(a)*size*.45,Math.cos(a)*size*.45,(i%3-1)*size*.27,'#b57726');}}
 if(kind==='orange'){for(let i=0;i<6;i++){const a=i*Math.PI/3;ball('citrus pulp',size*.26,size*.26,size*.13,Math.sin(a)*size*.30,Math.cos(a)*size*.30,size*.53,'#ffda83');}}
 if(kind==='cherry')ball('cherry stem',size*.13,size*.55,size*.13,0,size*.52,-size*.12,'#70af42');
 const tail=ball('nectar trail',size*.46,size*.46,size*2.1,0,0,-size*1.05,hex);tail.material=material(hex,true);tail.visibility=.56;
 let last=null;return {root,tick(q,dt){const pos=V(q.x,ammoHeight(source),q.z);if(last){const dx=q.x-last.x,dz=q.z-last.z;if(Math.hypot(dx,dz)>.0001)root.rotation.y=Math.atan2(dx,dz);}root.position.copyFrom(pos);last={x:q.x,z:q.z};root.rotation.z+=dt*5;},dispose(){root.dispose();}};
 }
 function tick(dt){for(let i=live.length-1;i>=0;i--){const f=live[i];f.life-=dt;if(f.life<=0){f.mesh.dispose();live.splice(i,1);}else f.update(1-f.life/f.max);}}
 return {slash,pulse,projectile,tick,mangoImpact:mango.impact};
}
