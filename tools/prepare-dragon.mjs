import {MeshoptDecoder} from './vendor/meshopt_decoder.mjs';
import {readFile,writeFile,mkdir,realpath} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {homedir} from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {inspectGLB} from './production-glb.mjs';
const project=resolve(dirname(fileURLToPath(import.meta.url)),'..');
export const DRAGON_CLIPS=Object.freeze({'idle':'Idle','walk':'Walk','attack':'Attack','fire-breath':'Fire_Breath','roar':'Roar','hurt':'Hurt','death':'Death','fly-flap':'Fly Flap','fly-glide':'Fly Glide','land':'Land','take-off':'Take_Off','rest-pose':'Rest Pose'});
export function parseGLB(b){
 if(b.length<20||b.readUInt32LE(0)!==0x46546c67||b.readUInt32LE(4)!==2||b.readUInt32LE(8)!==b.length)throw Error('Invalid GLB');
 let j,bin=Buffer.alloc(0);for(let p=12;p<b.length;){if(p+8>b.length)throw Error('Truncated GLB chunk');const n=b.readUInt32LE(p),type=b.readUInt32LE(p+4);if(n%4||p+8+n>b.length)throw Error('Invalid GLB chunk size');const data=b.subarray(p+8,p+8+n);if(type===0x4e4f534a){if(j)throw Error('Duplicate JSON');j=JSON.parse(data.toString('utf8'));}if(type===0x004e4942)bin=data;p+=8+n;}
 if(!j||j.asset?.version!=='2.0'||(j.buffers||[]).some(x=>x.uri)||(j.buffers||[]).slice(1).some(b=>!b.extensions?.EXT_meshopt_compression?.fallback)||(j.buffers?.[0]?.byteLength||0)>bin.length)throw Error('Expected self-contained GLB');
 return {j,bin};
}
export function nodeMap(nodes){const map=new Map(),duplicate=new Set();for(let i=0;i<nodes.length;i++){const name=nodes[i].name;if(!name)continue;if(map.has(name))duplicate.add(name);else map.set(name,i);}for(const name of duplicate)map.delete(name);return map;}
const defaults={translation:[0,0,0],rotation:[0,0,0,1],scale:[1,1,1]};
export function compatibleNode(a,b){if(a.matrix||b.matrix)return false;return Object.entries(defaults).every(([k,d])=>{const x=a[k]||d,y=b[k]||d;return x.length===y.length&&x.every((v,i)=>Number.isFinite(v)&&Math.abs(v-y[i])<.0001);});}
export function animationAccessor(asset,i,decoder,cache=new Map()){
 const ac=asset.j.accessors?.[i],v=asset.j.bufferViews?.[ac?.bufferView],arity={SCALAR:1,VEC3:3,VEC4:4}[ac?.type],width={5120:1,5121:1,5122:2,5123:2,5126:4}[ac?.componentType];
 if(!ac||!v||ac.sparse||ac.extensions||!arity||!width||!Number.isInteger(ac.count)||ac.count<1||ac.count>1000000||(ac.componentType!==5126&&!ac.normalized))throw Error('Unsupported animation accessor '+i);
 let raw=cache.get(ac.bufferView);
 if(!raw){const ext=v.extensions?.EXT_meshopt_compression;if(ext){if(!decoder||ext.buffer!==0||!Number.isInteger(ext.count)||!Number.isInteger(ext.byteStride)||ext.count*ext.byteStride!==v.byteLength||v.byteLength>64*1024*1024)throw Error('Invalid meshopt view');const start=ext.byteOffset||0,end=start+ext.byteLength;if(start<0||end>asset.bin.length)throw Error('Compressed buffer out of bounds');raw=Buffer.alloc(v.byteLength);decoder.decodeGltfBuffer(raw,ext.count,ext.byteStride,asset.bin.subarray(start,end),ext.mode,ext.filter||'NONE');}else{const start=v.byteOffset||0,end=start+v.byteLength;if(v.buffer!==0||start<0||end>asset.bin.length)throw Error('Animation view out of bounds');raw=asset.bin.subarray(start,end);}cache.set(ac.bufferView,raw);}
 const start=ac.byteOffset||0,stride=v.byteStride||arity*width;if(start<0||stride<arity*width||start+(ac.count-1)*stride+arity*width>raw.length)throw Error('Accessor out of bounds');
 const bytes=Buffer.alloc(ac.count*arity*4);for(let n=0;n<ac.count;n++)for(let k=0;k<arity;k++){const o=start+n*stride+k*width;let value;switch(ac.componentType){case 5126:value=raw.readFloatLE(o);break;case 5120:value=Math.max(-1,raw.readInt8(o)/127);break;case 5121:value=raw.readUInt8(o)/255;break;case 5122:value=Math.max(-1,raw.readInt16LE(o)/32767);break;case 5123:value=raw.readUInt16LE(o)/65535;break;}if(!Number.isFinite(value))throw Error('Nonfinite animation value');bytes.writeFloatLE(value,(n*arity+k)*4);}
 return {bytes,accessor:{componentType:5126,count:ac.count,type:ac.type,...(ac.min?{min:ac.min}:{}),...(ac.max?{max:ac.max}:{})}};
}
export function mergeDragon(base,donors,decoder){
 const j=structuredClone(base.j),parts=[base.bin],nodes=nodeMap(j.nodes||[]);let offset=base.bin.length;j.animations||=[];j.accessors||=[];j.bufferViews||=[];
 for(const {asset,name} of donors){const a=asset.j.animations?.find(x=>x.name===name);if(!a?.channels?.length||!a.samplers?.length)throw Error('Missing clip '+name);if(j.animations.some(x=>x.name===name))throw Error('Duplicate clip '+name);
 const channels=a.channels.map(c=>{const source=asset.j.nodes?.[c.target?.node],index=nodes.get(source?.name),target=j.nodes?.[index];if(!target||!compatibleNode(source,target)||!['translation','rotation','scale'].includes(c.target.path)||!Number.isInteger(c.sampler)||!a.samplers[c.sampler])throw Error('Incompatible animation target '+name+' / '+source?.name);return {sampler:c.sampler,target:{node:index,path:c.target.path}};});
 // Copy only the donor's accessor buffer views. No meshes, skeletons, materials, or scene nodes are imported.
 const views=new Map(),accessors=new Map();function copyAccessor(i){if(accessors.has(i))return accessors.get(i);const {bytes,accessor}=animationAccessor(asset,i,decoder,views),padding=(4-offset%4)%4;if(padding){parts.push(Buffer.alloc(padding));offset+=padding;}const vi=j.bufferViews.length;j.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length});parts.push(bytes);offset+=bytes.length;const ai=j.accessors.length;j.accessors.push({...accessor,bufferView:vi});accessors.set(i,ai);return ai;}
 const samplers=a.samplers.map(s=>({input:copyAccessor(s.input),output:copyAccessor(s.output),interpolation:s.interpolation||'LINEAR'}));j.animations.push({name,channels,samplers});
 }
 const padding=(4-offset%4)%4;if(padding)parts.push(Buffer.alloc(padding));const bin=Buffer.concat(parts);j.buffers=[{byteLength:bin.length}];return {j,bin};
}
export function encodeGLB({j,bin}){const raw=Buffer.from(JSON.stringify(j)),json=Buffer.concat([raw,Buffer.alloc((4-raw.length%4)%4,0x20)]),header=Buffer.alloc(12),jh=Buffer.alloc(8),bh=Buffer.alloc(8);header.writeUInt32LE(0x46546c67);header.writeUInt32LE(2,4);header.writeUInt32LE(12+8+json.length+8+bin.length,8);jh.writeUInt32LE(json.length);jh.writeUInt32LE(0x4e4f534a,4);bh.writeUInt32LE(bin.length);bh.writeUInt32LE(0x004e4942,4);return Buffer.concat([header,jh,json,bh,bin]);}
async function main(){await MeshoptDecoder.ready;const library=resolve(process.argv[2]||resolve(homedir(),'FruitLegends-AssetLibrary')),folder=resolve(library,'mesh2motion-app','static','assets','dragon');const base=parseGLB(await readFile(resolve(folder,'model.glb'))),donors=[],rejected=[];
 for(const [file,name] of Object.entries(DRAGON_CLIPS)){try{const asset=parseGLB(await readFile(resolve(folder,'animations',file+'.glb')));mergeDragon(base,[{asset,name}],MeshoptDecoder);donors.push({asset,name});}catch(e){rejected.push(name+': '+e.message);}}
 if(rejected.length)console.warn('Rejected clips:\n'+rejected.join('\n'));if(!['Idle','Walk','Attack','Fire_Breath','Roar'].every(name=>donors.some(d=>d.name===name)))throw Error('Core dragon clips missing; no candidate overwritten.');const merged=mergeDragon(base,donors,MeshoptDecoder),bytes=encodeGLB(merged),stats=inspectGLB(bytes);const dir=resolve(project,'public','art','source-models','dragon');await mkdir(dir,{recursive:true});const output=resolve(dir,'mesh2motion-dragon.glb');await writeFile(output,bytes);console.log('Prepared: '+output);console.log(JSON.stringify(stats,null,2));if(rejected.length)console.warn('Rejected incompatible clips:\n'+rejected.join('\n'));
 const manifest=resolve(project,'public/art/production/manifest.json');let current;try{current=JSON.parse(await readFile(manifest,'utf8')).actors?.dragon;}catch(e){if(e.code!=='ENOENT')throw e;}if(current?.status==='approved'){console.log('Approved dragon preserved; exported source candidate only.');return;}
 const result=spawnSync(process.execPath,[resolve(project,'tools/production-glb.mjs'),'dragon',output,'--source=Mesh2Motion CC0 dragon sample','--license=CC0-1.0','--idle=Idle','--walk=Walk','--attack=Attack','--cast=Fire_Breath','--guard=Roar','--hit=Hurt','--death=Death'],{cwd:project,stdio:'inherit'});if(result.error||result.status!==0)throw result.error||Error('Staging failed');console.log('Candidate only. Inspect in Asset Studio. No gameplay replacement.');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(e=>{console.error(e.message);process.exitCode=1;});
