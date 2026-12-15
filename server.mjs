import http from 'node:http';
import {createReadStream,statSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('./public/',import.meta.url));
const vendor=fileURLToPath(new URL('./node_modules/babylonjs/babylon.js',import.meta.url));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.glb':'model/gltf-binary','.json':'application/json'};
const port=Number(process.env.PORT||8090);
http.createServer((req,res)=>{
 try {
 if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);return res.end();}
 const p=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 const f=p==='/vendor/babylon.js'?vendor:resolve(root,'.'+(p==='/'?'/index.html':p));
 if(f!==vendor&&!f.startsWith(resolve(root)+sep)){res.writeHead(403);return res.end();}
 if(!statSync(f).isFile()){res.writeHead(404);return res.end();}
 res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream','X-Content-Type-Options':'nosniff','Cache-Control':'no-store'});
 if(req.method==='HEAD')return res.end(); createReadStream(f).on('error',()=>res.destroy()).pipe(res);
 }catch{res.writeHead(404);res.end('Not found');}
}).listen(port,'127.0.0.1',()=>console.log('FruitLegends: http://127.0.0.1:'+port));
