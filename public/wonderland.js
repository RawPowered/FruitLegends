import {seeded,fruitShape} from './world-quality.js';
import {MAP,CAMPS,riverX,corridor,onJuice} from './map-layout.js';
const PALETTES={strawberry:['#e73e52','#ac2445','#ffab8b',.36],blueberry:['#607cc5','#3c4e99','#b4c8ee',.45],grape:['#a065b6','#633d8b','#dfb7ee',.34],apple:['#ed6440','#b73829','#ffd77b',.34],watermelon:['#71a74b','#427c3e','#c3db79',.43]};
export function fruitSkin(B,scene,kind){
 const [base,dark,light,rough]=PALETTES[kind]||PALETTES.grape,rand=seeded(2901+kind.length*313);
 const tex=new B.DynamicTexture(kind+' color skin',{width:512,height:512},scene,true),c=tex.getContext(),n=512;c.fillStyle=base;c.fillRect(0,0,n,n);
 for(let i=0;i<165;i++){const x=rand()*n,y=rand()*n,r=20+rand()*75,g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,(i%2?light:dark)+'66');g.addColorStop(1,(i%2?light:dark)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);}
 if(kind==='watermelon')for(let j=-1;j<12;j++){c.strokeStyle=dark;c.lineWidth=12+rand()*15;c.beginPath();for(let y=-5;y<520;y+=4){const x=j*n/10+Math.sin(y*.024+j)*12+Math.sin(y*.063+j)*4;y===-5?c.moveTo(x,y):c.lineTo(x,y);}c.stroke();}
 for(let i=0;i<8500;i++){c.fillStyle=i%3?dark+'26':light+'48';c.fillRect(rand()*n,rand()*n,.7+rand()*1.4,.6+rand()*1.8);}
 if(kind==='strawberry')for(let j=0;j<14;j++)for(let i=0;i<17;i++){const x=(i+(j%2)*.5)*n/17,y=(j+.5)*n/14;c.fillStyle='#70152a80';c.beginPath();c.ellipse(x,y,4,6,.2,0,6.283);c.fill();c.fillStyle='#e9ba6c';c.beginPath();c.ellipse(x+.5,y-.5,1.6,2.8,.2,0,6.283);c.fill();}
 tex.update();
 const normal=new B.DynamicTexture(kind+' pores',{width:128,height:128},scene,true),nc=normal.getContext(),im=nc.createImageData(128,128);
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){const i=(y*128+x)*4;im.data[i]=128+Math.sin(x*1.7+y*.4)*7+rand()*8-4;im.data[i+1]=128+Math.cos(y*1.5+x*.3)*7+rand()*8-4;im.data[i+2]=253;im.data[i+3]=255;}nc.putImageData(im,0,0);normal.update();normal.level=.35;
 const m=new B.PBRMaterial(kind+' ripe skin',scene);m.albedoColor=B.Color3.White();m.albedoTexture=tex;m.bumpTexture=normal;m.metallic=0;m.roughness=rough;m.clearCoat.isEnabled=true;m.clearCoat.intensity=.27;m.clearCoat.roughness=.22;return m;
}
export function shapeMesh(B,m,kind){const p=m.getVerticesData(B.VertexBuffer.PositionKind),ix=m.getIndices();for(let i=0;i<p.length;i+=3){const q=fruitShape(kind,p[i],p[i+1],p[i+2]);p[i]=q[0];p[i+1]=q[1];p[i+2]=q[2];}const n=[];B.VertexData.ComputeNormals(p,ix,n);m.setVerticesData(B.VertexBuffer.PositionKind,p);m.setVerticesData(B.VertexBuffer.NormalKind,n);m.refreshBoundingInfo();return m;}
export function createWonderland(B,scene,{quality,mode,lanes,forest,shadows,mat,skins,tropical=false}){
 const rand=seeded(81229),V=(x,y,z)=>new B.Vector3(x,y,z),groups=new Map(),floats=[],motes=[],wakes=[],last=new Map();
 const melon=fruitSkin(B,scene,'watermelon'),flesh=mat('watermelon flesh','#dc5267',0,.48),white=mat('white rind','#cbd9a1',0,.65),seed=mat('fruit seed','#4a2727',0,.42),leaf=mat('leaf satin','#76aa43',0,.62),stem=mat('woody vine','#705133',0,.91),rock=mat('deep orchard rock','#4a5749',0,.95),moss=mat('orchard moss','#526b3e',0,.93),appleFlesh=mat('apple flesh','#eed39a',0,.46),appleRind=mat('apple peel','#b74224',0,.34);
 const fruitM={...skins,watermelon:melon};
 function put(m,material,x,y,z,sx=1,sy=sx,sz=sx,cast=true){m.material=material;m.position.set(x,y,z);m.scaling.set(sx,sy,sz);m.isPickable=false;m.receiveShadows=true;const k=material.name+':'+cast;if(!groups.has(k))groups.set(k,{meshes:[],cast});groups.get(k).meshes.push(m);return m;}
 function fruit(kind,x,y,z,s){return put(shapeMesh(B,B.MeshBuilder.CreateSphere('giant '+kind,{diameter:1,segments:24},scene),kind),fruitM[kind],x,y,z,s);}
 function boulder(x,y,z,sx,sy,sz,material=rock){const m=put(B.MeshBuilder.CreateIcoSphere('terrace rock',{radius:1,subdivisions:2},scene),material,x,y,z,sx,sy,sz);m.rotation.y=rand()*6.28;return m;}
 function petal(x,y,z,s,a){const ps=[],uv=[],ix=[];for(let j=0;j<=8;j++){const t=j/8,w=Math.sin(t*Math.PI)*s*.28,h=Math.sin(t*Math.PI)*s*.24;for(const side of [-1,0,1]){const xx=t*s*Math.cos(a)-side*w*Math.sin(a),zz=t*s*Math.sin(a)+side*w*Math.cos(a);ps.push(xx,h+(side===0?.05*s:0)*Math.sin(t*Math.PI),zz);uv.push((side+1)/2,t);}if(j){const k=j*3;for(let i=0;i<2;i++)ix.push(k-3+i,k+i,k-2+i,k-2+i,k+i,k+1+i);}}const m=new B.Mesh('sculpted leaf',scene),d=new B.VertexData(),n=[];B.VertexData.ComputeNormals(ps,ix,n);d.positions=ps;d.indices=ix;d.uvs=uv;d.normals=n;d.applyToMesh(m);leaf.backFaceCulling=false;return put(m,leaf,x,y,z);}
 function crown(kind,x,y,z,s){if(kind==='strawberry'||kind==='apple')for(let j=0;j<5;j++)petal(x,y+s*.50,z,s*.62,j*1.257);if(kind==='blueberry')for(let j=0;j<5;j++){const a=j*1.257;boulder(x+Math.sin(a)*s*.105,y+s*.41,z+Math.cos(a)*s*.105,s*.066,s*.04,s*.065,seed);}}
 function berry(kind,x,y,z,s){fruit(kind,x,y,z,s);crown(kind,x,y,z,s);}
 function tube(points,r,material){return put(B.MeshBuilder.CreateTube('twisting vine',{path:points.map(p=>V(...p)),radius:r,tessellation:9,cap:B.Mesh.CAP_ALL},scene),material,0,0,0);}
 // Replace ordinary orchard trees with oversized fruit growing from their existing obstacle anchors.
 for(const o of forest){const kind=o.z<0?(o.x<0?'strawberry':'grape'):(o.x>0?'blueberry':'apple'),size=1.25+rand()*.60;
 if(kind==='grape'){for(let i=0;i<7;i++){const a=i*2.399;berry(kind,o.x+Math.cos(a)*.43,1.46+(i%3)*.32,o.z+Math.sin(a)*.43,.63+rand()*.20);}petal(o.x,2.25,o.z,1.05,rand()*6);}
 else{berry(kind,o.x,1.13+size*.15,o.z,size);for(let j=0;j<3;j++)petal(o.x,1.32,o.z,1.02,j*2.1);}
 }
 // Giant fruit geology: rear scenery is tall; front scenery is low so it won't hide the fight.
 for(const side of [-1,1])for(let i=0;i<(tropical?quality.landmarks/4:quality.landmarks/2);i++){const x=-28+i*56/((tropical?quality.landmarks/4:quality.landmarks/2)-1),z=side*(19.6+rand()*2);if(mode!=='duel'&&Math.abs(x-riverX(z))<4)continue;const s=2.7+rand()*2,kind=side>0?['strawberry','blueberry','apple'][i%3]:['watermelon','strawberry','blueberry'][i%3],h=side>0?1.45:.38;
 boulder(x,-.4,z,2.5,1+h,2.35);boulder(x,.12,z,2.1,.5,1.95,moss);berry(kind,x,h+s*.32,z,s);}
 // Watermelon cross-section terraces on the rear ridge: green peel, pale rind, pink flesh and seed arcs.
 for(const x of [-25,25]){const z=18.4,r=2.5,angle=x<0?-.17:.17;for(const [d,h,material,yy] of [[r*2,.36,melon,.55],[r*1.90,.37,white,.58],[r*1.72,.39,flesh,.61]]){const m=put(B.MeshBuilder.CreateCylinder('cut melon terrace',{diameter:d,height:h,tessellation:48},scene),material,x,yy,z);m.rotation.z=angle;}for(let i=0;i<15;i++){const a=i*2.399,rr=.4+(i%4)*.32;boulder(x+Math.cos(a)*rr,.84+Math.cos(a)*rr*Math.sin(angle),z+Math.sin(a)*rr,.075,.035,.13,seed);}}
 // Low fruit formations in each camp's visible perimeter, and ornate raised rear vine silhouettes.
 if(mode!=='duel')for(const c of CAMPS){for(let j=0;j<7;j++){const a=j*6.283/7,x=c.x+Math.cos(a)*2.0,z=c.z+Math.sin(a)*2.0;if(corridor(x,z,lanes,.18))continue;const s=c.fruit==='grape'?.44:.76;berry(c.fruit,x,s*.47,z,s);petal(x,.08,z,.8,a);}
 if(c.fruit==='grape'){for(const sign of [-1,1]){const x=c.x+sign*1.55,z=c.z+1.35;tube([[x,.02,z],[x-sign*.12,.55,z+.13],[x-sign*.36,.9,z+.12],[x-sign*.55,1.15,z]],.075,stem);for(let j=0;j<4;j++){const a=j*2.4;berry('grape',x+Math.sin(a)*.20,.72+j*.10,z+Math.cos(a)*.18,.32);}petal(x,1.14,z,.62,sign);}}}
 // Batched scenery. All new interior tall props occupy existing tree or camp perimeter locations.
 for(const {meshes,cast} of groups.values())for(let i=0;i<meshes.length;i+=35){const g=meshes.slice(i,i+35),m=g.length===1?g[0]:B.Mesh.MergeMeshes(g,true,true);if(m){m.isPickable=false;m.receiveShadows=true;m.freezeWorldMatrix();if(cast)shadows.addShadowCaster(m);}}
 const liquid=new B.StandardMaterial('falling amber juice',scene);liquid.diffuseColor=new B.Color3(1,.62,.16);liquid.emissiveColor=new B.Color3(.18,.065,.006);liquid.specularColor=new B.Color3(1,.9,.58);liquid.specularPower=96;liquid.backFaceCulling=false;
 const flow=new B.DynamicTexture('fall highlights',{width:128,height:256},scene,true),fc=flow.getContext();fc.fillStyle='#c78324';fc.fillRect(0,0,128,256);for(let i=0;i<100;i++){const x=rand()*128;fc.strokeStyle=i%3?'#ffe5a58c':'#9c470c55';fc.lineWidth=.5+rand()*2;fc.beginPath();fc.moveTo(x,rand()*256);fc.lineTo(x+(rand()-.5)*3,256);fc.stroke();}flow.update();liquid.diffuseTexture=flow;
 const foamMat=new B.StandardMaterial('fall foam',scene);foamMat.diffuseColor=new B.Color3(1,.84,.48);foamMat.emissiveColor=new B.Color3(.17,.09,.02);
 const moteMat=new B.StandardMaterial('gold pollen',scene);moteMat.emissiveColor=new B.Color3(.75,.52,.14);moteMat.disableLighting=true;
 const wakeMat=new B.StandardMaterial('juice wake',scene);wakeMat.diffuseColor=new B.Color3(1,.83,.48);wakeMat.emissiveColor=new B.Color3(.34,.19,.03);wakeMat.alpha=.67;
 const foam=[];
 if(mode!=='duel'){const z0=18.7,x0=riverX(z0);
 for(let j=0;j<6;j++){const ps=[],uv=[],ix=[],x=x0+(j-2.5)*.63;for(let k=0;k<=16;k++){const t=k/16,y=.06+3.4*(1-t)*(1-t),z=z0+2*(1-t)+.4*Math.sin(t*Math.PI);for(const side of [-1,1]){ps.push(x+side*.34,y,z);uv.push((side+1)/2,t*2.2);}if(k){const q=k*2;ix.push(q-2,q-1,q,q-1,q+1,q);}}const m=new B.Mesh('apple juice cascade',scene),d=new B.VertexData(),n=[];B.VertexData.ComputeNormals(ps,ix,n);d.positions=ps;d.indices=ix;d.uvs=uv;d.normals=n;d.applyToMesh(m);m.material=liquid;m.isPickable=false;}
 for(let i=0;i<18;i++){const m=B.MeshBuilder.CreateSphere('cascade foam',{diameter:.09+rand()*.14,segments:6},scene);m.material=foamMat;m.isPickable=false;foam.push({m,phase:rand(),side:(rand()-.5)*3.2});}
 for(let i=0;i<quality.slices;i++){const root=new B.TransformNode('floating apple cross-section',scene),s=.18+rand()*.18;for(const [diam,height,y,material] of [[s*2,.045,0,appleRind],[s*1.77,.047,.012,appleFlesh],[s*.25,.048,.016,stem]]){const m=B.MeshBuilder.CreateCylinder('apple slice',{diameter:diam,height,tessellation:20},scene);m.parent=root;m.position.y=y;m.material=material;m.isPickable=false;}floats.push({root,z:-18+i*36/quality.slices,side:(rand()-.5)*3.0,speed:.45+rand()*.4,phase:rand()*6});}
 for(let i=0;i<quality.wakes;i++){const m=B.MeshBuilder.CreateTorus('surface wake',{diameter:1,thickness:.016,tessellation:28},scene);m.material=wakeMat;m.isPickable=false;m.setEnabled(false);wakes.push({m,age:2});}}
 for(let i=0;i<quality.motes;i++){const m=B.MeshBuilder.CreateSphere('pollen',{diameter:.035+rand()*.03,segments:4},scene);m.material=moteMat;m.isPickable=false;motes.push({m,x:(rand()-.5)*38,z:(rand()-.5)*30,y:.4+rand()*1.5,phase:rand()*6});}
 let elapsed=0;
 return {tick(dt,units){elapsed+=dt;flow.vOffset=(-elapsed*.48)%1;
 for(const a of floats){a.z-=dt*a.speed;if(a.z< -18)a.z+=36;a.root.position.set(riverX(a.z)+a.side,.077+Math.sin(elapsed*2+a.phase)*.012,a.z);a.root.rotation.y=elapsed*.23+a.phase;a.root.setEnabled(onJuice(a.root.position.x,a.z,lanes,mode));}
 for(const a of foam){const t=(elapsed*.8+a.phase)%1,z=18.9-t*1.8;a.m.position.set(riverX(z)+a.side,.09+.22*Math.sin(t*Math.PI),z);a.m.scaling.setAll(.45+Math.sin(t*Math.PI)*.7);}
 for(const a of motes){a.m.position.set(a.x+Math.sin(elapsed*.5+a.phase)*.4,a.y+Math.sin(elapsed*1.2+a.phase)*.24,a.z+Math.cos(elapsed*.4+a.phase)*.4);a.m.setEnabled(!corridor(a.x,a.z,lanes,.3));}
 for(const r of wakes){if(r.age>=.9)continue;r.age+=dt;if(r.age>=.9){r.m.setEnabled(false);continue;}r.m.scaling.setAll(.28+r.age*1.2);r.m.visibility=1-r.age/.9;}
 const ids=new Set();for(const u of units){if(u.kind!=='hero'||u.hp<=0)continue;ids.add(u.id);const p=last.get(u.id);if(!p||Math.hypot(u.x-p.x,u.z-p.z)>.5){last.set(u.id,{x:u.x,z:u.z});if(!p||Math.hypot(u.x-p.x,u.z-p.z)>3||!onJuice(u.x,u.z,lanes,mode))continue;const r=wakes.find(r=>r.age>=.9);if(r){r.age=0;r.m.position.set(u.x,.057,u.z);r.m.visibility=1;r.m.scaling.setAll(.28);r.m.setEnabled(true);}}}for(const id of last.keys())if(!ids.has(id))last.delete(id);
 }};
}
