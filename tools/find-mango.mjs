import {readdir,readFile,stat} from 'node:fs/promises';
import {resolve,basename} from 'node:path';
import {homedir} from 'node:os';
import {inspectGLB} from './production-glb.mjs';
const roots=process.argv.length>2?process.argv.slice(2).map(x=>resolve(x)):[resolve(homedir(),'Downloads'),resolve(homedir(),'FruitLegends-AssetLibrary'),resolve('public/art/source-models/mango')];
const results=[],errors=[];let visited=0;const maxFiles=20000;
async function visit(folder,depth=0){
 if(depth>12||visited>=maxFiles)return;
 let entries;try{entries=await readdir(folder,{withFileTypes:true});}catch(e){if(e.code!=='ENOENT')errors.push(folder+': '+e.code);return;}
 for(const e of entries){if(visited>=maxFiles)return;visited++;const file=resolve(folder,e.name);if(e.isSymbolicLink())continue;if(e.isDirectory()){if(!['node_modules','.git'].includes(e.name))await visit(file,depth+1);continue;}
 if(!e.isFile()||!e.name.toLowerCase().endsWith('.glb'))continue;
 try{const s=await stat(file);if(s.size>25*1024*1024||s.size<20)continue;const v=inspectGLB(await readFile(file));if(!v.skins||!v.skinned||!v.textures||v.triangles>45000)continue;const name=basename(file);results.push({file,triangles:v.triangles,clips:v.clips.length,bytes:v.bytes,rank:/mango|fantasy|warrior|sword|female|knight|rigged_character/i.test(name)?0:1});}catch{}
 }
}
for(const root of roots)await visit(root);
results.sort((a,b)=>a.rank-b.rank||a.file.localeCompare(b.file));
console.log('Scanned '+visited+' entries; '+results.length+' technically eligible GLBs. Names are hints, not visual or license verification.');
for(const v of results.slice(0,60))console.log(v.file+' | '+v.triangles+' triangles | '+v.clips+' clips');
if(results.length>60)console.log('Showing first 60; specify a narrower folder to inspect more.');
if(visited>=maxFiles)console.log('Scan entry cap reached; results may be incomplete.');
if(errors.length)console.log('Unreadable folders: '+errors.join('; '));
if(!results.length)console.log('No eligible rigged GLB found. Obtain or author the replacement fantasy model first.');
