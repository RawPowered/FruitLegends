import {readFile,writeFile,mkdir,rename} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {ACTORS,REQUIRED_CLIPS} from '../public/production-art.js';
// A public-repository test asset is not automatically licensed for redistribution.
export function requireMangoProvenance(key,approved,license){if(key==='mango'&&approved&&/pending|unverified|unknown|verify source|not established/i.test(license))throw Error('Mango release blocked: confirm body and animation redistribution rights before approval.');}
export function inspectGLB(b){
 if(b.length<20||b.readUInt32LE(0)!==0x46546c67||b.readUInt32LE(4)!==2||b.readUInt32LE(8)!==b.length)throw Error('Invalid GLB 2 header');
 const n=b.readUInt32LE(12);if(n%4||20+n>b.length||b.readUInt32LE(16)!==0x4e4f534a)throw Error('Invalid JSON chunk');
 const j=JSON.parse(b.toString('utf8',20,20+n));if(j.asset?.version!=='2.0')throw Error('Invalid glTF asset');
 if((j.buffers||[]).some(x=>x.uri)||(j.images||[]).some(x=>x.uri&&!x.uri.startsWith('data:')))throw Error('GLB must be self-contained');
 let triangles=0,skinned=0;for(const m of j.meshes||[])for(const p of m.primitives||[]){if((p.mode??4)!==4)throw Error('Only triangle meshes accepted');const count=j.accessors?.[p.indices??p.attributes?.POSITION]?.count;if(!Number.isInteger(count)||count<=0||count%3)throw Error('Invalid triangle primitive');triangles+=count/3;if(Number.isInteger(p.attributes?.JOINTS_0)&&Number.isInteger(p.attributes?.WEIGHTS_0))skinned++;}
 if(!triangles||triangles>1200000)throw Error('Invalid or excessive geometry');
 const clips=(j.animations||[]).filter(a=>a.channels?.length&&a.samplers?.length).map(a=>a.name).filter(Boolean);
 return {triangles,skinned,skins:j.skins?.length||0,materials:j.materials?.length||0,textures:j.textures?.length||0,clips,bytes:b.length,sha256:createHash('sha256').update(b).digest('hex')};
}
async function main(){
 const [key,source,...flags]=process.argv.slice(2);if(!Object.hasOwn(ACTORS,key)||!source)throw Error('Usage: node tools/production-glb.mjs mango path.glb --source=... --license=... [--approve --yaw=0 --idle=Idle --walk=Walk --attack=Attack --cast=Cast --guard=Guard]');
 const options=Object.fromEntries(flags.map(x=>{const i=x.indexOf('=');return i<0?[x.slice(2),true]:[x.slice(2,i),x.slice(i+1)];}));
 if(typeof options.source!=='string'||typeof options.license!=='string')throw Error('Source and license are required');
 const bytes=await readFile(source),stats=inspectGLB(bytes),yaw=Number(options.yaw??0),approved=options.approve===true;
 requireMangoProvenance(key,approved,options.license);
 if(!Number.isFinite(yaw)||Math.abs(yaw)>Math.PI*2)throw Error('Invalid yaw');
 const clips=Object.fromEntries(REQUIRED_CLIPS.map(k=>[k,typeof options[k]==='string'?options[k]:stats.clips.find(n=>n.toLowerCase()===k)]));
 for(const k of ['hit','death'])if(typeof options[k]==='string')clips[k]=options[k];
 const cap=key==='dragon'?70000:key.includes('warden')?30000:['soldier','caster','scout','siege'].includes(key)||key.includes('sprout')?12000:45000;
 if(approved&&(!stats.skins||!stats.skinned||!stats.textures||stats.triangles>cap||stats.bytes>25*1024*1024||!REQUIRED_CLIPS.every(k=>stats.clips.includes(clips[k]))))throw Error('Approval requires textured, skinned, animated GLB, all five clips and asset budget. Review the candidate in Studio first.');
 const dir=resolve('public/art/production'),file=key+'-'+stats.sha256.slice(0,16)+'.glb',manifestPath=resolve(dir,'manifest.json');await mkdir(dir,{recursive:true});let manifest={schema:1,actors:{}};try{manifest=JSON.parse(await readFile(manifestPath,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}if(manifest.schema!==1)throw Error('Unsupported manifest');
 await writeFile(resolve(dir,file),bytes);manifest.actors[key]={file,status:approved?'approved':'candidate',reviewed:approved,yaw,source:options.source,license:options.license,sha256:stats.sha256,clips,stats};
 const temp=manifestPath+'.tmp';await writeFile(temp,JSON.stringify(manifest,null,2)+'\n');await rename(temp,manifestPath);console.log(JSON.stringify(manifest.actors[key],null,2));console.log(approved?'Approved for match loading.':'Candidate only. Open /studio.html to review; current match art unchanged.');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(e=>{console.error(e.message);process.exitCode=1;});
