import {seeded} from './world-quality.js';
import {corridor,riverX,CAMPS,terrainHeight} from './map-layout.js';
// Shared, deterministic botanical placement and bounded animated wildlife.
export const GARDEN_BUDGET=Object.freeze({low:180,high:390,ultra:650});
export const BUTTERFLY_BUDGET=Object.freeze({low:6,high:12,ultra:20});
export function gardenPoints(lanes,mode,budget){
 const random=seeded(722191),points=[];
 for(let i=0;i<budget*9&&points.length<budget;i++){
 const x=random()*41-20.5,z=random()*29-14.5;
 if(corridor(x,z,lanes,.40)||Math.abs(x)>18.4||mode!=='duel'&&(Math.abs(x-riverX(z))<2.85||Math.hypot(x,z-5)<3.8||CAMPS.some(c=>Math.hypot(x-c.x,z-c.z)<1.8)))continue;
 const near=Math.min(...lanes.map(l=>Math.abs(z-(l===0?0:Math.sign(l)*10))));const s=.15+random()*.24;
 points.push({x,z,y:terrainHeight(x,z,lanes,mode),s,kind:Math.floor(random()*4),a:random()*6.283,flower:random()<(near<4?.48:.65)});
 }return points;
}
export function butterflyPose(x,z,phase,t){return {x:x+Math.sin(t*.81+phase)*.72,z:z+Math.cos(t*.62+phase)*.58,y:.65+Math.sin(t*1.5+phase)*.24,flap:.85*Math.sin(t*16+phase),heading:t*.62+phase};}
export function installGarden(B,scene,{qualityName,mode,lanes,mat,shadows}){
 const random=seeded(41995),V=(x,y,z)=>new B.Vector3(x,y,z),groups=new Map();
 const palette=['#ffb6c6','#f3d052','#c7a3ed','#f7ead3'].map((c,i)=>mat('wildflower '+i,c,0,.65)),leaf=mat('spring meadow leaves','#7eae43',0,.72),grass=mat('jade grass blade','#528b3f',0,.8),heart=mat('flower nectar','#ecaa26',0,.45);
 const append=(material,positions,indices)=>{if(!groups.has(material))groups.set(material,{p:[],ix:[]});const g=groups.get(material),n=g.p.length/3;g.p.push(...positions);g.ix.push(...indices.map(i=>i+n));};
 function blade(x,y,z,a,s,material){const dx=Math.cos(a),dz=Math.sin(a),px=-dz,pz=dx,ps=[],ix=[];for(let j=0;j<=5;j++){const t=j/5,w=Math.sin(t*Math.PI)*s*.19,d=t*t*s*.52,h=s*t;for(const side of [-1,0,1])ps.push(x+dx*d+px*w*side,y+h+Math.sin(t*Math.PI)*s*.06*(1-Math.abs(side)),z+dz*d+pz*w*side);if(j){const k=j*3;for(let n=0;n<2;n++)ix.push(k-3+n,k+n,k-2+n,k-2+n,k+n,k+1+n);}}append(material,ps,ix);}
 function flower(x,y,z,s,a,material){const stem=s*1.10;blade(x,y,z,a,stem,leaf);const cx=x+Math.cos(a)*stem*.52,cz=z+Math.sin(a)*stem*.52,cy=y+stem;
 for(let j=0;j<5;j++){const ang=j*1.256+a,dx=Math.cos(ang),dz=Math.sin(ang),px=-dz,pz=dx,ps=[],ix=[];for(let k=0;k<=5;k++){const t=k/5,w=Math.sin(Math.PI*t)*s*.24,r=t*s*.52;for(const side of [-1,0,1])ps.push(cx+dx*r+px*w*side,cy+s*(.12*Math.sin(t*Math.PI)+.08*t+.035*(1-Math.abs(side))),cz+dz*r+pz*w*side);if(k){const b=k*3;for(let n=0;n<2;n++)ix.push(b-3+n,b+n,b-2+n,b-2+n,b+n,b+1+n);}}append(material,ps,ix);}
 const ps=[cx,cy+s*.11,cz],ix=[];for(let i=0;i<10;i++){const ang=i*.628;ps.push(cx+Math.cos(ang)*s*.15,cy+s*.075,cz+Math.sin(ang)*s*.15);ix.push(0,i+1,(i+1)%10+1);}append(heart,ps,ix);}
 const points=gardenPoints(lanes,mode,GARDEN_BUDGET[qualityName]||390);
 for(const p of points){for(let j=0;j<5;j++)blade(p.x,p.y+.012,p.z,p.a+j*1.256,p.s*(.55+random()*.70),j%2?leaf:grass);if(p.flower)flower(p.x,p.y,p.z,p.s,p.a,palette[p.kind]);}
 for(const [material,g] of groups){const mesh=new B.Mesh('botanical meadow '+material.name,scene),vd=new B.VertexData(),n=[];B.VertexData.ComputeNormals(g.p,g.ix,n);vd.positions=g.p;vd.indices=g.ix;vd.normals=n;vd.applyToMesh(mesh);material.backFaceCulling=false;mesh.material=material;mesh.receiveShadows=true;mesh.isPickable=false;mesh.freezeWorldMatrix();}
 // Butterflies use a curved, two-wing mesh and remain outside combat lanes.
 const butterflies=[],wingMats=['#ffe99a','#f4a4c9','#a3d9ff'].map((c,i)=>{const m=mat('butterfly wing '+i,c,0,.52);m.backFaceCulling=false;m.emissiveColor=B.Color3.FromHexString(c).scale(.15);return m;});
 const candidates=points.filter(p=>p.flower);
 for(let i=0;i<Math.min(BUTTERFLY_BUDGET[qualityName]||12,candidates.length);i++){const p=candidates[Math.floor(i*candidates.length/(BUTTERFLY_BUDGET[qualityName]||12))],root=new B.TransformNode('orchard butterfly',scene),wings=[];
 for(const sign of [-1,1]){const m=new B.Mesh('butterfly wing',scene),d=new B.VertexData();d.positions=[0,0,0,sign*.05,.015,.11,sign*.17,.025,.10,sign*.20,.02,.015,sign*.12,.015,-.09,sign*.04,0,-.08,sign*.095,.035,.025];d.indices=[0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6];const n=[];B.VertexData.ComputeNormals(d.positions,d.indices,n);d.normals=n;d.applyToMesh(m);m.parent=root;m.material=wingMats[i%3];m.isPickable=false;wings.push({m,sign});}
 butterflies.push({root,wings,x:p.x,z:p.z,phase:random()*6.28});}
 return {tick(t){for(const b of butterflies){const p=butterflyPose(b.x,b.z,b.phase,t);b.root.position.set(p.x,p.y+terrainHeight(p.x,p.z,lanes,mode),p.z);b.root.rotation.y=p.heading;b.root.setEnabled(!corridor(p.x,p.z,lanes,.15));for(const w of b.wings)w.m.rotation.z=w.sign*p.flap;}}};
}
