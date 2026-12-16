import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {parseGLB,encodeGLB} from './prepare-dragon.mjs';
import {canonical} from './prepare-champions.mjs';
import {cabochonProfile,pauldronProfile} from './mango-regalia.mjs';
import {silkPoint,clothWeights,fabricDelta,warpedNormal} from './mango-cloth.mjs';
import {bootSections,bootToeBlend,bootMaterial} from './mango-boots.mjs';
import {createBodySampler} from './mango-body-fit.mjs';
import {scalpPoint,crownLock} from './mango-coiffure.mjs';
import {bladeSections} from './mango-blade.mjs';
import {tailorBody} from './mango-tailoring.mjs';
import {inspectGLB} from './production-glb.mjs';
export const REVISION='golden-blade-14';
export const PALETTE={gold:[[.94,.55,.115],.67,.25],edge:[[1,.83,.37],.60,.20],dark:[[.037,.025,.021],.08,.59],ivory:[[.91,.87,.78],.23,.34],leaf:[[.105,.27,.022],.28,.34],silk:[[1,.31,.025],0,.42],silkShade:[[.71,.13,.013],0,.48],filigree:[[1,.74,.22],.38,.32],bronze:[[.30,.12,.035],.65,.36],bladeMetal:[[.95,.54,.10],.78,.24],bladeEdge:[[1,.81,.25],.34,.23,[.85,.33,.028]],nectar:[[1,.46,.025],.28,.22,[.70,.18,.012]],gem:[[.045,.29,.07],.12,.16,[.004,.012,.001]],hair:[[.64,.155,.025],.03,.37],hairLight:[[.94,.37,.075],.03,.33],hairDark:[[.38,.079,.012],.03,.43],amber:[[1,.31,.028],.08,.16,[.035,.008,.0005]],petal:[[.94,.79,.52],.05,.42],tabard:[[.93,.85,.69],.02,.55],cloth:[[.055,.035,.028],.03,.68]};
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a);
const unit=a=>{const n=len(a);if(!Number.isFinite(n)||n<1e-9)throw Error('Degenerate rig axis');return mul(a,1/n);};
const mix=(a,b,t)=>add(mul(a,1-t),mul(b,t));
const rotate=(v,q)=>{const u=q.slice(0,3),t=mul(cross(u,v),2);return add(v,add(mul(t,q[3]),cross(u,t)));};
const I={o:[0,0,0],a:[[1,0,0],[0,1,0],[0,0,1]]};
const vector=(m,v)=>m.a.reduce((p,a,i)=>add(p,mul(a,v[i])),[0,0,0]),point=(m,v)=>add(m.o,vector(m,v));
function local(n){if(n.matrix){const m=n.matrix;return {o:m.slice(12,15),a:[m.slice(0,3),m.slice(4,7),m.slice(8,11)]};}const q=n.rotation||[0,0,0,1],s=n.scale||[1,1,1];return {o:n.translation||[0,0,0],a:I.a.map((a,i)=>rotate(mul(a,s[i]),q))};}
function compose(a,b){return {o:point(a,b.o),a:b.a.map(v=>vector(a,v))};}
function inversePoint(m,p){const [a,b,c]=m.a,v=sub(p,m.o),d=dot(a,cross(b,c));if(Math.abs(d)<1e-12)throw Error('Singular mesh transform');return [dot(v,cross(b,c)),dot(v,cross(c,a)),dot(v,cross(a,b))].map(x=>x/d);}
export function rigFrame(j){
 const nodes=j.nodes||[],parents=new Map();nodes.forEach((n,i)=>(n.children||[]).forEach(k=>parents.set(k,i)));
 const memo=new Map();function world(i,depth=0){if(i==null)return I;if(depth>128)throw Error('Cyclic rig');if(!memo.has(i))memo.set(i,compose(world(parents.get(i),depth+1),local(nodes[i])));return memo.get(i);}
 let meshNode=nodes.findIndex(n=>Number.isInteger(n.skin)&&Number.isInteger(n.mesh)&&j.meshes?.[n.mesh]?.name==='Superhero_Female');if(meshNode<0)meshNode=nodes.findIndex(n=>Number.isInteger(n.skin)&&Number.isInteger(n.mesh));if(meshNode<0)throw Error('No skinned base mesh');
 const skin=nodes[meshNode].skin,joints=j.skins[skin].joints,bones=new Map();
 joints.forEach((n,i)=>{const k=canonical(nodes[n].name);if(k&&!bones.has(k))bones.set(k,{n,i,p:world(n).o});});
 const human=j.extensions?.VRMC_vrm?.humanoid?.humanBones||Object.fromEntries((j.extensions?.VRM?.humanoid?.humanBones||[]).map(x=>[x.bone,x]));
 for(const [k,v] of Object.entries(human)){const i=joints.indexOf(v.node);if(i>=0)bones.set(k,{n:v.node,i,p:world(v.node).o});}
 const get=k=>{const b=bones.get(k);if(!b)throw Error('Mango equipment needs '+k);return b;};
 const p=k=>get(k).p,head=p('head'),feet=mix(p('leftFoot'),p('rightFoot'),.5),up=unit(sub(head,feet)),height=len(sub(head,feet))*1.15;
 const lateral=sub(p('leftUpperArm'),p('rightUpperArm')),left=unit(sub(lateral,mul(up,dot(lateral,up))));let front=unit(cross(left,up));
 if(bones.has('leftToes')){const f=sub(p('leftToes'),p('leftFoot'));if(dot(f,front)<-height*.012)front=mul(front,-1);}
 if(height<.01||height>1000)throw Error('Unreasonable rig height');
 return {get,p,bones,up,left,front,height,meshNode,skin,parents,world};
}
// Preserve UV seams, hard normals, skin weights and morph deltas while welding
// duplicate corners. Quantization is used only for lookup, never for emitted data.
export function weldEquipment(g){
 const layout={pos:3,nor:3,joints:4,weights:4,motion:3,...(g.clothMotion?{clothMotion:3}:{}),...(g.twistMotion?{twistMotion:3,normalMotion:3,clothNormal:3,twistNormal:3}:{}),colors:4,uv:2},out=Object.fromEntries(Object.keys(layout).map(k=>[k,[]])),seen=new Map(),indices=[];
 const n=g.pos.length/3;if(!Number.isInteger(n)||Object.entries(layout).some(([k,w])=>g[k].length!==n*w))throw Error('Inconsistent equipment vertex attributes');
 for(let i=0;i<n;i++){
 const row=Object.entries(layout).map(([k,w])=>g[k].slice(i*w,(i+1)*w));const key=row.flat().map(v=>Math.round(v*1e7)).join(',');
 let v=seen.get(key);if(v===undefined){v=out.pos.length/3;seen.set(key,v);Object.keys(layout).forEach((k,j)=>out[k].push(...row[j]));}indices.push(v);
 }
 return {...out,indices};
}

