import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {homedir} from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {parseGLB,encodeGLB} from './prepare-dragon.mjs';
import {buildEquipment,rigFrame} from './prepare-mango.mjs';
import {inspectGLB} from './production-glb.mjs';
import {MeshoptDecoder} from './vendor/meshopt_decoder.mjs';
export const CLIPS={idle:'Sword_Idle',walk:'Jog_Fwd_Loop',attack:'Sword_Regular_A',cast:'Sword_Heavy_Combo',guard:'Sword_Block',hit:'Hit_Chest',death:'Death01'};
// Native animations retain all their original channels, including fingers and translations.
export function compactNative(asset,decoder,clips=CLIPS){
 const j=structuredClone(asset.j),oldA=j.accessors||[],oldV=j.bufferViews||[],aMap=new Map(),vMap=new Map(),parts=[];let offset=0;
 j.accessors=[];j.bufferViews=[];
 function view(i){
 if(vMap.has(i))return vMap.get(i);const src=oldV[i];if(!src)throw Error('Missing buffer view '+i);let data;
 const ext=src.extensions?.EXT_meshopt_compression;
 if(ext){if(!decoder||ext.buffer!==0||ext.count*ext.byteStride!==src.byteLength||src.byteLength>64*1024*1024)throw Error('Invalid meshopt buffer view');const start=ext.byteOffset||0,end=start+ext.byteLength;if(start<0||end>asset.bin.length)throw Error('Compressed view outside GLB');data=Buffer.alloc(src.byteLength);decoder.decodeGltfBuffer(data,ext.count,ext.byteStride,asset.bin.subarray(start,end),ext.mode,ext.filter||'NONE');}
 else{const start=src.byteOffset||0,end=start+src.byteLength;if(src.buffer!==0||start<0||end>asset.bin.length)throw Error('Invalid source buffer view');data=asset.bin.subarray(start,end);}
 const pad=(4-offset%4)%4;if(pad){parts.push(Buffer.alloc(pad));offset+=pad;}const v={...src,buffer:0,byteOffset:offset,byteLength:data.length};if(v.extensions){delete v.extensions.EXT_meshopt_compression;if(Object.keys(v.extensions).length)throw Error('Unsupported buffer view extension');delete v.extensions;}const n=j.bufferViews.push(v)-1;vMap.set(i,n);parts.push(data);offset+=data.length;return n;
 }
 function accessor(i){if(aMap.has(i))return aMap.get(i);const a=structuredClone(oldA[i]);if(!a)throw Error('Missing accessor '+i);if(a.bufferView!==undefined)a.bufferView=view(a.bufferView);if(a.sparse){a.sparse.indices.bufferView=view(a.sparse.indices.bufferView);a.sparse.values.bufferView=view(a.sparse.values.bufferView);}const n=j.accessors.push(a)-1;aMap.set(i,n);return n;}
 for(const m of j.meshes||[])for(const p of m.primitives||[]){if(p.extensions?.KHR_draco_mesh_compression)p.extensions.KHR_draco_mesh_compression.bufferView=view(p.extensions.KHR_draco_mesh_compression.bufferView);for(const k of Object.keys(p.attributes))p.attributes[k]=accessor(p.attributes[k]);if(p.indices!==undefined)p.indices=accessor(p.indices);for(const t of p.targets||[])for(const k of Object.keys(t))t[k]=accessor(t[k]);}
 for(const s of j.skins||[])if(s.inverseBindMatrices!==undefined)s.inverseBindMatrices=accessor(s.inverseBindMatrices);
 for(const im of j.images||[])if(im.bufferView!==undefined)im.bufferView=view(im.bufferView);
 const source=j.animations||[];j.animations=Object.entries(clips).map(([key,name])=>{const a=source.find(a=>a.name===name);if(!a?.channels?.length)throw Error('Native clip missing: '+name);return {...a,name:'FL_'+key,samplers:a.samplers.map(s=>({...s,input:accessor(s.input),output:accessor(s.output)}))};});
 for(const k of ['extensionsUsed','extensionsRequired'])if(j[k])j[k]=j[k].filter(x=>x!=='EXT_meshopt_compression');
 const pad=(4-offset%4)%4;if(pad)parts.push(Buffer.alloc(pad));const bin=Buffer.concat(parts);j.buffers=[{byteLength:bin.length}];return {j,bin};
}
async function main(){
 const [action='base',...args]=process.argv.slice(2),flags=Object.fromEntries(args.map(a=>{const i=a.indexOf('=');return i<0?[a.slice(2),true]:[a.slice(2,i),a.slice(i+1)];}));
 if(!['base','mango'].includes(action))throw Error('Use base or mango');
 const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),source=resolve(homedir(),'FruitLegends-AssetLibrary','Animate-Rigged-Humanoid-No-Blender','test','human_female.glb'),baseDir=resolve(root,'public/art/source-models/foundations'),master=resolve(baseDir,'female-master.glb'),dir=resolve(root,'public/art/source-models/mango');
 await mkdir(baseDir,{recursive:true});
 if(action==='base'){
 const raw=await readFile(source),input=inspectGLB(raw);if(!input.skins||!input.skinned||!input.textures)throw Error('Expected textured native female rig');
 await MeshoptDecoder.ready;const base=compactNative(parseGLB(raw),MeshoptDecoder);const rig=rigFrame(base.j),bytes=encodeGLB(base),stats=inspectGLB(bytes);
 if(stats.triangles>45000||stats.bytes>25*1024*1024)throw Error('Master exceeds runtime budget: '+stats.bytes+' bytes. Source preserved.');
 await writeFile(master,bytes);await writeFile(resolve(baseDir,'female-master.json'),JSON.stringify({schema:1,source,input,stats,bones:[...rig.bones.keys()],license:'Verify source pack rights before release',purpose:'Reusable neutral master; never a match actor'},null,2)+'\n');
 console.log('Female master: '+master);console.log(JSON.stringify(stats,null,2));return;
 }
 await mkdir(dir,{recursive:true});const report={schema:1,master,status:'failed'};
 try{
 let current;try{current=JSON.parse(await readFile(resolve(root,'public/art/production/manifest.json'),'utf8')).actors?.mango;}catch(e){if(e.code!=='ENOENT')throw e;}
 if(current?.status==='approved')throw Error('Approved Mango preserved; no automatic overwrite.');
 const original=await readFile(master),base=parseGLB(original);report.masterHash=inspectGLB(original).sha256;
 const equipped=buildEquipment(base,{femaleFoundation:true,armorScale:Number(flags.fit??1),swordAngle:Number(flags.angle??0)}),bytes=encodeGLB(equipped),stats=inspectGLB(bytes);report.output=stats;
 if(stats.triangles>45000||stats.bytes>25*1024*1024)throw Error('Equipped GLB exceeds runtime budget: '+stats.bytes+' bytes / '+stats.triangles+' triangles.');
 const file=resolve(dir,'mango-native-female-'+stats.sha256.slice(0,16)+'.glb');await writeFile(file,bytes);
 const proc=spawnSync(process.execPath,[resolve(root,'tools/production-glb.mjs'),'mango',file,'--source=Local human_female.glb / native animation donor; FruitLegends original equipment','--license=Source pack rights pending verification; original FruitLegends equipment','--yaw='+String(flags.yaw??0),...Object.keys(CLIPS).map(k=>'--'+k+'=FL_'+k)],{cwd:root,stdio:'inherit'});
 if(proc.error||proc.status!==0)throw proc.error||Error('Staging failed');report.status='candidate';report.file=file;console.log('Mango clone staged; '+equipped.triangles+' equipment triangles. Master untouched. Inspect in Foundry.');
 }catch(e){report.error=e.message;throw e;}finally{await writeFile(resolve(dir,'female-foundation-report.json'),JSON.stringify(report,null,2)+'\n');}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(e=>{console.error(e.message);process.exitCode=1;});
