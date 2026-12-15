import {CAMPS,corridor,riverX,terrainHeight} from './map-layout.js';
import {seeded} from './world-quality.js';
// Hero silhouettes and clearing entrances are kept open; tall structures live on the outer rim.
export function buildFruitArchitecture(B,scene,{quality,mode,lanes,mat,shadows,skins}){
 const rnd=seeded(981413),V=(x,y,z)=>new B.Vector3(x,y,z),batches=new Map();
 const peel=mat('citrus peel','#cc7d18',0,.46),pith=mat('citrus pith','#e9d79e',0,.8),pulp=mat('citrus flesh','#edab31',0,.35),vein=mat('citrus membranes','#f2cf79',0,.59),bark=mat('vine bark','#52402e',0,.88),foliage=mat('orchard botanical leaves','#3d793c',0,.63),leafVein=mat('leaf midribs','#80a653',0,.66),petal=mat('orchard blossom ivory','#f3dbb0',0,.68),heart=mat('orchard blossom amber','#dca234',0,.46),cliff=mat('orchard escarpment','#485748',0,.96),moss=mat('lush ridge moss','#607c42',0,.96);
 foliage.backFaceCulling=true;
 function put(mesh,material,x=0,y=0,z=0){mesh.material=material;mesh.position.set(x,y,z);mesh.isPickable=false;mesh.receiveShadows=true;if(!batches.has(material))batches.set(material,[]);batches.get(material).push(mesh);return mesh;}
 function tube(path,r,material){return put(B.MeshBuilder.CreateTube('botanical branch',{path:path.map(p=>V(...p)),radius:r,tessellation:10,cap:B.Mesh.CAP_ALL},scene),material);}
 function leaf(x,y,z,len,a,rise=.35){
 const ps=[],uv=[],idx=[];for(let i=0;i<=12;i++){const t=i/12,w=Math.sin(t*Math.PI)*len*.27,yy=Math.sin(t*Math.PI)*len*.16+t*rise;for(let j=-2;j<=2;j++){const s=j/2,saw=1+.06*Math.sin(t*70),d=s*w*saw;ps.push(t*len*Math.cos(a)-d*Math.sin(a),yy+Math.cos(s*Math.PI/2)*len*.08*Math.sin(t*Math.PI),t*len*Math.sin(a)+d*Math.cos(a));uv.push((s+1)/2,t);}if(i){const k=i*5;for(let j=0;j<4;j++)idx.push(k-5+j,k+j,k-4+j,k-4+j,k+j,k+1+j);}}
 const mesh=new B.Mesh('veined leaf',scene),vd=new B.VertexData(),norm=[];B.VertexData.ComputeNormals(ps,idx,norm);vd.positions=ps;vd.indices=idx;vd.uvs=uv;vd.normals=norm;vd.applyToMesh(mesh);mesh.sideOrientation=B.Mesh.DOUBLESIDE;foliage.backFaceCulling=false;put(mesh,foliage,x,y,z);
 tube(Array.from({length:7},(_,i)=>{const t=i/6;return [x+t*len*Math.cos(a),y+Math.sin(t*Math.PI)*len*.24+t*rise+.012,z+t*len*Math.sin(a)];}),.012*len,leafVein);
 }
 function sphere(n,material,x,y,z,sx,sy,sz){const m=put(B.MeshBuilder.CreateSphere(n,{diameter:1,segments:16},scene),material,x,y,z);m.scaling.set(sx,sy,sz);return m;}
 function boulder(x,y,z,sx,sy,sz,material=cliff){const m=put(B.MeshBuilder.CreateIcoSphere('sculpted rock',{radius:1,subdivisions:2},scene),material,x,y,z);m.scaling.set(sx,sy,sz);m.rotation.y=rnd()*6.28;return m;}
 // The rear edge reads as a layered fruit valley rather than isolated spheres on a flat board.
 for(let i=0;i<20;i++){const x=-34+i*3.55,z=22.2+2*rnd();if(mode!=='duel'&&Math.abs(x-riverX(z))<4.4)continue;const h=1.5+rnd()*1.7;boulder(x,.15,z,2.9,h,2.8);boulder(x,h*.65,z-.35,2.0,.60,2.0,moss);}
 // Orange slices are modeled as wedge-shaped segments, pulp, rind, and radial membranes.
 function orange(x,y,z,r,tilt=0){const root=new B.TransformNode('citrus wheel',scene);root.position.set(x,y,z);root.rotation.set(tilt,0,0);
 for(const [radius,thickness,m,yy] of [[r,.24,peel,0],[r*.93,.25,pith,.005],[r*.86,.26,pulp,.010]]){const mesh=put(B.MeshBuilder.CreateCylinder('citrus cross section',{diameter:radius*2,height:thickness,tessellation:64},scene),m,0,yy,0);mesh.parent=root;}
 for(let j=0;j<10;j++){const a=j*Math.PI/5,m=put(B.MeshBuilder.CreateBox('citrus membrane',{width:.033,height:.018,depth:r*.85},scene),vein,Math.sin(a)*r*.43,.15,Math.cos(a)*r*.43);m.parent=root;m.rotation.y=a;}
 const core=put(B.MeshBuilder.CreateCylinder('citrus core',{diameter:r*.19,height:.03,tessellation:16},scene),pith,0,.16,0);core.parent=root;
 root.computeWorldMatrix(true);for(const m of root.getChildMeshes()){m.computeWorldMatrix(true);m.setParent(null,true);}root.dispose();}
 for(const x of [-21,-11,11,21]){orange(x,1.05,21.7,2.3+rnd()*.5,-.75);leaf(x,.8,20,2.0,rnd()*6,.4);}
 // A pair of monumental blossom trees and branching fruit vines marks the river's source.
 if(mode!=='duel'){const z=21.1,x=riverX(z);
 for(const sign of [-1,1]){const xx=x+sign*3.3;tube([[xx,-.05,z],[xx+sign*.25,1.1,z],[xx+sign*.1,2.5,z+.25],[xx-sign*.7,4.3,z+.4]],.27,bark);
 for(let j=0;j<7;j++){const a=j*2.399,yy=2.5+j*.22,tx=xx+Math.cos(a)*1.3,tz=z+Math.sin(a)*1.25;tube([[xx,yy-.4,z],[tx,yy,tz]],.10,bark);leaf(tx,yy,tz,1.25,a,.32);if(j%2===0){sphere('apple on source vine',skins.apple,tx,yy-.32,tz,.8,.72,.8);}}}}
 // Oversized blossoms, leaf fans and fruit clusters mark the camps without closing movement routes.
 if(mode!=='duel')for(const c of CAMPS){for(let j=0;j<5;j++){const a=j*6.283/5+.38,x=c.x+Math.cos(a)*2.12,z=c.z+Math.sin(a)*2.12;if(corridor(x,z,lanes,.48)||Math.hypot(x,z-5)<3.6)continue;const y=terrainHeight(x,z,lanes,mode),s=.38+rnd()*.19;leaf(x,y+.035,z,s*1.7,a,.09);
 if(j%2===0){tube([[x,y,z],[x+.06,y+.31,z],[x+.11,y+.55,z]],.034,bark);for(let k=0;k<5;k++){const angle=k*1.257,m=sphere('fruit blossom petal',petal,x+.11+Math.cos(angle)*s*.37,y+.57,z+Math.sin(angle)*s*.37,s*.54,.10,s*.32);m.rotation.y=-angle;}sphere('blossom pollen heart',heart,x+.11,y+.59,z,s*.39,.16,s*.39);}}}
 // Low leaf cushions along the river and lane edges, excluding the jungle clearings.
 for(let i=0;i<Math.round(90*quality.flora);i++){const x=rnd()*36-18,z=rnd()*28-14;if(corridor(x,z,lanes,.85)||mode!=='duel'&&(Math.abs(x-riverX(z))<3||CAMPS.some(c=>Math.hypot(x-c.x,z-c.z)<2.65)||Math.hypot(x,z-5)<4.1))continue;const y=terrainHeight(x,z,lanes,mode),a=rnd()*6.283;for(let j=0;j<3;j++)leaf(x,y+.018,z,.28+rnd()*.25,a+j*2.094,.07);}
 for(const meshes of batches.values())for(let i=0;i<meshes.length;i+=45){const group=meshes.slice(i,i+45);const m=group.length===1?group[0]:B.Mesh.MergeMeshes(group,true,true);if(m){m.isPickable=false;m.receiveShadows=true;m.freezeWorldMatrix();shadows.addShadowCaster(m);}}
}
