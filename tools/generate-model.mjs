// Explicit local invocation submits a potentially billable fal request. No credentials enter the browser or repository.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {ACTORS} from '../public/production-art.js';
import {inspectGLB} from './production-glb.mjs';
const [key,image,confirm]=process.argv.slice(2);
if(!Object.hasOwn(ACTORS,key)||!image||confirm!=='--generate')throw Error('Usage: node tools/generate-model.mjs mango path-to-isolated-full-body.png --generate');
if(!process.env.FAL_KEY)throw Error('Set FAL_KEY locally first. Never paste the key into chat or commit it.');
const humanoid=['mango','pear','grape','cherry','strawberry'].includes(key),data=await readFile(image);if(data.length>12*1024*1024)throw Error('Reference exceeds 12 MB');
const type=image.toLowerCase().endsWith('.png')?'image/png':/\.jpe?g$/i.test(image)?'image/jpeg':null;if(!type)throw Error('Use a single PNG or JPEG, no concept collage.');
const {fal}=await import('@fal-ai/client');const url=await fal.storage.upload(new File([data],'reference.'+(type==='image/png'?'png':'jpg'),{type}));
const result=await fal.subscribe('fal-ai/meshy/v6/image-to-3d',{input:{image_url:url,topology:'triangle',target_polycount:humanoid?30000:20000,symmetry_mode:'auto',should_remesh:true,should_texture:true,enable_pbr:true,...(humanoid?{pose_mode:'a-pose',enable_rigging:true,rigging_height_meters:1.7,enable_animation:true,animation_action_id:0}:{} )},logs:true,onQueueUpdate:u=>console.log(u.status)});
const dir=resolve('public/art/source-models',key);await mkdir(dir,{recursive:true});
for(const name of ['model_glb','rigged_character_glb','animation_glb']){const link=result.data?.[name]?.url;if(!link)continue;const r=await fetch(link);if(!r.ok)throw Error(name+' download failed');const b=Buffer.from(await r.arrayBuffer());const stats=inspectGLB(b);await writeFile(resolve(dir,name+'.glb'),b);console.log(name,stats);}
await writeFile(resolve(dir,'generation.json'),JSON.stringify({provider:'fal-ai/meshy/v6/image-to-3d',requestId:result.requestId,humanoid},null,2));console.log('Raw candidate exported. Combine/retarget combat clips, verify face and materials, then stage via production-glb.mjs. No automatic match replacement.');
