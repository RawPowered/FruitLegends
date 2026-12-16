
import {readFile,writeFile,mkdir,realpath} from 'node:fs/promises';
import {resolve,dirname,relative,isAbsolute,sep} from 'node:path';
import {homedir} from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {parseGLB,encodeGLB,animationAccessor} from './prepare-dragon.mjs';
import {inspectGLB} from './production-glb.mjs';
import {MeshoptDecoder} from './vendor/meshopt_decoder.mjs';

export const ROSTER=Object.freeze({mango:'Golden-Broadside-3866.glb',pear:'Donovan-Broadside-4598.glb',grape:'Cambion-Broadside-5877.glb',cherry:'Cranberry-Broadside-2271.glb',strawberry:'Ximena-Broadside-5392.glb'});
const CLIPS={idle:'Sword_Idle',walk:'Jog_Fwd_Loop',attack:'Sword_Regular_A',cast:'Spell_Simple_Shoot',guard:'Sword_Block',hit:'Hit_Chest',death:'Death01'};
const CAST={mango:'Sword_Heavy_Combo',pear:'Shield_OneShot',grape:'Spell_Simple_Shoot',cherry:'Spell_Simple_Shoot',strawberry:'Sword_Dash'};
const ALIASES={hips:['hips','pelvis','hip'],spine:['spine','spine01'],chest:['chest','spine1','spine02'],upperChest:['upperchest','spine2','spine03'],neck:['neck','neck01'],head:['head']};
for(const [side,short] of [['left','l'],['right','r']])for(const [key,aliases] of Object.entries({Shoulder:['shoulder','clavicle'],UpperArm:['upperarm','arm'],LowerArm:['lowerarm','forearm'],Hand:['hand','wrist'],UpperLeg:['upperleg','upleg','thigh'],LowerLeg:['lowerleg','leg','calf','shin'],Foot:['foot','ankle'],Toes:['toes','toe','toebase','ball']}))ALIASES[side+key]=aliases.flatMap(a=>[side+a,a+side,short+a,a+short]);
const names=new Map(Object.entries(ALIASES).flatMap(([k,v])=>v.map(a=>[a,k])));
for(const [k,v] of Object.entries({leftThigh:'leftUpperLeg',rightThigh:'rightUpperLeg',leftKnee:'leftLowerLeg',rightKnee:'rightLowerLeg',leftElbow:'leftLowerArm',rightElbow:'rightLowerArm'}))names.set(k.toLowerCase(),v);
export function canonical(name){const n=String(name||'').replace(/^.*:/,'').replace(/^(mixamorig|J_Bip_|Bip001[ _-]*|Bip01[ _-]*|Bip_|DEF[-_]|CC_Base_|Armature[ _-]*|bone[ _-]+)/i,'').toLowerCase().replace(/[^a-z0-9]/g,'');return names.get(n)||(/^c/.test(n)?names.get(n.slice(1)):null)||null;}
const I=[0,0,0,1];
const norm=q=>{const n=Math.hypot(...q);if(!Number.isFinite(n)||n<1e-8)throw Error('Invalid quaternion');return q.map(v=>v/n);};
const inv=q=>[-q[0],-q[1],-q[2],q[3]];
export function mul(a,b){const [x,y,z,w]=a,[X,Y,Z,W]=b;return [w*X+x*W+y*Z-z*Y,w*Y-x*Z+y*W+z*X,w*Z+x*Y-y*X+z*W,w*W-x*X-y*Y-z*Z];}
export function transferRotation(q,sourceRest,targetRest,sourceParent,targetParent){const change=mul(mul(sourceParent,mul(norm(q),inv(sourceRest))),inv(sourceParent));return norm(mul(mul(mul(inv(targetParent),change),targetParent),targetRest));}
function skeleton(j){
 const nodes=j.nodes||[],jointSet=new Set((j.skins||[]).flatMap(s=>s.joints||[])),parents=new Map();
 nodes.forEach((n,i)=>{for(const k of n.children||[])parents.set(k,i);});
 const bones=new Map(),ambiguous=new Set();
 for(const i of jointSet){const k=canonical(nodes[i]?.name);if(!k)continue;if(bones.has(k))ambiguous.add(k);else bones.set(k,i);}for(const k of ambiguous)bones.delete(k);
 const human=j.extensions?.VRMC_vrm?.humanoid?.humanBones||Object.fromEntries((j.extensions?.VRM?.humanoid?.humanBones||[]).map(x=>[x.bone,x]));
 for(const [key,v] of Object.entries(human))if(jointSet.has(v.node))bones.set(key,v.node);
 const memo=new Map();function world(i,depth=0){if(i===undefined)return I;if(depth>128)throw Error('Cyclic skeleton');if(memo.has(i))return memo.get(i);const n=nodes[i];if(!n||n.matrix)throw Error('Matrix bone transforms not supported');const q=norm(mul(world(parents.get(i),depth+1),norm(n.rotation||I)));memo.set(i,q);return q;}
 const rest=i=>norm(nodes[i].rotation||I),parent=i=>world(parents.get(i));return {bones,rest,parent};
}
const CORE=['hips','spine','head','leftUpperArm','rightUpperArm','leftLowerArm','rightLowerArm','leftUpperLeg','rightUpperLeg','leftLowerLeg','rightLowerLeg'];
export function retarget(base,donor,role,decoder){
 const j=structuredClone(base.j),source=skeleton(donor.j),target=skeleton(j),parts=[base.bin];let offset=base.bin.length;j.accessors||=[];j.bufferViews||=[];j.animations||=[];
 const sourceMissing=CORE.filter(k=>!source.bones.has(k)),targetMissing=CORE.filter(k=>!target.bones.has(k));if(sourceMissing.length||targetMissing.length)throw Error('Core mapping missing; donor: '+(sourceMissing.join(', ')||'none')+'; target: '+(targetMissing.join(', ')||'none'));
 const map=new Map([...source.bones].filter(([k])=>target.bones.has(k)).map(([k,v])=>[v,{key:k,index:target.bones.get(k)}]));
 const readCache=new Map(),timeCache=new Map(),made=[];
 function add(bytes,a){const pad=(4-offset%4)%4;if(pad){parts.push(Buffer.alloc(pad));offset+=pad;}const vi=j.bufferViews.length;j.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length});parts.push(bytes);offset+=bytes.length;const i=j.accessors.length;j.accessors.push({...a,bufferView:vi});return i;}
 for(const [state,name] of Object.entries({...CLIPS,cast:CAST[role]||CLIPS.cast})){const a=donor.j.animations?.find(a=>a.name===name);if(!a)throw Error('Missing donor clip '+name);const channels=[],samplers=[],coverage=new Set();
 for(const c of a.channels){const dest=map.get(c.target.node);if(!dest||c.target.path!=='rotation')continue;const s=a.samplers[c.sampler];if(!['LINEAR','STEP',undefined].includes(s.interpolation))throw Error('Unsupported interpolation '+s.interpolation);
 const t=animationAccessor(donor,s.input,decoder,readCache),v=animationAccessor(donor,s.output,decoder,readCache);if(t.accessor.type!=='SCALAR'||v.accessor.type!=='VEC4'||t.accessor.count!==v.accessor.count)throw Error('Invalid quaternion track');
 const sr=source.rest(c.target.node),tr=target.rest(dest.index),sp=source.parent(c.target.node),tp=target.parent(dest.index);let previous=null;
 for(let i=0;i<v.accessor.count;i++){const q=Array.from({length:4},(_,k)=>v.bytes.readFloatLE(i*16+k*4));let next=transferRotation(q,sr,tr,sp,tp);if(previous&&next.reduce((n,x,k)=>n+x*previous[k],0)<0)next=next.map(x=>-x);next.forEach((x,k)=>v.bytes.writeFloatLE(x,i*16+k*4));previous=next;}
 if(!timeCache.has(s.input))timeCache.set(s.input,add(t.bytes,t.accessor));const input=timeCache.get(s.input),output=add(v.bytes,{type:'VEC4',componentType:5126,count:v.accessor.count});
 channels.push({sampler:samplers.length,target:{node:dest.index,path:'rotation'}});samplers.push({input,output,interpolation:s.interpolation||'LINEAR'});coverage.add(dest.key);}
 if(coverage.size<8||!['leftUpperLeg','rightUpperLeg','leftUpperArm','rightUpperArm'].every(k=>coverage.has(k)))throw Error('Insufficient rotation tracks in '+name+' ('+coverage.size+')');const clip='FL_'+state;j.animations.push({name:clip,channels,samplers});made.push({clip,bones:coverage.size});}
 const pad=(4-offset%4)%4;if(pad)parts.push(Buffer.alloc(pad));const bin=Buffer.concat(parts);j.buffers=[{byteLength:bin.length}];return {asset:{j,bin},made,mapped:map.size};
}
async function main(){
 const [role='all',choice]=process.argv.slice(2);if(role!=='all'&&!Object.hasOwn(ROSTER,role))throw Error('Use all or a champion key, followed by an optional Broadside GLB filename.');
 const project=resolve(dirname(fileURLToPath(import.meta.url)),'..'),root=await realpath(resolve(homedir(),'FruitLegends-AssetLibrary')),folder=await realpath(resolve(root,'free-3d-anime-characters-glb','glb'));
 const donor=parseGLB(await readFile(resolve(root,'Animate-Rigged-Humanoid-No-Blender','test','human_female.glb')));await MeshoptDecoder.ready;const dest=resolve(project,'public/art/source-models/champions');await mkdir(dest,{recursive:true});let succeeded=0;const report={schema:1,donorJoints:(donor.j.skins||[]).flatMap(s=>s.joints.map(i=>donor.j.nodes[i]?.name||'(unnamed)')),results:[]};
 for(const key of role==='all'?Object.keys(ROSTER):[role]){const row={key};report.results.push(row);try{
 let existing;try{existing=JSON.parse(await readFile(resolve(project,'public/art/production/manifest.json'),'utf8')).actors?.[key];}catch(e){if(e.code!=='ENOENT')throw e;}if(existing?.status==='approved'){row.status='approved-preserved';console.log(key+': approved model preserved');continue;}
 const name=choice&&role!=='all'?choice:ROSTER[key];if(!/^[a-z0-9][a-z0-9 -]+-Broadside-[0-9]+\.glb$/i.test(name))throw Error('Choose a Broadside GLB filename, not a path');const source=await realpath(resolve(folder,name)),rel=relative(folder,source);if(isAbsolute(rel)||rel.startsWith('..'+sep)||rel==='..')throw Error('Source outside library');
 const raw=await readFile(source),stats=inspectGLB(raw);if(!stats.skinned||!stats.textures||stats.triangles>45000||raw.length>25*1024*1024)throw Error('Model fails candidate budget');
 const base=parseGLB(raw);row.filename=name;row.targetJoints=(base.j.skins||[]).flatMap(s=>s.joints.map(i=>base.j.nodes[i]?.name||'(unnamed)'));row.targetMapped=[...skeleton(base.j).bones.keys()];row.donorMapped=[...skeleton(donor.j).bones.keys()];if(base.j.buffers.length!==1)throw Error('Compressed base model not supported');const {asset,made,mapped}=retarget(base,donor,key,MeshoptDecoder),b=encodeGLB(asset),out=resolve(dest,key+'-anime-trial.glb');inspectGLB(b);await writeFile(out,b);
 const r=spawnSync(process.execPath,[resolve(project,'tools/production-glb.mjs'),key,out,'--source=Broadside CC0 '+name+'; Quaternius CC0 animation retarget trial','--license=CC0-1.0',...Object.keys(CLIPS).map(k=>'--'+k+'=FL_'+k)],{cwd:project,stdio:'inherit'});if(r.error||r.status!==0)throw r.error||Error('Staging failed');console.log(key+': '+mapped+' mapped bones / '+made.map(x=>x.clip+':'+x.bones).join(', '));succeeded++;row.status='candidate';row.mapped=mapped;row.clips=made;
 }catch(e){row.status='failed';row.error=e.message;console.warn(key+': '+e.message);}}
 const reportPath=resolve(root,'FruitLegends-Champion-Report.json');await writeFile(reportPath,JSON.stringify(report,null,2));console.log('Champion diagnostics: '+reportPath);
 console.log(succeeded+' new champion trial candidates; visual review required.');if(!succeeded&&!report.results.every(r=>r.status==='approved-preserved'))process.exitCode=1;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(e=>{console.error(e.message);process.exitCode=1;});
