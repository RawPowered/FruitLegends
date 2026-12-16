import {createServer} from 'node:http';
import {readdir,realpath,stat,readFile,open,writeFile} from 'node:fs/promises';
import {resolve,relative,extname,basename,dirname,sep,isAbsolute} from 'node:path';
import {homedir} from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {inspectGLB} from './production-glb.mjs';
const project=resolve(dirname(fileURLToPath(import.meta.url)),'..');
export const MODEL_EXTENSIONS=new Set(['.glb','.gltf','.fbx','.vrm']);
export function inside(root,path){const rel=relative(root,path);return rel!==''&&!isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+sep);}
export function category(pack){return /anime|humanoid|avatar|outfit/i.test(pack)?'Champions':/animation|animate|mesh2motion/i.test(pack)?'Animation':/nature|food|fruit/i.test(pack)?'Environment':/gobkit/i.test(pack)?'Creatures':'Other';}
export function candidateInfo(j){
 let triangles=0;for(const m of j.meshes||[])for(const p of m.primitives||[]){if((p.mode??4)===4)triangles+=(j.accessors?.[p.indices??p.attributes?.POSITION]?.count||0)/3;}
 return {triangles:Math.floor(triangles),skins:j.skins?.length||0,textures:j.textures?.length||0,clips:(j.animations||[]).map(a=>a.name||'(unnamed)'),selfContained:!(j.buffers||[]).some(x=>x.uri)&&!(j.images||[]).some(x=>x.uri&&!x.uri.startsWith('data:'))};
}
async function metadata(path){
 const fd=await open(path,'r');try{const b=Buffer.alloc(20);const {bytesRead}=await fd.read(b,0,20,0);if(bytesRead!==20||b.readUInt32LE(0)!==0x46546c67||b.readUInt32LE(4)!==2||b.readUInt32LE(16)!==0x4e4f534a)throw Error('Invalid GLB header');const n=b.readUInt32LE(12);if(!n||n>16*1024*1024||n%4||n+20>b.readUInt32LE(8))throw Error('Invalid GLB metadata size');const raw=Buffer.alloc(n);const r=await fd.read(raw,0,n,20);if(r.bytesRead!==n)throw Error('Truncated GLB');return candidateInfo(JSON.parse(raw.toString('utf8')));}finally{await fd.close();}
}
export async function scanLibrary(root){
 root=await realpath(root);const rows=[];let skipped=0;
 async function walk(dir){let children;try{children=await readdir(dir,{withFileTypes:true});}catch{skipped++;return;}for(const e of children){if(e.isSymbolicLink()||['.git','node_modules','.venv','dist','build'].includes(e.name))continue;const path=resolve(dir,e.name);if(!inside(root,path))continue;if(e.isDirectory()){await walk(path);continue;}const ext=extname(e.name).toLowerCase();if(!e.isFile()||!MODEL_EXTENSIONS.has(ext))continue;
 try{const actual=await realpath(path);if(!inside(root,actual))continue;const rel=relative(root,path),pack=rel.split(sep)[0],size=(await stat(path)).size;const row={id:createHash('sha256').update(rel).digest('hex').slice(0,24),name:basename(path),pack,category:category(pack),relative:rel,format:ext.slice(1),bytes:size,preview:false};if(ext==='.glb'||ext==='.vrm'){try{Object.assign(row,await metadata(path));row.preview=row.triangles>0&&row.selfContained&&size<=80*1024*1024;row.animationOnly=row.triangles===0&&row.clips.length>0;if(row.animationOnly)row.error='Animation-only file. Use its matching prepared model to play this clip.';}catch(err){row.error=err.message;}}rows.push({...row,path:actual});}catch{skipped++;}}}
 await walk(root);rows.sort((a,b)=>a.pack.localeCompare(b.pack)||a.relative.localeCompare(b.relative));return {root,rows,skipped};
}
async function main(){
 const arg=process.argv[2];const root=arg?resolve(arg):resolve(homedir(),'FruitLegends-AssetLibrary');const port=8091;
 console.log('Scanning '+root);const catalog=await scanLibrary(root);const preparedRoot=resolve(project,'public','art','production');let preparedReal=null;
 try{const real=await realpath(preparedRoot);if(!inside(project,real))throw Error('Prepared folder outside project');const manifest=JSON.parse(await readFile(resolve(real,'manifest.json'),'utf8'));preparedReal=real;for(const [key,e] of Object.entries(manifest.actors||{})){if(!/^[a-z-]+$/.test(key)||!new RegExp('^'+key+'-[a-f0-9]{16}\\.glb$').test(e.file||''))continue;const path=await realpath(resolve(real,e.file));if(!inside(real,path))continue;const size=(await stat(path)).size,m=await metadata(path);catalog.rows.unshift({id:createHash('sha256').update('prepared/'+e.file).digest('hex').slice(0,24),name:key==='dragon'?'Dragonfruit Dragon · prepared':key+' · prepared',pack:'Prepared Actors',category:key==='dragon'?'Creatures':key.includes('warden')||key.includes('sprout')?'Creatures':'Champions',relative:'Prepared Actors/'+e.file,format:'glb',bytes:size,...m,preview:m.triangles>0&&m.selfContained&&size<=80*1024*1024,prepared:true,path,status:e.status,license:e.license});}}catch(e){if(e.code!=='ENOENT')console.warn('Prepared catalog unavailable:',e.message);}
 const byId=new Map(catalog.rows.map(r=>[r.id,r]));
 const rows=catalog.rows.map(({path,...r})=>r);await writeFile(resolve(catalog.root,'FruitLegends-Catalog.json'),JSON.stringify({schema:1,rows:rows.filter(r=>!r.prepared),skipped:catalog.skipped},null,2));
 console.log(rows.length+' models indexed; '+rows.filter(r=>r.preview).length+' previewable GLB/VRM candidates; '+catalog.skipped+' inaccessible entries.');
 const routes=new Map([['/', ['tools/library.html','text/html; charset=utf-8']],['/library.js',['tools/library.js','text/javascript; charset=utf-8']],['/vendor/babylon.js',['node_modules/babylonjs/babylon.js','text/javascript']],['/vendor/loaders.js',['node_modules/babylonjs-loaders/babylonjs.loaders.min.js','text/javascript']]]);
 const server=createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self' 'unsafe-eval'; style-src 'unsafe-inline'; connect-src 'self' blob: data:; img-src 'self' blob: data:; worker-src blob:; object-src 'none'; frame-ancestors 'none'");
 try{if(req.method!=='GET'||req.headers.host!=='127.0.0.1:'+port){res.writeHead(403).end();return;}const url=new URL(req.url,'http://127.0.0.1:'+port);
 if(url.pathname==='/catalog'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({root:catalog.root,rows,skipped:catalog.skipped}));return;}
 const route=routes.get(url.pathname);if(route){const b=await readFile(resolve(project,route[0]));res.setHeader('Content-Type',route[1]);res.end(b);return;}
 const m=/^\/model\/([a-f0-9]{24})\.glb$/.exec(url.pathname);if(m){const row=byId.get(m[1]);if(!row?.preview){res.writeHead(404).end();return;}const actual=await realpath(row.path);if(!inside(row.prepared?preparedReal:catalog.root,actual)||actual!==row.path||(await stat(actual)).size>80*1024*1024){res.writeHead(403).end();return;}const b=await readFile(actual);inspectGLB(b);res.setHeader('Content-Type','model/gltf-binary');res.end(b);return;}
 res.writeHead(404).end();
 }catch(err){res.writeHead(422,{'Content-Type':'text/plain; charset=utf-8'}).end('Asset unavailable: '+err.message);}
 });
 server.listen(port,'127.0.0.1',()=>console.log('Asset Library: http://127.0.0.1:'+port+' (Ctrl+C to stop)'));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(e=>{console.error(e.message);process.exitCode=1;});
