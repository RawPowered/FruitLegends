import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {homedir} from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {parseGLB,encodeGLB} from './prepare-dragon.mjs';
import {retarget} from './prepare-champions.mjs';
import {buildEquipment} from './prepare-mango.mjs';
import {inspectGLB} from './production-glb.mjs';
import {MeshoptDecoder} from './vendor/meshopt_decoder.mjs';
export const MANGO_CLIPS=['idle','walk','attack','cast','guard','hit','death'];
export function validateSource(bytes,previousHash){
 const stats=inspectGLB(bytes),asset=parseGLB(bytes);
 if(stats.sha256===previousHash||asset.j.extras?.fruitLegendsMango)throw Error('Rejected old equipment trial: supply the new fantasy body GLB.');
 if(!stats.skins||!stats.skinned||!stats.textures)throw Error('New body must be a textured, skinned GLB. Auto-rig a clean A/T pose and export with embedded textures.');
 if(stats.triangles>45000||stats.bytes>25*1024*1024)throw Error('Remesh to <=45,000 triangles and <=25 MiB before import.');
 if(asset.j.buffers.length!==1)throw Error('Export one self-contained GLB without compressed fallback buffers.');
 return {stats,asset};
}
export function verifyFinal(stats){
 if(!stats.skins||!stats.skinned||!stats.textures||stats.triangles>45000||stats.bytes>25*1024*1024||!MANGO_CLIPS.every(k=>stats.clips.includes('FL_'+k)))throw Error('Final character exceeds budget or lacks complete animation contract.');
}
async function main(){
 const [source,...flags]=process.argv.slice(2);const options=Object.fromEntries(flags.map(a=>{const i=a.indexOf('=');return i<0?[a.slice(2),true]:[a.slice(2,i),a.slice(i+1)];}));
 if(!source||typeof options.source!=='string'||!options.source.trim()||typeof options.license!=='string'||!options.license.trim())throw Error('Usage: npm run art:mango:replace -- path.glb --source=Origin --license=Rights [--blade --fit=1 --angle=0 --yaw=0]');
 const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),dir=resolve(root,'public/art/source-models/mango'),report={schema:1,source:options.source,license:options.license,status:'failed'};
 await mkdir(dir,{recursive:true});
 try{
 let previousHash;try{previousHash=inspectGLB(await readFile(resolve(root,'public/art/source-models/champions/mango-anime-trial.glb'))).sha256;}catch(e){if(e.code!=='ENOENT')throw e;}
 const inputPath=resolve(source);let input;try{input=await readFile(inputPath);}catch(e){if(e.code==='ENOENT')throw Error('Replacement GLB not found: '+inputPath+'. This command imports an existing file; it does not generate one. Run npm run art:mango:find to locate local rigged model candidates.');throw e;}const {stats,asset}=validateSource(input,previousHash);report.input=stats;
 let current;try{current=JSON.parse(await readFile(resolve(root,'public/art/production/manifest.json'),'utf8')).actors?.mango;}catch(e){if(e.code!=='ENOENT')throw e;}
 if(current?.status==='approved')throw Error('Approved Mango preserved. Review replacement in a separate workspace; no automatic overwrite.');
 const donor=parseGLB(await readFile(resolve(homedir(),'FruitLegends-AssetLibrary','Animate-Rigged-Humanoid-No-Blender','test','human_female.glb')));await MeshoptDecoder.ready;
 asset.j.animations=(asset.j.animations||[]).filter(a=>!MANGO_CLIPS.some(k=>a.name==='FL_'+k));
 const {asset:rigged,mapped,made}=retarget(asset,donor,'mango',MeshoptDecoder);report.mapped=mapped;report.clips=made;
 const output=options.blade===true?buildEquipment(rigged,{weaponOnly:true,armorScale:Number(options.fit??1),swordAngle:Number(options.angle??0)}):rigged;
 const bytes=encodeGLB(output),final=inspectGLB(bytes);verifyFinal(final);report.output=final;report.blade=options.blade===true;
 const file=resolve(dir,'mango-replacement-'+final.sha256.slice(0,16)+'.glb');await writeFile(file,bytes);
 const result=spawnSync(process.execPath,[resolve(root,'tools/production-glb.mjs'),'mango',file,'--source='+options.source+'; Quaternius CC0 combat animations'+(report.blade?'; original FruitLegends saber':''),'--license='+options.license+'; Quaternius animations CC0-1.0','--yaw='+String(options.yaw??0),...MANGO_CLIPS.map(k=>'--'+k+'=FL_'+k)],{cwd:root,stdio:'inherit'});
 if(result.error||result.status!==0)throw result.error||Error('Staging failed');report.status='candidate';report.file=file;console.log('New fantasy body staged. Review all seven clips in Foundry before approving.');
 }catch(e){report.error=e.message;throw e;}finally{await writeFile(resolve(dir,'replacement-report.json'),JSON.stringify(report,null,2)+'\n');}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(e=>{console.error(e.message);process.exitCode=1;});
