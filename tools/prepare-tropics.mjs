
import {readFile,writeFile,mkdir,realpath} from 'node:fs/promises';
import {homedir} from 'node:os';
import {resolve,dirname,relative,isAbsolute,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {TROPICS_PROPS} from '../public/tropics.js';
import {inspectGLB} from './production-glb.mjs';
import {skinDragon} from './dragon-skin.mjs';
const project=resolve(dirname(fileURLToPath(import.meta.url)),'..'),library=await realpath(process.argv[2]||resolve(homedir(),'FruitLegends-AssetLibrary')),dest=resolve(project,'public/art/tropics');
const inside=(root,p)=>{const r=relative(root,p);return r&&!isAbsolute(r)&&r!=='..'&&!r.startsWith('..'+sep);};
await mkdir(dest,{recursive:true});const models=[];
for(const [key,name] of Object.entries(TROPICS_PROPS)){try{const file=await realpath(resolve(library,'Nature','Models','GLTF format',name));if(!inside(library,file))throw Error('Source outside library');const b=await readFile(file),stats=inspectGLB(b);if(stats.triangles>20000||b.length>8*1024*1024)throw Error('Prop exceeds budget');await writeFile(resolve(dest,key+'.glb'),b);models.push(key);console.log('Ready '+key+' / '+stats.triangles+' triangles');}catch(e){console.warn('Skipped '+key+': '+e.message);}}
await writeFile(resolve(dest,'manifest.json'),JSON.stringify({schema:1,source:'Kenney Nature Kit',license:'CC0-1.0',models},null,2));console.log(models.length+' curated Tropics props ready.');
function run(args){const r=spawnSync(process.execPath,args,{cwd:project,stdio:'inherit'});if(r.error||r.status!==0)throw r.error||Error('Asset preparation failed');}
const manifest=resolve(project,'public/art/production/manifest.json');let old;try{old=JSON.parse(await readFile(manifest,'utf8')).actors?.dragon;}catch(e){if(e.code!=='ENOENT')throw e;}
if(old?.status==='approved'){console.log('Approved dragon preserved.');}else{
 run([resolve(project,'tools/prepare-dragon.mjs'),library]);
 const source=resolve(project,'public/art/source-models/dragon/mesh2motion-dragon.glb'),output=resolve(project,'public/art/source-models/dragon/dragonfruit-pitaya.glb'),b=skinDragon(await readFile(source));inspectGLB(b);await writeFile(output,b);
 run([resolve(project,'tools/production-glb.mjs'),'dragon',output,'--source=Mesh2Motion CC0 dragon sample; FruitLegends pitaya texture adaptation','--license=CC0-1.0','--idle=Idle','--walk=Walk','--attack=Attack','--cast=Fire_Breath','--guard=Roar','--hit=Hurt','--death=Death']);}
console.log('Open http://127.0.0.1:8090/?art=preview&quality=ultra for the local visual trial.');