export function buildEquipment(asset,{armorScale=1,swordAngle=0,weaponOnly=false,femaleFoundation=false,tailored=false}={}){
 if(!Number.isFinite(armorScale)||armorScale<.8||armorScale>1.35||!Number.isFinite(swordAngle)||Math.abs(swordAngle)>180)throw Error('Invalid equipment calibration');
 const j=structuredClone(asset.j);if(j.extras?.fruitLegendsMango)throw Error('Start with original anime-trial GLB');
 if(j.buffers.length!==1)throw Error('Expected one self-contained buffer');
 const f=rigFrame(j),{up,left,front,height:h,p,get}=f,groups=new Map(),meshWorld=f.world(f.meshNode);
 let motionPart=null,uvQuad=null;const bodyFit=tailored?createBodySampler(asset,f):null;
 const sc=h*armorScale,at=(o,x,y,z)=>add(o,add(mul(left,x*sc),add(mul(up,y*sc),mul(front,z*sc))));
 function tri(mat,bone,a,b,c,normals,uvs){const pts=[a,b,c].map(v=>inversePoint(meshWorld,v)),n=cross(sub(pts[1],pts[0]),sub(pts[2],pts[0]));if(len(n)<1e-12)return;const normal=unit(n),g=groups.get(mat)||{pos:[],nor:[],joints:[],weights:[],motion:[],clothMotion:[],twistMotion:[],normalMotion:[],clothNormal:[],twistNormal:[],colors:[],uv:[]};groups.set(mat,g);for(let i=0;i<pts.length;i++){const v=pts[i];g.pos.push(...v);const n=normals?.[i];g.nor.push(...(n?unit(meshWorld.a.map(x=>dot(x,n))):normal));const bind=[a,b,c][i],hip=p('hips'),head=p('head'),y=dot(sub(bind,motionPart==='hair'?head:hip),up)/sc;
 if(motionPart==='cloth'||motionPart==='tabard'){const w=clothWeights(y,motionPart==='tabard');g.joints.push(get('hips').i,get(bone).i,0,0);g.weights.push(1-w,w,0,0);}else if(motionPart==='boot'&&f.bones.has(bone.replace('Foot','Toes'))){const toe=bone.replace('Foot','Toes'),w=bootToeBlend(dot(sub(bind,p(bone)),front)/sc);g.joints.push(get(bone).i,get(toe).i,0,0);g.weights.push(1-w,w,0,0);}else{g.joints.push(get(bone).i,0,0,0);g.weights.push(1,0,0,0);}
 const depth=dot(sub(bind,motionPart==='hair'?head:hip),front)/sc,x=dot(sub(bind,motionPart==='hair'?head:hip),left)/sc;
 const cloth=motionPart==='cloth'||motionPart==='tabard',isHair=motionPart==='hair',origin=isHair?head:hip,baseNormal=g.nor.slice(-3);
 function warpLocal(q,mode){
 const world=point(meshWorld,q),rel=sub(world,origin),[xx,yy,zz]=[left,up,front].map(a=>dot(rel,a)/sc);
 let d=[0,0,0];
 if(isHair&&mode==='hair'){const t=Math.max(0,Math.min(1,(-zz-.045)/.10))*Math.max(0,Math.min(1,(.14-yy)/.20));d=[.031*t*t,.007*t*t,.019*t*t];}
 if(cloth&&mode!=='hair')d=fabricDelta(xx,yy,zz,motionPart,mode);
 return inversePoint(meshWorld,add(world,add(mul(left,d[0]*sc),add(mul(up,d[1]*sc),mul(front,d[2]*sc)))));
 }
 for(const [mode,positions,normals] of [['hair',g.motion,g.normalMotion],['sway',g.clothMotion,g.clothNormal],['twist',g.twistMotion,g.twistNormal]]){
 const active=mode==='hair'?isHair:cloth;if(!active){positions.push(0,0,0);normals.push(0,0,0);continue;}
 const warp=q=>warpLocal(q,mode);positions.push(...sub(warp(v),v));normals.push(...sub(warpedNormal(v,baseNormal,warp),baseNormal));
 }const uv=uvs?.[i]||[x*5+.5,1-y*3];g.uv.push(...uv);
 const shade=mat.startsWith('hair')?.89+.10*Math.sin(x*48+depth*22+y*17)**2:mat==='silk'||mat==='silkShade'?.86+.14*Math.sin(x*42+depth*24)**2:1;g.colors.push(shade,shade,shade,1);}}
 function quad(m,b,a,c,d,e){const q=uvQuad;uvQuad=null;tri(m,b,a,c,d,undefined,q&&[q[0],q[1],q[2]]);tri(m,b,a,d,e,undefined,q&&[q[0],q[2],q[3]]);}
 function smoothQuad(m,b,a,c,d,e,na,nc,nd,ne){const q=uvQuad;uvQuad=null;tri(m,b,a,c,d,[na,nc,nd],q&&[q[0],q[1],q[2]]);tri(m,b,a,d,e,[na,nd,ne],q&&[q[0],q[2],q[3]]);}
 function patchUV(i,k,rows,cols){uvQuad=[[k/cols,i/rows],[(k+1)/cols,i/rows],[(k+1)/cols,(i+1)/rows],[k/cols,(i+1)/rows]];}
 function shell(m,b,o,axis,a,c,rings,sides=20,start=0,sweep=Math.PI*2){
 const rows=rings.map(([y,rx,rz])=>Array.from({length:sides+1},(_,i)=>{const t=start+sweep*i/sides;return add(o,add(mul(axis,y*sc),add(mul(a,Math.cos(t)*rx*sc),mul(c,Math.sin(t)*rz*sc))));}));
 const normals=rings.map(([y,rx,rz],k)=>Array.from({length:sides+1},(_,i)=>{const t=start+sweep*i/sides,prev=rings[Math.max(0,k-1)],next=rings[Math.min(rings.length-1,k+1)],dy=next[0]-prev[0],drx=next[1]-prev[1],drz=next[2]-prev[2];const radial=add(mul(a,Math.cos(t)/Math.max(rx,.001)),mul(c,Math.sin(t)/Math.max(rz,.001)));const slope=-(Math.cos(t)**2*drx/Math.max(rx,.001)+Math.sin(t)**2*drz/Math.max(rz,.001))/Math.max(dy,.0001);return unit(add(radial,mul(axis,slope)));}));
 for(let k=0;k<rows.length-1;k++)for(let i=0;i<sides;i++){patchUV(k,i,rows.length-1,sides);smoothQuad(m,b,rows[k][i],rows[k][i+1],rows[k+1][i+1],rows[k+1][i],normals[k][i],normals[k][i+1],normals[k+1][i+1],normals[k+1][i]);}
 }
 function gridNormals(rows,closed=false){return rows.map((row,i)=>row.map((_,k)=>{const m=row.length-1,k0=closed?(k%m+m-1)%m:Math.max(0,k-1),k1=closed?(k+1)%m:Math.min(m,k+1),du=sub(row[k1],row[k0]),dv=sub(rows[Math.min(rows.length-1,i+1)][k],rows[Math.max(0,i-1)][k]),n=cross(du,dv);return len(n)>1e-9?unit(n):front;}));}
 function frame(a,b){const axis=unit(sub(b,a));let x=cross(axis,front);if(len(x)<.01)x=cross(axis,left);x=unit(x);return [axis,x,unit(cross(axis,x))];}
 function leaf(b,o,a,c,n,l,w,material='leaf'){
 const rows=[],normals=[],steps=9,cols=6;
 for(let i=0;i<=steps;i++){const t=i/steps,width=w*Math.max(.007,Math.sin(Math.PI*t)**.78)*.5;const row=[],ns=[];for(let k=0;k<=cols;k++){const u=k/cols*2-1;const z=w*.23*Math.sin(Math.PI*t)*(1-u*u);row.push(add(o,add(mul(a,u*width*sc),add(mul(c,l*t*sc),mul(n,z*sc)))));ns.push(unit(add(n,add(mul(a,u*.65),mul(c,-.20*Math.cos(Math.PI*t))))));}rows.push(row);normals.push(ns);}
 for(let i=0;i<steps;i++)for(let k=0;k<cols;k++){const mat=(k===0||k===cols-1||i===steps-1)&&material!=='petal'?'edge':material;patchUV(i,k,steps,cols);smoothQuad(mat,b,rows[i][k],rows[i][k+1],rows[i+1][k+1],rows[i+1][k],normals[i][k],normals[i][k+1],normals[i+1][k+1],normals[i+1][k]);}
 }
 function gem(b,o,a,c,n,w,l,material='gem'){
 if(!tailored){const pts=[add(o,mul(c,l*sc)),add(o,mul(a,w*sc)),add(o,mul(c,-l*sc)),add(o,mul(a,-w*sc))],tip=add(o,mul(n,w*.65*sc));for(let i=0;i<4;i++)tri(material,b,pts[i],pts[(i+1)%4],tip);return;}
 const rows=[0,.13,.54].map((z,i)=>Array.from({length:8},(_,k)=>{const t=k*Math.PI/4,r=[.94,1,.57][i];return add(o,add(add(mul(a,Math.sin(t)*w*r*sc),mul(c,Math.cos(t)*l*r*sc)),mul(n,z*w*sc)));}));
 for(let k=0;k<8;k++){const q=(k+1)%8;quad(material,b,rows[0][k],rows[0][q],rows[1][q],rows[1][k]);quad(material,b,rows[1][k],rows[1][q],rows[2][q],rows[2][k]);tri(material,b,rows[2][k],rows[2][q],add(o,mul(n,.55*w*sc)));}
 }
 // Small raised metal cords. A continuous tube follows the drawn ornament.
 function cord(mat,b,points,r=.003,sides=7){
 const rows=[],ns=[];for(let i=0;i<points.length;i++){const tangent=unit(sub(points[Math.min(i+1,points.length-1)],points[Math.max(0,i-1)]));let a=cross(tangent,front);if(len(a)<.01)a=cross(tangent,left);a=unit(a);const v=unit(cross(tangent,a));const row=[],norm=[];for(let k=0;k<=sides;k++){const t=k/sides*Math.PI*2,n=add(mul(a,Math.cos(t)),mul(v,Math.sin(t)));row.push(add(points[i],mul(n,r*sc)));norm.push(n);}rows.push(row);ns.push(norm);}
 for(let i=0;i<rows.length-1;i++)for(let k=0;k<sides;k++)smoothQuad(mat,b,rows[i][k],rows[i][k+1],rows[i+1][k+1],rows[i+1][k],ns[i][k],ns[i][k+1],ns[i+1][k+1],ns[i+1][k]);
 }
 function cabochon(b,o,a,v,n,w,h,depth,material='amber'){shell('bronze',b,o,n,a,v,[[0,w*1.12,h*1.12],[.003,w*1.15,h*1.15],[.006,w*1.05,h*1.05]],24);shell('edge',b,o,n,a,v,[[.004,w*1.04,h*1.04],[.007,w*1.09,h*1.09],[.009,w,h]],24);shell(material,b,add(o,mul(n,.006*sc)),n,a,v,cabochonProfile(w,h,depth),24);}
 function oval(mat,b,o,a,v,rx,ry,r=.003){const pts=Array.from({length:25},(_,i)=>{const t=i/24*Math.PI*2;return add(o,add(mul(a,Math.cos(t)*rx*sc),mul(v,Math.sin(t)*ry*sc)));});cord(mat,b,pts,r,6);}
 if(femaleFoundation){
 const hip=p('hips'),neck=f.bones.has('neck')?p('neck'):p('head'),sp=p('spine'),ch=f.bones.has('upperChest')?p('upperChest'):f.bones.has('chest')?p('chest'):mix(sp,neck,.60),tb=f.bones.has('upperChest')?'upperChest':f.bones.has('chest')?'chest':'spine',d=len(sub(neck,hip))/sc;
 if(!tailored){shell('cloth','hips',hip,up,left,front,[[-.077,.100,.071],[-.035,.113,.080],[.020,.108,.075],[.055,.088,.061]],32);
 shell('cloth','spine',hip,up,left,front,[[.035,.095,.066],[.09,.086,.060],[d*.47,.092,.065]],32);
 shell('ivory',tb,hip,up,left,front,[[d*.39,.091,.069],[d*.55,.111,.089],[d*.73,.108,.082],[d*.88,.081,.057]],32);
 shell('gold',tb,hip,up,left,front,[[d*.40,.094,.072],[d*.43,.097,.075]],32);
 shell('edge',tb,hip,up,left,front,[[d*.82,.094,.063],[d*.86,.087,.060]],32);}
 for(const sign of [-1,1]){
 if(!tailored)leaf('spine',at(hip,sign*.052,.045,.070),left,unit(add(up,mul(left,sign*.20))),front,.115,.061,'gold');
 if(!tailored)leaf(tb,at(ch,sign*.060,.016,.082),left,unit(add(up,mul(left,sign*.20))),front,.071,.062,'ivory');
 }
 for(const side of ['left','right']){
 const thigh=side+'UpperLeg',shin=side+'LowerLeg',foot=side+'Foot';
 const [a,x,z]=frame(p(thigh),p(shin)),l=len(sub(p(shin),p(thigh)))/sc;
 if(!tailored){shell('cloth',thigh,p(thigh),a,x,z,[[-.025,.068,.068],[.020,.073,.073],[l*.38,.060,.060],[l*.48,.053,.052]],24);
 shell('edge',thigh,p(thigh),a,x,z,[[l*.44,.056,.055],[l*.49,.056,.055]],24);}
 const [b,y,w]=frame(p(shin),p(foot)),n=len(sub(p(foot),p(shin)))/sc;
 if(!tailored)shell('dark',shin,p(shin),b,y,w,[[.015,.054,.051],[n*.45,.052,.048],[n*.91,.038,.038],[n*1.02,.040,.040]],24);
 const ankle=p(foot),toe=f.bones.has(side+'Toes')?p(side+'Toes'):add(ankle,mul(front,.082*sc)),fl=len(sub(toe,ankle))/sc;
 const fa=unit(sub(toe,ankle));let sa=cross(up,fa);if(len(sa)<.01)sa=left;sa=unit(sa);const va=unit(cross(fa,sa));
 if(!tailored)shell('dark',foot,ankle,fa,sa,va,[[-.038,.030,.034],[0,.044,.041],[fl*.65,.047,.028],[fl*1.25,.037,.019],[fl*1.45,.007,.007]],24);else {
 const sides=28,local=bootSections(side==='left'?1:-1,sides),rows=local.map(row=>row.map(q=>at(ankle,...q))),ns=gridNormals(rows,true);
 motionPart='boot';
 for(let i=0;i<rows.length-1;i++)for(let k=0;k<sides;k++){patchUV(i,k,rows.length-1,sides);smoothQuad(bootMaterial(i,k,sides),foot,rows[i][k],rows[i][k+1],rows[i+1][k+1],rows[i+1][k],ns[i][k],ns[i][k+1],ns[i+1][k+1],ns[i+1][k]);}
 for(const i of [0,rows.length-1]){const center=rows[i].slice(0,-1).reduce(add).map(x=>x/sides);for(let k=0;k<sides;k++)tri('bronze',foot,center,rows[i][k],rows[i][k+1]);}
 motionPart=null;
 // Overlapping ankle cuff bridges the donor calf to the replacement boot.
 shell('dark',foot,ankle,up,left,front,[[-.030,.029,.034],[-.016,.028,.031],[.005,.025,.030],[.019,.024,.028]],28);
 shell('edge',foot,ankle,up,left,front,[[.013,.025,.029],[.017,.026,.030],[.021,.025,.029]],28);
 }
 if(!tailored)leaf(foot,at(ankle,0,-.016,.022),left,front,up,.095,.075,'gold');// Tailored boot has integrated toe plating and no floating leaf appliques.
 const sign=side==='left'?1:-1,origin=at(hip,sign*.075,.046,-.058);
 motionPart='cloth';
 const fabric=(t,u)=>at(hip,...silkPoint(sign,t,u));
 const rows=Array.from({length:19},(_,i)=>Array.from({length:11},(_,k)=>fabric(i/18,k/5-1)));
 const silkNormals=gridNormals(rows);for(let i=0;i<18;i++)for(let k=0;k<10;k++){const mat=k===0||k===9||i===17?'edge':'silk';patchUV(i,k,18,10);smoothQuad(mat,thigh,rows[i][k],rows[i][k+1],rows[i+1][k+1],rows[i+1][k],silkNormals[i][k],silkNormals[i][k+1],silkNormals[i+1][k+1],silkNormals[i+1][k]);}
 if(!tailored){/* Embroidery is authored in the Mango silk texture for the fitted clone. */}
 if(tailored){
 motionPart='tabard';
 // Front split tabard panels are rooted in the belt and curve along each thigh.
 // The tabard uses a source-surface projection rather than a free-floating plane.
 const panel=(t,u,raise=0)=>{const w=.035*(1-.62*t)+.006,x=sign*(.060+.023*t)+u*w,y=.045-.225*t-.013*u*u*t,z=.069+.012*Math.sin(Math.PI*t)+.007*Math.cos(u*Math.PI)*Math.sin(t*Math.PI),surface=bodyFit.depth(x,y);return at(hip,x,y,Math.max(z,surface===null?z:surface+.015)+raise);};
 const grid=Array.from({length:15},(_,i)=>Array.from({length:9},(_,k)=>panel(i/14,k/4-1)));
 const tabardNormals=gridNormals(grid);for(let i=0;i<14;i++)for(let k=0;k<8;k++){patchUV(i,k,14,8);smoothQuad(k===0||k===7||i===13?'edge':'tabard',thigh,grid[i][k],grid[i][k+1],grid[i+1][k+1],grid[i+1][k],tabardNormals[i][k],tabardNormals[i][k+1],tabardNormals[i+1][k+1],tabardNormals[i+1][k]);}
 // Tabard botanical embroidery is baked in its dedicated UV texture.
 }
 motionPart=null;
 }
 // Sculpted dome with raised hairline: exposed eyes, brows and cheeks.
 const head=p('head'),hairRows=[],hairNormals=[],segments=40;
 for(let i=0;i<=12;i++){const t=i/12,row=[],ns=[];for(let k=0;k<=segments;k++){const a=k/segments*Math.PI*2,xyz=tailored?scalpPoint(a,t,0,bodyFit):[Math.cos(a)*.057*Math.max(.004,Math.cos(t*Math.PI/2)),.04+.103*Math.sin(t*Math.PI/2),-.011+Math.sin(a)*.065*Math.max(.004,Math.cos(t*Math.PI/2))];row.push(at(head,...xyz));const q=unit([xyz[0]/.053,(xyz[1]-.071)/.072,(xyz[2]+.006)/.065]);ns.push(unit(add(add(mul(left,q[0]),mul(up,q[1])),mul(front,q[2]))));}hairRows.push(row);hairNormals.push(ns);}
 for(let i=0;i<12;i++)for(let k=0;k<segments;k++){patchUV(i,k,12,segments);smoothQuad('hair','head',hairRows[i][k],hairRows[i][k+1],hairRows[i+1][k+1],hairRows[i+1][k],hairNormals[i][k],hairNormals[i][k+1],hairNormals[i+1][k+1],hairNormals[i+1][k]);}
 if(tailored){
 // Swept sculpted crown sections replace the helmet-like smooth dome silhouette.
 const count=16,steps=12,cols=5;
 for(let n=0;n<count;n++){
 const rows=[],normals=[];
 for(let i=0;i<=steps;i++){const t=i/steps,row=[],nr=[];for(let k=0;k<=cols;k++){const u=k/cols*2-1,q=crownLock(n,count,t,u,bodyFit);row.push(at(head,...q));const norm=unit([q[0]/.053,(q[1]-.071)/.072,(q[2]+.006)/.065]);nr.push(unit(add(add(mul(left,norm[0]),mul(up,norm[1])),mul(front,norm[2]))));}rows.push(row);normals.push(nr);}
 for(let i=0;i<steps;i++)for(let k=0;k<cols;k++){patchUV(i,k,steps,cols);smoothQuad(n%5===0?'hairLight':'hair','head',rows[i][k],rows[i][k+1],rows[i+1][k+1],rows[i+1][k],normals[i][k],normals[i][k+1],normals[i+1][k+1],normals[i+1][k]);}
 }
 }
 function spline(points,t){const x=t*(points.length-1),i=Math.min(points.length-2,Math.floor(x)),u=x-i,p0=points[Math.max(0,i-1)],p1=points[i],p2=points[i+1],p3=points[Math.min(points.length-1,i+2)];return p1.map((v,k)=>.5*((2*v)+(-p0[k]+p2[k])*u+(2*p0[k]-5*v+4*p2[k]-p3[k])*u*u+(-p0[k]+3*v-3*p2[k]+p3[k])*u*u*u));}
 function strand(points,radii,mat,steps=20,sides=10){
 const centers=Array.from({length:steps+1},(_,i)=>at(head,...spline(points,i/steps))),rings=[],ns=[];
 for(let i=0;i<=steps;i++){const tangent=unit(sub(centers[Math.min(i+1,steps)],centers[Math.max(0,i-1)]));let a=cross(tangent,left);if(len(a)<.01)a=cross(tangent,front);a=unit(a);const b=unit(cross(tangent,a)),radius=Math.max(.0005,spline(radii.map(r=>[r]),i/steps)[0]);const row=[],norm=[];for(let k=0;k<=sides;k++){const t=k*Math.PI*2/sides;row.push(add(centers[i],add(mul(a,Math.cos(t)*radius*sc),mul(b,Math.sin(t)*radius*sc*.74))));norm.push(unit(add(mul(a,Math.cos(t)),mul(b,Math.sin(t)/.74))));}rings.push(row);ns.push(norm);}
 for(let i=0;i<steps;i++)for(let k=0;k<sides;k++){patchUV(i,k,steps,sides);smoothQuad(mat,'head',rings[i][k],rings[i][k+1],rings[i+1][k+1],rings[i+1][k],ns[i][k],ns[i][k+1],ns[i+1][k+1],ns[i+1][k]);}
 }
 motionPart='hair';for(let i=0;i<11;i++){const t=(i-5)/5,sw=.019*Math.sin(t*2.5),curl=.017*Math.sin(t*3.2);strand([[t*.015,.126,-.040],[t*.021+.010,.152+.020*Math.cos(t*1.9),-.068],[t*.034+.027,.150+.012*Math.cos(t*2.1),-.115],[t*.047+.036,.095+sw,-.157],[t*.053+.040,-.005+sw,-.178],[t*.063+.035,-.108+sw,-.155],[t*.078+.018+curl,-.215+sw-.025*Math.cos(t*2.6),-.115-.032*Math.sin(t*2.2)],[t*.091+.005+curl,-.245+sw,-.083-.026*Math.sin(t*2.2)]],[.010,.018,.022,.024,.020,.013,.007,.0008],i%5===0?'hairLight':i===5?'hairDark':'hair',18,9);}if(tailored){for(const sign of [-1,1])strand([[sign*.022,.132,-.064],[sign*.044,.149,-.103],[sign*.061,.093,-.149],[sign*.074,-.025,-.173],[sign*.087,-.141,-.140],[sign*.077,-.224,-.094]],[.006,.009,.010,.008,.004,.0006],'hairLight',18,8);}motionPart=null;
 for(const sign of [-1,1])for(let i=0;i<4;i++){const q=i*.004,part=sign===1?.009:-.007;strand([[part+sign*.006,.139,.018],[part+sign*(.024+q),.132,.043],[sign*(.037+q),.117,.058],[sign*(.052+q),.088,.054],[sign*(.059+q),.046,.039],[sign*(.054+q),.008-(sign===1?.022:0),.015]],[.006,.010,.010,.009,.005,.0007],i===2?'hairLight':'hair',16,9);}
 shell('gold','head',at(head,0,.13,-.066),up,left,front,[[0,.022,.023],[.003,.025,.026],[.010,.025,.026],[.013,.022,.023]],24);
 // Golden blossom and leaf ornament, offset from the face.
 const flower=at(head,.045,.121,.063),fn=unit(add(mul(left,.45),front)),fu=unit(cross(fn,up));for(let i=0;i<5;i++){const a=i*Math.PI*2/5,dir=unit(add(mul(up,Math.cos(a)),mul(fu,Math.sin(a))));leaf('head',flower,unit(cross(fn,dir)),dir,fn,.025,.023,'petal');}gem('head',add(flower,mul(fn,.009*sc)),fu,up,fn,.007,.008,'amber');for(const sign of [-1,1])oval('gold','head',at(head,sign*.060,.023,.002),front,up,.012,.018,.0025);

 }

 if(!weaponOnly){
 const torso=femaleFoundation&&f.bones.has('upperChest')?'upperChest':f.bones.has('chest')?'chest':'spine',ch=p(torso),hip=p('hips'),neck=f.bones.has('neck')?p('neck'):p('head'),tl=len(sub(neck,hip))/sc;
 if(!tailored)shell('dark',torso,ch,up,left,front,[[-tl*.20,.092,.060],[tl*.02,.111,.075],[tl*.20,.096,.065]],16,-.20,Math.PI+.40);
 if(!tailored){leaf(torso,at(ch,0,-.005,.077),left,up,front,.10,.19,'ivory');leaf(torso,at(ch,0,.075,.082),left,mul(up,-1),front,.105,.075,'gold');gem(torso,at(ch,0,.035,.100),left,up,front,.018,.027);}else{
 // The native bodice is now the breastplate; no rigid floating chest appliques.
 const center=at(ch,0,-.012,.067);cabochon(torso,center,left,up,front,.009,.014,.007,'gem');
 const neckBone=f.bones.has('neck')?'neck':torso;
 shell('dark',neckBone,neck,up,left,front,[[-.007,.038,.034],[.014,.036,.032],[.032,.033,.030]],24);
 shell('gold',neckBone,neck,up,left,front,[[.010,.037,.033],[.016,.039,.035],[.021,.036,.032]],24);
 }
 if(!tailored){shell('dark','hips',hip,up,left,front,[[-.037,.104,.068],[-.012,.108,.073],[.012,.098,.065]],16);shell('gold','hips',hip,up,left,front,[[-.025,.110,.075],[-.013,.114,.079],[.004,.105,.072]],16);gem('hips',at(hip,0,-.011,.087),left,up,front,.028,.037);}else{
 const waist=at(hip,0,.062,.009);
 shell('bronze','hips',waist,up,left,front,[[-.017,.101,.072],[-.009,.102,.074],[.009,.097,.071],[.018,.094,.068]],32);
 for(const y of [-.018,.013])shell('gold','hips',waist,up,left,front,[[y,.103,.075],[y+.003,.106,.078],[y+.007,.102,.074]],32);
 const o=at(waist,0,-.005,.077);cabochon('hips',o,left,up,front,.022,.030,.014,'amber');
 for(const s of [-1,1]){for(let i=0;i<2;i++){const q=at(waist,s*(.019+.023*i),.005-.014*i,.076-.009*i);leaf('hips',q,up,unit(add(mul(left,s),mul(up,.30-i*.48))),front,.055,.030,i?'gold':'leaf');}leaf('hips',at(waist,s*.034,-.014,.073),left,unit(add(mul(up,-1),mul(left,s*.55))),front,.068,.036,'gold');}
 }
 for(const [side,sign] of [['left',1],['right',-1]]){
 const shoulder=side+'UpperArm',elbow=side+'LowerArm',hand=side+'Hand',thigh=side+'UpperLeg',shin=side+'LowerLeg',foot=side+'Foot';
 const [ua,ux,uz]=frame(p(shoulder),p(elbow)),[fa,fx,fz]=frame(p(elbow),p(hand)),[la,lx,lz]=frame(p(shin),p(foot)),sz=sign===1?1:.66;
 if(tailored){
 const origin=p(shoulder),profile=pauldronProfile(sz);
 shell('gold',shoulder,origin,ua,ux,uz,profile,28);
 // Rounded proximal cap and overlapping lower lames hide the open primitive cup.
 for(const [i,t] of [.018,.043].entries()){const rr=(.060-i*.009)*sz;shell('bronze',shoulder,origin,ua,ux,uz,[[t,rr*.96,rr*.88],[t+.004,rr,rr*.92],[t+.014,rr*.91,rr*.83]],24,-.24,Math.PI*1.48);shell('edge',shoulder,origin,ua,ux,uz,[[t+.010,rr*.94,rr*.86],[t+.014,rr*.96,rr*.88],[t+.017,rr*.90,rr*.82]],24,-.24,Math.PI*1.48);}
 const crown=at(origin,sign*.019,.023,.047);cabochon(shoulder,crown,left,up,front,.023*sz,.028*sz,.012*sz,'amber');
 leaf(shoulder,at(origin,sign*.033,.010,.039),up,mul(left,sign),front,.040*sz,.026*sz,'leaf');
 }else{ shell('gold',shoulder,p(shoulder),ua,ux,uz,[[-.022,.036*sz,.038*sz],[-.012,.046*sz,.045*sz],[.008,.055*sz,.052*sz],[.032,.052*sz,.049*sz],[.060,.040*sz,.037*sz],[.078,.032*sz,.031*sz]],24);if(tailored){for(const [i,t] of [.006,.030,.052].entries()){const r=(.060-i*.009)*sz; shell(i===1?'bronze':'edge',shoulder,p(shoulder),ua,ux,uz,[[t,r,r*.91],[t+.006,r*1.015,r*.93],[t+.014,r*.91,r*.83]],24,-.24,Math.PI*1.48);}const crown=at(p(shoulder),sign*.025,.032,.044);gem(shoulder,crown,left,up,front,.024*sz,.031*sz,'gold');gem(shoulder,add(crown,mul(front,.014*sc)),left,up,front,.017*sz,.022*sz,'amber');}
 leaf(shoulder,at(p(shoulder),sign*.014,.042,.012),front,mul(left,sign),up,.075*sz,.075,'leaf');
 leaf(shoulder,at(p(shoulder),sign*.025,.032,.034),up,mul(left,sign),front,.067*sz,.064*sz,'gold');
 if(femaleFoundation){for(let i=0;i<3;i++){const o=at(p(shoulder),sign*(.018+i*.015),.024-i*.011,.030);leaf(shoulder,o,unit(add(up,mul(left,sign*.18))),unit(add(mul(left,sign),mul(up,-.45))),front,.047*sz,.036*sz,i===2?'bronze':'gold');}if(!tailored)gem(shoulder,at(p(shoulder),sign*.035,.052,.038),front,up,mul(left,sign),.019,.025);}
}
 const fl=len(sub(p(hand),p(elbow)))/sc;
 shell('dark',elbow,p(elbow),fa,fx,fz,[[fl*.19,.033,.031],[fl*.80,.027,.026]],12);
 shell('gold',elbow,p(elbow),fa,fx,fz,[[fl*.19,.034,.033],[fl*.25,.040,.037],[fl*.38,.042,.036],[fl*.60,.036,.033],[fl*.80,.030,.029],[fl*.88,.028,.027]],24);
 shell('edge',elbow,p(elbow),fa,fx,fz,[[fl*.80,.031,.031],[fl*.87,.033,.033]],12);
 leaf(elbow,add(mix(p(elbow),p(hand),.24),mul(front,.038*sc)),fx,fa,front,fl*.65,.041,'ivory');if(tailored){const o=add(mix(p(elbow),p(hand),.36),mul(front,.047*sc));cabochon(elbow,o,fx,fa,front,.008,.012,.005,'amber');}
 const sl=len(sub(p(foot),p(shin)))/sc;
 if(!tailored)shell('dark',shin,p(shin),la,lx,lz,[[sl*.05,.049,.046],[sl*.45,.049,.043],[sl*.88,.032,.033]],12);
 if(!tailored)shell('gold',shin,p(shin),la,lx,lz,[[sl*.05,.052,.050],[sl*.16,.055,.054],[sl*.67,.040,.038],[sl*.92,.035,.034]],12,-.2,Math.PI+.4);
 leaf(shin,add(mix(p(shin),p(foot),.07),mul(front,.047*sc)),lx,la,front,sl*.77,.069,'ivory');if(tailored){leaf(shin,add(mix(p(shin),p(foot),.025),mul(front,.051*sc)),lx,la,front,sl*.24,.072,'gold');leaf(shin,add(mix(p(shin),p(foot),.20),mul(front,.056*sc)),lx,la,front,sl*.58,.024,'gold');}if(femaleFoundation){const q=mix(p(shin),p(foot),.12);cord('gold',shin,[add(q,mul(front,.052*sc)),at(q,sign*.024,-.050,.050),at(q,sign*.019,-.125,.038),add(mix(p(shin),p(foot),.86),mul(front,.038*sc))],.004,7);}gem(shin,add(mix(p(shin),p(foot),.08),mul(front,.060*sc)),left,up,front,.012,.018);
 if(!tailored)leaf(thigh,at(hip,sign*.081,-.016,.040),front,unit(add(mul(up,-1),mul(left,sign*.28))),mul(left,sign),.14,.092,'gold');else for(let k=0;k<3;k++){leaf(thigh,at(hip,sign*(.079+k*.012),.020-k*.029,.061),left,unit(add(mul(up,-1),mul(left,sign*.24))),front,.105-k*.012,.072-k*.009,k===1?'leaf':'gold');}
 if(!tailored)leaf(thigh,at(hip,sign*.093,-.033,-.04),left,unit(add(mul(up,-1),mul(front,-.22))),mul(front,-1),.29,.112,'silk');
 if(!tailored)leaf(thigh,at(hip,sign*.092,-.052,-.045),left,mul(up,-1),mul(front,-1),.21,.057,'leaf');
 }
 const head=p('head');if(!tailored){leaf('head',at(head,.055,.085,-.01),front,unit(add(up,mul(left,.65))),left,.10,.052,'leaf');leaf('head',at(head,.044,.082,.01),front,unit(add(up,mul(left,.24))),left,.075,.045,'gold');}else{leaf('head',at(head,.041,.117,.044),front,unit(add(up,mul(left,.65))),left,.043,.024,'leaf');leaf('head',at(head,.039,.121,.041),front,unit(add(up,mul(left,-.40))),left,.041,.021,'leaf');}
 }
 const b='rightHand',wrist=p(b),handDir=unit(sub(wrist,p('rightLowerArm'))),grip=add(wrist,mul(handDir,(femaleFoundation?.042:.022)*sc));
 let axis=sub(front,mul(handDir,dot(front,handDir)));if(len(axis)<.01)axis=sub(up,mul(handDir,dot(up,handDir)));axis=unit(axis);let curve=unit(cross(handDir,axis));
 const theta=swordAngle*Math.PI/180,ax=add(mul(axis,Math.cos(theta)),mul(curve,Math.sin(theta)));curve=add(mul(curve,Math.cos(theta)),mul(axis,-Math.sin(theta)));axis=ax;let thick=unit(cross(axis,curve));if(femaleFoundation){const roll=Math.PI*.42,next=add(mul(curve,Math.cos(roll)),mul(thick,Math.sin(roll)));thick=unit(cross(axis,next));curve=unit(next);}
 shell('dark',b,grip,axis,curve,thick,[[-.075,.018,.018],[.035,.018,.018]],10);
 for(let i=0;i<6;i++){const y=-.07+i*.017;shell('gold',b,grip,axis,curve,thick,[[y,.019,.019],[y+.005,.019,.019]],10);}
 shell('edge',b,grip,axis,curve,thick,[[-.087,.023,.023],[-.075,.026,.026],[-.062,.021,.021]],10);
 shell('gold',b,grip,axis,curve,thick,[[.026,.034,.026],[.047,.060,.025],[.068,.038,.020]],12);
 leaf(b,add(grip,mul(axis,.043*sc)),axis,curve,thick,.095,.053,'leaf');leaf(b,add(grip,mul(axis,.043*sc)),axis,mul(curve,-1),thick,.074,.041,'gold');
 gem(b,add(add(grip,mul(axis,.05*sc)),mul(thick,.029*sc)),curve,axis,thick,.023,.026);if(femaleFoundation){for(const sign of [-1,1]){leaf(b,add(grip,mul(axis,.04*sc)),axis,mul(curve,sign),thick,.11,.057,'gold');leaf(b,add(add(grip,mul(axis,.075*sc)),mul(curve,sign*.028*sc)),curve,axis,thick,.09,.04,'leaf');}shell('amber',b,grip,axis,curve,thick,[[.034,.028,.025],[.047,.034,.030],[.063,.025,.020]],20);}
 const profile=femaleFoundation?[[.065,0,.021],[.09,.003,.042],[.13,.006,.061],[.18,.015,.073],[.23,.031,.080],[.28,.055,.080],[.33,.090,.073],[.38,.135,.061],[.42,.187,.045],[.45,.242,.026],[.467,.299,.001]]:[[.065,0,.019],[.09,.003,.036],[.135,.006,.047],[.19,.015,.052],[.25,.03,.055],[.31,.053,.056],[.37,.085,.052],[.43,.128,.043],[.48,.18,.031],[.52,.235,.018],[.56,.29,.001]];
 const sections=profile.map(([y,x,w])=>{const center=add(grip,add(mul(axis,y*sc),mul(curve,x*sc)));return [-1,-.68,0,.68,1].map((k,i)=>add(center,add(mul(curve,k*w*sc),mul(thick,(i===0||i===4?0:i===2?.013:.009)*sc))));});
 if(!tailored){for(let i=0;i<sections.length-1;i++)for(let k=0;k<4;k++){const mat=k===0||k===3?'edge':k===1?'nectar':'gold',a=sections[i][k],c=sections[i][k+1],d=sections[i+1][k+1],e=sections[i+1][k];quad(mat,b,a,c,d,e);const mirror=v=>sub(v,mul(thick,2*dot(sub(v,grip),thick)));quad(mat,b,mirror(e),mirror(d),mirror(c),mirror(a));}}
 else{
 const rows=bladeSections().map(row=>row.map(([x,y,z])=>add(grip,add(mul(curve,x*sc),add(mul(axis,y*sc),mul(thick,z*sc))))));
 const mirror=v=>sub(v,mul(thick,2*dot(sub(v,grip),thick)));
 for(let i=0;i<rows.length-1;i++)for(let k=0;k<6;k++){
 const mat=k===0||k===5?'bladeEdge':k===1||k===4?'edge':'bladeMetal',a=rows[i][k],c=rows[i][k+1],d=rows[i+1][k+1],e=rows[i+1][k];
 patchUV(i,k,rows.length-1,6);quad(mat,b,a,c,d,e);
 uvQuad=[[k/6,(i+1)/(rows.length-1)],[(k+1)/6,(i+1)/(rows.length-1)],[(k+1)/6,i/(rows.length-1)],[k/6,i/(rows.length-1)]];quad(mat,b,mirror(e),mirror(d),mirror(c),mirror(a));
 }
 for(const i of [0,rows.length-1])for(let k=0;k<6;k++)quad('bladeMetal',b,rows[i][k],rows[i][k+1],mirror(rows[i][k+1]),mirror(rows[i][k]));
 }
 if(femaleFoundation){const centerline=profile.slice(1,-1).map(([y,x])=>add(grip,add(mul(axis,y*sc),add(mul(curve,x*sc),mul(thick,.015*sc)))));if(!tailored)cord('filigree',b,centerline,.0025,6);for(const face of [-1,1]){const o=add(grip,add(mul(axis,.064*sc),mul(thick,face*.031*sc)));gem(b,o,curve,axis,mul(thick,face),.039,.049,'gold');gem(b,add(o,mul(thick,face*.018*sc)),curve,axis,mul(thick,face),.025,.034,'amber');}}
 const parts=[asset.bin];let offset=asset.bin.length;j.bufferViews||=[];j.accessors||=[];j.materials||=[];j.meshes||=[];
 function accessor(values,type,componentType,target=34962){const stride={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[type],bytes=Buffer.alloc(values.length*(componentType===5123?2:4));values.forEach((v,i)=>componentType===5123?bytes.writeUInt16LE(v,i*2):componentType===5125?bytes.writeUInt32LE(v,i*4):bytes.writeFloatLE(v,i*4));const pad=(4-offset%4)%4;if(pad){parts.push(Buffer.alloc(pad));offset+=pad;}const view=j.bufferViews.length;j.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length,target});parts.push(bytes);offset+=bytes.length;const a={bufferView:view,componentType,count:values.length/stride,type};if(type==='VEC3'){a.min=[Infinity,Infinity,Infinity];a.max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<values.length;i++){const k=i%3;a.min[k]=Math.min(a.min[k],values[i]);a.max[k]=Math.max(a.max[k],values[i]);}}return j.accessors.push(a)-1;}
 if(tailored)tailorBody(asset,j,f,PALETTE,accessor);
 const primitives=[];for(const [key,raw] of groups){const g=femaleFoundation&&tailored?weldEquipment(raw):raw;const [color,metal,rough,emissive]=PALETTE[key],material=j.materials.push({name:'Mango / '+key,doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[...color,1],metallicFactor:metal,roughnessFactor:rough},...(emissive?{emissiveFactor:emissive}:{})})-1;
 if(femaleFoundation&&tailored){
 const m=j.materials[material];if(['amber','gem','nectar','bladeEdge'].includes(key))m.extensions={KHR_materials_clearcoat:{clearcoatFactor:.75,clearcoatRoughnessFactor:.16}};
 if(['silk','tabard','ivory','cloth'].includes(key))m.extensions={...m.extensions,KHR_materials_sheen:{sheenColorFactor:key==='silk'?[.48,.15,.035]:[.25,.21,.16],sheenRoughnessFactor:.58}};
 }
 const primitive={material,attributes:{POSITION:accessor(g.pos,'VEC3',5126),NORMAL:accessor(g.nor,'VEC3',5126),JOINTS_0:accessor(g.joints,'VEC4',5123),WEIGHTS_0:accessor(g.weights,'VEC4',5126)}};if(femaleFoundation&&tailored){primitive.attributes.COLOR_0=accessor(g.colors,'VEC4',5126);primitive.attributes.TEXCOORD_0=accessor(g.uv,'VEC2',5126);primitive.indices=accessor(g.indices,'SCALAR',g.pos.length/3<=65536?5123:5125,34963);primitive.targets=[{POSITION:accessor(g.motion,'VEC3',5126),NORMAL:accessor(g.normalMotion,'VEC3',5126)},{POSITION:accessor(g.clothMotion,'VEC3',5126),NORMAL:accessor(g.clothNormal,'VEC3',5126)},{POSITION:accessor(g.twistMotion,'VEC3',5126),NORMAL:accessor(g.twistNormal,'VEC3',5126)}];}primitives.push(primitive);}
 if(femaleFoundation&&tailored)j.extensionsUsed=[...new Set([...(j.extensionsUsed||[]),'KHR_materials_clearcoat','KHR_materials_sheen'])];
 const src=j.nodes[f.meshNode],node={name:'Mango Golden Blade Equipment',mesh:j.meshes.push({name:'Golden Blade armor and saber',primitives,...(femaleFoundation&&tailored?{weights:[0,0,0],extras:{targetNames:['Mango ponytail follow-through','Mango silk sway','Mango silk twist']}}:{})})-1,skin:f.skin};
 for(const k of ['matrix','translation','rotation','scale'])if(src[k])node[k]=src[k].slice();
 const ni=j.nodes.push(node)-1,par=f.parents.get(f.meshNode);if(par!=null)j.nodes[par].children.push(ni);else for(const s of j.scenes||[])if(s.nodes?.includes(f.meshNode))s.nodes.push(ni);
 const pad=(4-offset%4)%4;if(pad)parts.push(Buffer.alloc(pad));const bin=Buffer.concat(parts);j.buffers=[{byteLength:bin.length}];j.extras={...j.extras,fruitLegendsMango:{revision:REVISION,armorScale,swordAngle,weaponOnly,femaleFoundation,tailored}};
 return {j,bin,triangles:[...groups.values()].reduce((n,g)=>n+g.pos.length/9,0)};
}
async function main(){
 const project=resolve(dirname(fileURLToPath(import.meta.url)),'..'),args=Object.fromEntries(process.argv.slice(2).map(a=>{const [k,v]=a.replace(/^--/,'').split('=');return [k,v??true];}));
 const source=resolve(project,'public/art/source-models/champions/mango-anime-trial.glb'),base=parseGLB(await readFile(source)),result=buildEquipment(base,{armorScale:Number(args.fit??1),swordAngle:Number(args.angle??0)}),bytes=encodeGLB(result),stats=inspectGLB(bytes);
 if(stats.triangles>45000||stats.bytes>25*1024*1024||!['idle','walk','attack','cast','guard','hit','death'].every(k=>stats.clips.includes('FL_'+k)))throw Error('Mango exceeds budget or animation contract');
 const out=resolve(project,'public/art/source-models/champions/mango-golden-blade.glb');await mkdir(dirname(out),{recursive:true});await writeFile(out,bytes);
 let manifest;try{manifest=JSON.parse(await readFile(resolve(project,'public/art/production/manifest.json'),'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
 if(manifest?.actors?.mango?.status==='approved'){console.log('Existing approved Mango preserved. Equipped source exported: '+out);return;}
 const run=spawnSync(process.execPath,[resolve(project,'tools/production-glb.mjs'),'mango',out,'--source=Broadside CC0 Golden; Quaternius CC0 animations; FruitLegends original Golden Blade equipment','--license=CC0-1.0 base and animations; original FruitLegends equipment',...['idle','walk','attack','cast','guard','hit','death'].map(k=>'--'+k+'=FL_'+k)],{cwd:project,stdio:'inherit'});
 if(run.error||run.status!==0)throw run.error||Error('Candidate staging failed');console.log('Added '+result.triangles+' equipment triangles. Preview Mango in Foundry and local art trial. Visual approval required.');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(e=>{console.error(e.message);process.exitCode=1;});
