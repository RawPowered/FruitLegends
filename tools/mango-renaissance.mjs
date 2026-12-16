import {readFile,writeFile,mkdir,rename,stat} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {randomUUID} from 'node:crypto';
import {inspectGLB} from './production-glb.mjs';
import {MANGO_SOURCE,REVIEW_BUDGET,reviewGate,suggestRoles,validReviewEntry} from '../public/mango-review-contract.js';
const dir=resolve('public/art/renaissance/mango'),manifestPath=resolve(dir,'manifest.json');
export async function intake(file,{source,license}){
 if(!source?.trim()||!license?.trim())throw Error('Record actual acquisition source and license; no automatic license assumption.');
 if(!/\.glb$/i.test(file))throw Error('Convert the original FBX to a self-contained GLB in Blender first. See docs/MANGO_RENAISSANCE.md.');
 const meta=await stat(file);if(!meta.isFile()||meta.size>REVIEW_BUDGET.bytes)throw Error('Not a file or exceeds review size budget');
 const bytes=await readFile(file),stats=inspectGLB(bytes),issues=reviewGate(stats);
 if(issues.length)throw Error(issues.join('; '));
 const entry={schema:1,status:'review-only',file:'mango-'+stats.sha256.slice(0,16)+'.glb',sha256:stats.sha256,source,license,stats,suggestedRoles:suggestRoles(stats.clips)};
 await mkdir(dir,{recursive:true});
 const asset=resolve(dir,entry.file);
 try{await writeFile(asset,bytes,{flag:'wx'});}catch(e){if(e.code!=='EEXIST')throw e;if(inspectGLB(await readFile(asset)).sha256!==stats.sha256)throw Error('Existing candidate hash mismatch');}
 const tmp=manifestPath+'.'+randomUUID()+'.tmp';await writeFile(tmp,JSON.stringify(entry,null,2)+'\n');await rename(tmp,manifestPath);
 return entry;
}
async function main(){
 const [file,...flags]=process.argv.slice(2);
 if(!file||file==='--status'){
  try{const entry=JSON.parse(await readFile(manifestPath,'utf8'));if(!validReviewEntry(entry))throw Error('Invalid review manifest');const actual=inspectGLB(await readFile(resolve(dir,entry.file)));if(actual.sha256!==entry.sha256)throw Error('Candidate file hash mismatch');console.log('Mango review candidate: '+entry.file+' | '+actual.triangles+' triangles | '+actual.clips.length+' native clips');}
  catch(e){if(e.code!=='ENOENT')throw e;console.log('Mango Renaissance awaits a manually acquired source GLB. '+MANGO_SOURCE.url);}
  return;
 }
 const options=Object.fromEntries(flags.map(x=>{const i=x.indexOf('=');if(i<3||!x.startsWith('--'))throw Error('Use --source=... --license=...');return [x.slice(2,i),x.slice(i+1)];}));
 console.log(JSON.stringify(await intake(resolve(file),options),null,2));
 console.log('Review-only candidate. Open Mango Review in the launcher. Existing production manifest unchanged.');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(e=>{console.error(e.message);process.exitCode=1;});
