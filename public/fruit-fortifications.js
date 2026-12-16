// Fruit-built defensive silhouettes: pineapple watchtowers and sliced-citrus hearts.
// Shared materials, merged shell geometry and one animated jewel per objective.
const cache=new WeakMap();
export function pineappleRows(rows=7,columns=10){return Array.from({length:rows*columns},(_,i)=>{const row=Math.floor(i/columns),t=(row+.5)/rows;return {t,a:(i%columns+.5*(row%2))*Math.PI*2/columns,r:.53+.19*Math.sin(t*Math.PI)};});}
export function buildFruitFortification(B,scene,{root,u,mat,shadows,art}){
 let kit=cache.get(scene);if(!kit){kit={skin:mat('pineapple golden rind','#bf7c28',0,.48),scale:mat('pineapple raised scales','#dca74d',0,.58),groove:mat('pineapple scale seams','#805025',0,.72),leaf:mat('pineapple crown emerald','#26793c',0,.48),leafTip:mat('pineapple crown lime','#79b33c',0,.55),pith:mat('citrus ivory pith','#f4e4b4',0,.69),pulp:mat('citrus golden pulp','#f6b34c',0,.32),brass:mat('fruit kingdom brass','#d9ad59',.45,.36),stone:mat('honey limestone','#e3cc94',0,.8),blue:mat('azure faction enamel','#3c9bbb',.12,.35),red:mat('ruby faction enamel','#dc6573',.12,.35)};cache.set(scene,kit);}
 const core=u.kind==='core',faction=u.team?kit.red:kit.blue,groups=new Map(),V=(x,y,z)=>new B.Vector3(x,y,z);
 function at(m,material,x,y,z){m.position.set(x,y,z);m.material=material;m.isPickable=false;if(!groups.has(material))groups.set(material,[]);groups.get(material).push(m);return m;}
 function cyl(n,h,d1,d2,y,m,seg=40){return at(B.MeshBuilder.CreateCylinder(n,{height:h,diameterBottom:d1,diameterTop:d2,tessellation:seg},scene),m,0,y,0);}
 function ring(n,d,th,y,m){return at(B.MeshBuilder.CreateTorus(n,{diameter:d,thickness:th,tessellation:48},scene),m,0,y,0);}
 function crownLeaf(a,start,height,spread,width,material){const ps=[],ix=[];for(let i=0;i<=12;i++){const t=i/12,r=.32+spread*Math.sin(t*Math.PI*.77),y=start+height*t,w=Math.sin(t*Math.PI)*width;for(const k of [-1,0,1])ps.push(Math.sin(a)*r+Math.cos(a)*w*k,y+.10*(1-Math.abs(k))*Math.sin(Math.PI*t),Math.cos(a)*r-Math.sin(a)*w*k);if(i){const q=i*3;for(let k=0;k<2;k++)ix.push(q-3+k,q+k,q-2+k,q-2+k,q+k,q+1+k);}}const mesh=new B.Mesh('pineapple crown leaf',scene),vd=new B.VertexData(),n=[];B.VertexData.ComputeNormals(ps,ix,n);vd.positions=ps;vd.indices=ix;vd.normals=n;vd.applyToMesh(mesh);material.backFaceCulling=false;at(mesh,material,0,0,0);}
 cyl('carved pedestal',.20,2.35,2.35,.10,kit.stone);cyl('beveled pedestal',.18,2.18,1.93,.29,kit.pith);ring('faction inlay',1.98,.075,.39,faction);ring('gold base trim',1.81,.062,.43,kit.brass);
 if(!core){
 const shell=B.MeshBuilder.CreateSphere('pineapple tower rind',{diameter:1,segments:28},scene);shell.scaling.set(1.34,1.72,1.34);at(shell,kit.skin,0,1.22,0);
 for(const {t,a,r} of pineappleRows()){const y=.53+t*1.37,scale=at(B.MeshBuilder.CreateSphere('beveled pineapple eye',{diameter:1,segments:8},scene),kit.scale,Math.sin(a)*r,y,Math.cos(a)*r);scale.scaling.set(.36,.30,.14);scale.rotation.y=a;scale.rotation.z=.38;const eye=at(B.MeshBuilder.CreateSphere('rind eye',{diameter:.065,segments:6},scene),kit.groove,Math.sin(a)*(r+.075),y,Math.cos(a)*(r+.075));eye.scaling.y=.65;}
 ring('faction collar',1.16,.13,2.03,faction);ring('brass collar',1.09,.06,2.13,kit.brass);
 for(let j=0;j<12;j++)crownLeaf(j*6.283/12,2.08,j%2?.88:.66,j%2?.58:.46,.20,j%2?kit.leaf:kit.leafTip);for(let j=0;j<5;j++)crownLeaf(j*1.257+.2,2.13,1.06,.24,.15,kit.leaf);
 }else{
 cyl('citrus shrine rind',.46,2.0,1.88,.68,kit.skin);cyl('citrus shrine pith',.12,1.84,1.84,.96,kit.pith);cyl('citrus shrine pulp',.10,1.65,1.65,1.03,kit.pulp);
 for(let j=0;j<10;j++){const a=j*.628,m=at(B.MeshBuilder.CreateBox('orange segment membrane',{width:.035,height:.028,depth:.74},scene),kit.pith,Math.sin(a)*.39,1.09,Math.cos(a)*.39);m.rotation.y=a;}
 ring('royal faction band',1.94,.14,.80,faction);for(let j=0;j<6;j++)crownLeaf(j*1.047,1.05,1.02,.64,.24,j%2?kit.leaf:kit.leafTip);
 }
 // Merge before parenting, retaining local coordinates under the actor root.
 for(const meshes of groups.values()){const m=meshes.length===1?meshes[0]:B.Mesh.MergeMeshes(meshes,true,true);if(m){m.parent=root;m.isPickable=false;m.receiveShadows=true;shadows.addShadowCaster(m);}}
 const crystal=new B.StandardMaterial('fruit heart '+u.id,scene),col=u.team?new B.Color3(1,.21,.35):new B.Color3(.15,.77,1);
 crystal.diffuseColor=col;crystal.emissiveColor=col.scale(.18);crystal.specularColor=new B.Color3(.8,.8,.8);crystal.specularPower=96;
 const gem=B.MeshBuilder.CreateSphere('living nectar heart',{diameter:core?1.15:.48,segments:24},scene);gem.parent=root;gem.position=V(0,core?1.79:2.67,0);gem.scaling.set(.86,1.20,.86);gem.material=crystal;gem.isPickable=false;shadows.addShadowCaster(gem);return gem;
}
