import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {parseGLB,encodeGLB} from './prepare-dragon.mjs';
import {canonical} from './prepare-champions.mjs';
import {inspectGLB} from './production-glb.mjs';
export const REVISION='golden-blade-01';
export const PALETTE={gold:[[.91,.52,.09],.43,.30],edge:[[1,.79,.32],.36,.23],dark:[[.09,.035,.022],.12,.65],ivory:[[.87,.79,.60],.18,.46],leaf:[[.13,.34,.035],.22,.36],silk:[[.94,.23,.018],0,.55],nectar:[[1,.46,.025],.28,.22,[.70,.18,.012]],gem:[[.08,.57,.13],.32,.19,[.015,.11,.012]]};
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
 const meshNode=nodes.findIndex(n=>Number.isInteger(n.skin)&&Number.isInteger(n.mesh));if(meshNode<0)throw Error('No skinned base mesh');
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
export function buildEquipment(asset,{armorScale=1,swordAngle=0,weaponOnly=false}={}){
 if(!Number.isFinite(armorScale)||armorScale<.8||armorScale>1.35||!Number.isFinite(swordAngle)||Math.abs(swordAngle)>180)throw Error('Invalid equipment calibration');
 const j=structuredClone(asset.j);if(j.extras?.fruitLegendsMango)throw Error('Start with original anime-trial GLB');
 if(j.buffers.length!==1)throw Error('Expected one self-contained buffer');
 const f=rigFrame(j),{up,left,front,height:h,p,get}=f,groups=new Map(),meshWorld=f.world(f.meshNode);
 const sc=h*armorScale,at=(o,x,y,z)=>add(o,add(mul(left,x*sc),add(mul(up,y*sc),mul(front,z*sc))));
 function tri(mat,bone,a,b,c){const pts=[a,b,c].map(v=>inversePoint(meshWorld,v)),n=cross(sub(pts[1],pts[0]),sub(pts[2],pts[0]));if(len(n)<1e-12)return;const normal=unit(n),g=groups.get(mat)||{pos:[],nor:[],joints:[],weights:[]};groups.set(mat,g);for(const v of pts){g.pos.push(...v);g.nor.push(...normal);g.joints.push(get(bone).i,0,0,0);g.weights.push(1,0,0,0);}}
 function quad(m,b,a,c,d,e){tri(m,b,a,c,d);tri(m,b,a,d,e);}
 function shell(m,b,o,axis,a,c,rings,sides=12,start=0,sweep=Math.PI*2){
 const rows=rings.map(([y,rx,rz])=>Array.from({length:sides+1},(_,i)=>{const t=start+sweep*i/sides;return add(o,add(mul(axis,y*sc),add(mul(a,Math.cos(t)*rx*sc),mul(c,Math.sin(t)*rz*sc))));}));
 for(let k=0;k<rows.length-1;k++)for(let i=0;i<sides;i++)quad(m,b,rows[k][i],rows[k][i+1],rows[k+1][i+1],rows[k+1][i]);
 }
 function frame(a,b){const axis=unit(sub(b,a));let x=cross(axis,front);if(len(x)<.01)x=cross(axis,left);x=unit(x);return [axis,x,unit(cross(axis,x))];}
 function leaf(b,o,a,c,n,l,w,material='leaf'){const q=(x,y,z)=>add(o,add(mul(a,x*sc),add(mul(c,y*sc),mul(n,z*sc))));
 const outline=[q(0,0,0),q(-w*.48,l*.30,0),q(-w*.36,l*.68,0),q(0,l,0),q(w*.36,l*.68,0),q(w*.48,l*.30,0)],ridge=q(0,l*.43,w*.17);
 for(let i=0;i<outline.length;i++){const v=outline[i],next=outline[(i+1)%outline.length],inner=mix(v,ridge,.14),innerNext=mix(next,ridge,.14);quad('edge',b,v,next,innerNext,inner);tri(material,b,inner,innerNext,ridge);}
 }
 function gem(b,o,a,c,n,w,l){const pts=[add(o,mul(c,l*sc)),add(o,mul(a,w*sc)),add(o,mul(c,-l*sc)),add(o,mul(a,-w*sc))],tip=add(o,mul(n,w*.65*sc));for(let i=0;i<4;i++)tri('gem',b,pts[i],pts[(i+1)%4],tip);}
 if(!weaponOnly){
 const torso=f.bones.has('chest')?'chest':'spine',ch=p(torso),hip=p('hips'),neck=f.bones.has('neck')?p('neck'):p('head'),tl=len(sub(neck,hip))/sc;
 shell('dark',torso,ch,up,left,front,[[-tl*.20,.092,.060],[tl*.02,.111,.075],[tl*.20,.096,.065]],16,-.20,Math.PI+.40);
 leaf(torso,at(ch,0,-.005,.077),left,up,front,.10,.19,'ivory');leaf(torso,at(ch,0,.075,.082),left,mul(up,-1),front,.105,.075,'gold');gem(torso,at(ch,0,.035,.100),left,up,front,.018,.027);
 shell('dark','hips',hip,up,left,front,[[-.037,.104,.068],[-.012,.108,.073],[.012,.098,.065]],16);
 shell('gold','hips',hip,up,left,front,[[-.025,.110,.075],[-.013,.114,.079],[.004,.105,.072]],16);gem('hips',at(hip,0,-.011,.087),left,up,front,.028,.037);
 for(const [side,sign] of [['left',1],['right',-1]]){
 const shoulder=side+'UpperArm',elbow=side+'LowerArm',hand=side+'Hand',thigh=side+'UpperLeg',shin=side+'LowerLeg',foot=side+'Foot';
 const [ua,ux,uz]=frame(p(shoulder),p(elbow)),[fa,fx,fz]=frame(p(elbow),p(hand)),[la,lx,lz]=frame(p(shin),p(foot)),sz=sign===1?1:.80;
 shell('gold',shoulder,p(shoulder),ua,ux,uz,[[-.035,.045*sz,.047*sz],[.008,.072*sz,.065*sz],[.055,.056,.049],[.085,.037,.035]],14);
 leaf(shoulder,at(p(shoulder),sign*.014,.055,.012),front,mul(left,sign),up,.105*sz,.10,'leaf');
 leaf(shoulder,at(p(shoulder),sign*.025,.042,.040),up,mul(left,sign),front,.09,.085,'gold');
 const fl=len(sub(p(hand),p(elbow)))/sc;
 shell('dark',elbow,p(elbow),fa,fx,fz,[[fl*.19,.033,.031],[fl*.80,.027,.026]],12);
 shell('gold',elbow,p(elbow),fa,fx,fz,[[fl*.22,.037,.035],[fl*.32,.046,.037],[fl*.64,.037,.033],[fl*.86,.030,.030]],12);
 shell('edge',elbow,p(elbow),fa,fx,fz,[[fl*.80,.031,.031],[fl*.87,.033,.033]],12);
 leaf(elbow,add(mix(p(elbow),p(hand),.30),mul(front,.041*sc)),fx,fa,front,fl*.53,.047,'ivory');
 const sl=len(sub(p(foot),p(shin)))/sc;
 shell('dark',shin,p(shin),la,lx,lz,[[sl*.05,.049,.046],[sl*.45,.049,.043],[sl*.88,.032,.033]],12);
 shell('gold',shin,p(shin),la,lx,lz,[[sl*.05,.052,.050],[sl*.16,.055,.054],[sl*.67,.040,.038],[sl*.92,.035,.034]],12,-.2,Math.PI+.4);
 leaf(shin,add(p(shin),mul(front,.058*sc)),lx,la,front,sl*.72,.081,'ivory');gem(shin,add(p(shin),mul(front,.063*sc)),left,up,front,.019,.025);
 leaf(thigh,at(hip,sign*.081,-.016,.040),front,unit(add(mul(up,-1),mul(left,sign*.28))),mul(left,sign),.14,.092,'gold');
 leaf(thigh,at(hip,sign*.093,-.033,-.04),left,unit(add(mul(up,-1),mul(front,-.22))),mul(front,-1),.29,.112,'silk');
 leaf(thigh,at(hip,sign*.092,-.052,-.045),left,mul(up,-1),mul(front,-1),.21,.057,'leaf');
 }
 const head=p('head');leaf('head',at(head,.055,.085,-.01),front,unit(add(up,mul(left,.65))),left,.10,.052,'leaf');
 leaf('head',at(head,.044,.082,.01),front,unit(add(up,mul(left,.24))),left,.075,.045,'gold');
 }
 const b='rightHand',wrist=p(b),handDir=unit(sub(wrist,p('rightLowerArm'))),grip=add(wrist,mul(handDir,.022*sc));
 let axis=sub(front,mul(handDir,dot(front,handDir)));if(len(axis)<.01)axis=sub(up,mul(handDir,dot(up,handDir)));axis=unit(axis);let curve=unit(cross(handDir,axis));
 const theta=swordAngle*Math.PI/180,ax=add(mul(axis,Math.cos(theta)),mul(curve,Math.sin(theta)));curve=add(mul(curve,Math.cos(theta)),mul(axis,-Math.sin(theta)));axis=ax;const thick=unit(cross(axis,curve));
 shell('dark',b,grip,axis,curve,thick,[[-.075,.018,.018],[.035,.018,.018]],10);
 for(let i=0;i<6;i++){const y=-.07+i*.017;shell('gold',b,grip,axis,curve,thick,[[y,.019,.019],[y+.005,.019,.019]],10);}
 shell('edge',b,grip,axis,curve,thick,[[-.087,.023,.023],[-.075,.026,.026],[-.062,.021,.021]],10);
 shell('gold',b,grip,axis,curve,thick,[[.026,.034,.026],[.047,.060,.025],[.068,.038,.020]],12);
 leaf(b,add(grip,mul(axis,.043*sc)),axis,curve,thick,.095,.053,'leaf');leaf(b,add(grip,mul(axis,.043*sc)),axis,mul(curve,-1),thick,.074,.041,'gold');
 gem(b,add(add(grip,mul(axis,.05*sc)),mul(thick,.029*sc)),curve,axis,thick,.023,.026);
 const profile=[[.065,0,.019],[.09,.003,.036],[.135,.006,.047],[.19,.015,.052],[.25,.03,.055],[.31,.053,.056],[.37,.085,.052],[.43,.128,.043],[.48,.18,.031],[.52,.235,.018],[.56,.29,.001]];
 const sections=profile.map(([y,x,w])=>{const center=add(grip,add(mul(axis,y*sc),mul(curve,x*sc)));return [-1,-.68,0,.68,1].map((k,i)=>add(center,add(mul(curve,k*w*sc),mul(thick,(i===0||i===4?0:i===2?.013:.009)*sc))));});
 for(let i=0;i<sections.length-1;i++)for(let k=0;k<4;k++){const mat=k===0||k===3?'edge':'nectar',a=sections[i][k],c=sections[i][k+1],d=sections[i+1][k+1],e=sections[i+1][k];quad(mat,b,a,c,d,e);const mirror=v=>sub(v,mul(thick,2*dot(sub(v,grip),thick)));quad(mat,b,mirror(e),mirror(d),mirror(c),mirror(a));}
 const parts=[asset.bin];let offset=asset.bin.length;j.bufferViews||=[];j.accessors||=[];j.materials||=[];j.meshes||=[];
 function accessor(values,type,componentType){const stride=type==='VEC3'?3:4,bytes=Buffer.alloc(values.length*(componentType===5123?2:4));values.forEach((v,i)=>componentType===5123?bytes.writeUInt16LE(v,i*2):bytes.writeFloatLE(v,i*4));const pad=(4-offset%4)%4;if(pad){parts.push(Buffer.alloc(pad));offset+=pad;}const view=j.bufferViews.length;j.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length,target:34962});parts.push(bytes);offset+=bytes.length;const a={bufferView:view,componentType,count:values.length/stride,type};if(type==='VEC3'){a.min=[Infinity,Infinity,Infinity];a.max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<values.length;i++){const k=i%3;a.min[k]=Math.min(a.min[k],values[i]);a.max[k]=Math.max(a.max[k],values[i]);}}return j.accessors.push(a)-1;}
 const primitives=[];for(const [key,g] of groups){const [color,metal,rough,emissive]=PALETTE[key],material=j.materials.push({name:'Mango / '+key,doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[...color,1],metallicFactor:metal,roughnessFactor:rough},...(emissive?{emissiveFactor:emissive}:{})})-1;
 primitives.push({material,attributes:{POSITION:accessor(g.pos,'VEC3',5126),NORMAL:accessor(g.nor,'VEC3',5126),JOINTS_0:accessor(g.joints,'VEC4',5123),WEIGHTS_0:accessor(g.weights,'VEC4',5126)}});}
 const src=j.nodes[f.meshNode],node={name:'Mango Golden Blade Equipment',mesh:j.meshes.push({name:'Golden Blade armor and saber',primitives})-1,skin:f.skin};
 for(const k of ['matrix','translation','rotation','scale'])if(src[k])node[k]=src[k].slice();
 const ni=j.nodes.push(node)-1,par=f.parents.get(f.meshNode);if(par!=null)j.nodes[par].children.push(ni);else for(const s of j.scenes||[])if(s.nodes?.includes(f.meshNode))s.nodes.push(ni);
 const pad=(4-offset%4)%4;if(pad)parts.push(Buffer.alloc(pad));const bin=Buffer.concat(parts);j.buffers=[{byteLength:bin.length}];j.extras={...j.extras,fruitLegendsMango:{revision:REVISION,armorScale,swordAngle,weaponOnly}};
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
