import {corridor,riverX,CAMPS,MAP,terrainHeight} from './map-layout.js';
import {seeded} from './world-quality.js';
export const DARK_ORCHARD=Object.freeze({low:1800,high:5200,ultra:10000});
export function grassSites(lanes,mode,quality='high'){
 const cap=DARK_ORCHARD[quality]??DARK_ORCHARD.high,r=seeded(91872),out=[];
 for(let i=0;i<cap*12&&out.length<cap;i++){
 const x=r()*36-18,z=r()*29-14.5;
 if(corridor(x,z,lanes,.65)||mode!=='duel'&&(Math.abs(x-riverX(z))<3.1||Math.hypot(x,z-MAP.dragonZ)<4.3||CAMPS.some(c=>Math.hypot(x-c.x,z-c.z)<2.85)))continue;
 const cluster=.5+.25*Math.sin(x*1.1+z*.65)+.25*Math.cos(z*1.9-x*.5);
 if(r()>cluster)continue;
 out.push({x,z,y:terrainHeight(x,z,lanes,mode),scale:.65+r()*.8,angle:r()*Math.PI*2,variant:Math.floor(r()*3)});
 }return out;
}
export function bladeGeometry(variant=0){
 const positions=[],indices=[],colors=[],uvs=[];
 for(let b=0;b<5;b++){
 const angle=b*2.399+variant*.48,h=.19+.035*((b+variant)%4),w=.022+.003*(b%3),start=positions.length/3;
 for(let i=0;i<=4;i++){const t=i/4,half=w*(1-t*.94),bend=.10*t*t;
 for(const s of [-1,1]){positions.push(Math.cos(angle)*bend+Math.sin(angle)*half*s,h*t,Math.sin(angle)*bend-Math.cos(angle)*half*s);uvs.push((s+1)/2,t);colors.push(.28+.37*t,.45+.32*t,.20+.15*t,1);}
 if(i){const j=start+i*2;indices.push(j-2,j-1,j,j-1,j+1,j);}
 }}return {positions,indices,colors,uvs};
}
export function installDarkGrass(B,scene,lanes,mode,quality){
 const sites=grassSites(lanes,mode,quality),m=new B.PBRMaterial('Dark Orchard living grass',scene);m.albedoColor=B.Color3.FromHexString('#749a60').toLinearSpace();m.metallic=0;m.roughness=.83;m.backFaceCulling=false;m.twoSidedLighting=true;
 const batches=new Map();for(const p of sites){const key=[p.variant,Math.floor(p.x/6),Math.floor(p.z/6)].join(':');if(!batches.has(key))batches.set(key,[]);batches.get(key).push(p);}
 for(const [key,group] of batches){const variant=group[0].variant,g=bladeGeometry(variant),mesh=new B.Mesh('orchard grass '+key,scene),vd=new B.VertexData(),normals=[];B.VertexData.ComputeNormals(g.positions,g.indices,normals);Object.assign(vd,{...g,normals});vd.applyToMesh(mesh);mesh.material=m;mesh.isPickable=false;mesh.receiveShadows=true;
 const matrices=new Float32Array(group.length*16);for(let i=0;i<group.length;i++){const p=group[i];B.Matrix.Compose(new B.Vector3(p.scale,p.scale,p.scale),B.Quaternion.RotationAxis(B.Axis.Y,p.angle),new B.Vector3(p.x,p.y,p.z)).copyToArray(matrices,i*16);}mesh.thinInstanceSetBuffer('matrix',matrices,16,true);mesh.thinInstanceRefreshBoundingInfo();}
 return {instances:sites.length,batches:batches.size,triangles:sites.length*40};
}
// Spatial wear is kept independent of the authoritative terrain and collision mesh.
export function terrainTint(x,z){const n=.5+.25*Math.sin(x*.47+z*.61)+.25*Math.cos(z*.83-x*.28);return [.65+.25*n,.72+.22*n,.68+.24*n,1];}
export function tintTerrain(B,ground){const p=ground.getVerticesData(B.VertexBuffer.PositionKind),colors=[];for(let i=0;i<p.length;i+=3)colors.push(...terrainTint(p[i],p[i+2]));ground.setVerticesData(B.VertexBuffer.ColorKind,colors);}
