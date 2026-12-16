import http from 'node:http';
import {randomBytes} from 'node:crypto';
import {Rooms} from './rooms.mjs';
import {createReadStream,statSync,readFileSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('./public/',import.meta.url));
const vendor=fileURLToPath(new URL('./node_modules/babylonjs/babylon.js',import.meta.url));
const loaders=fileURLToPath(new URL('./node_modules/babylonjs-loaders/babylonjs.loaders.min.js',import.meta.url));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.webp':'image/webp','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.hdr':'application/octet-stream'};
const port=Number(process.env.PORT||8090);
const version=JSON.parse(readFileSync(new URL('./package.json',import.meta.url),'utf8')).version;
const rooms=new Rooms(()=>randomBytes(24).toString('hex'));setInterval(()=>rooms.tick(),1000/30).unref();
const send=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));};
async function body(req){let chunks=[],length=0;for await(const chunk of req){length+=chunk.length;if(length>4096)throw Error('Request too large');chunks.push(chunk);}return JSON.parse(Buffer.concat(chunks).toString('utf8'));}
async function api(req,res,p){const origin=req.headers.origin;if(origin&&origin!=='http://127.0.0.1:'+port&&origin!=='http://localhost:'+port)return send(res,403,{error:'Origin denied'});const token=(req.headers.authorization||'').replace(/^Bearer /,'');try{if(p==='/api/health'&&req.method==='GET')return send(res,200,{service:'FruitLegends',version,instance:process.env.FL_LAUNCH_INSTANCE||null});if(p==='/api/join'&&req.method==='POST'){const b=await body(req);return send(res,200,rooms.join(b.room,b.hero));}if(p==='/api/state'&&req.method==='GET')return send(res,200,rooms.state(token));if(p==='/api/command'&&req.method==='POST')return send(res,200,{accepted:rooms.command(token,await body(req))});if(p==='/api/leave'&&req.method==='POST'){rooms.leave(token);return send(res,200,{ok:true});}return send(res,404,{error:'Unknown API route'});}catch(e){return send(res,400,{error:e.message});}}
http.createServer((req,res)=>{
 try {
 const p=decodeURIComponent(new URL(req.url,'http://localhost').pathname);if(p.startsWith('/api/')){void api(req,res,p);return;}
 if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);return res.end();}
 const f=p==='/vendor/babylon.js'?vendor:p==='/vendor/babylon-loaders.js'?loaders:resolve(root,'.'+(p==='/'?'/index.html':p));
 if(f!==vendor&&f!==loaders&&!f.startsWith(resolve(root)+sep)){res.writeHead(403);return res.end();}
 if(!statSync(f).isFile()){res.writeHead(404);return res.end();}
 res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream','X-Content-Type-Options':'nosniff','Cache-Control':'no-store'});
 if(req.method==='HEAD')return res.end(); createReadStream(f).on('error',()=>res.destroy()).pipe(res);
 }catch{res.writeHead(404);res.end('Not found');}
}).listen(port,'127.0.0.1',()=>console.log('FruitLegends: http://127.0.0.1:'+port));
