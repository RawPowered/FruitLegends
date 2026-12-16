import {corridor,riverX,CAMPS,terrainHeight} from './map-layout.js';
export const PACK_REVISION='fruit-earth-04';
export const ASSET_MODELS=Object.freeze({tree:'nature/CommonTree_1.gltf',bush:'nature/Bush_Common_Flowers.gltf',fern:'nature/Fern_1.gltf',flowers:'nature/Flower_3_Group.gltf',dragon:'creatures/YellowDragon.gltf',mushroom:'creatures/Mushroom.gltf',bee:'creatures/Bee.gltf'});
export function gardenSites(lanes,mode,quality='high'){
 const sites=[],count=quality==='low'?22:quality==='ultra'?64:42;let seed=61421;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let n=0;n<count*35&&sites.length<count;n++){const x=rnd()*39-19.5,z=rnd()*29-14.5;if(corridor(x,z,lanes,.75)||Math.abs(x)>18||mode!=='duel'&&(Math.abs(x-riverX(z))<3||Math.hypot(x,z-5)<4.2||CAMPS.some(c=>Math.hypot(x-c.x,z-c.z)<2.65))||sites.some(p=>Math.hypot(p.x-x,p.z-z)<1.05))continue;const type=sites.length%5===0?'bush':sites.length%3===0?'fern':'flowers';sites.push({type,x,z,height:type==='bush'?.62:type==='fern'?.48:.28,angle:rnd()*Math.PI*2});}
 return sites;
}
export function portraitPath(name){const k=String(name).toLowerCase();return ['mango','pear','grape','cherry','strawberry','dragon'].includes(k)?'/art/portraits/'+k+'.webp':null;}
export function attachPortrait(el,name){const url=portraitPath(name);if(!url)return;const img=document.createElement('img');img.alt='';img.className='conceptPortrait';img.onload=()=>el.replaceChildren(img);img.src=url;}
export async function loadArtPack(B,scene){
 const containers=new Map();try{const r=await fetch('/art/manifest.json',{cache:'no-store'});if(!r.ok)return {containers,status:'ART PACK NOT INSTALLED'};const m=await r.json();if(m.schema!==1||m.revision!==PACK_REVISION)throw Error('Art pack revision mismatch');
 const allowed=Object.keys(ASSET_MODELS).filter(k=>m.models?.includes(k));await Promise.allSettled(allowed.map(async k=>{const path=ASSET_MODELS[k],at=path.lastIndexOf('/'),c=await B.SceneLoader.LoadAssetContainerAsync('/art/'+path.slice(0,at+1),path.slice(at+1),scene);containers.set(k,c);}));
 return {containers,status:'ART PACK '+containers.size+'/'+allowed.length+' LOADED'};
 }catch(e){console.warn('Optional art pack unavailable',e);return {containers,status:'ART PACK NOT INSTALLED'};}
}
export function instantiateArt(B,scene,pack,key,parent,height,shadow,animated=false,maxWidth=Infinity){
 const c=pack.containers.get(key);if(!c)return null;
 const instance=c.instantiateModelsToScene(n=>'fruit-art '+key+' '+n,false,{doNotInstantiate:animated});
 const anchor=new B.TransformNode('imported '+key,scene);for(const n of instance.rootNodes)n.parent=anchor;
 const meshes=anchor.getChildMeshes(false),lo=new B.Vector3(Infinity,Infinity,Infinity),hi=new B.Vector3(-Infinity,-Infinity,-Infinity);
 for(const mesh of meshes){if(!mesh.getTotalVertices())continue;mesh.computeWorldMatrix(true);const b=mesh.getBoundingInfo().boundingBox;lo.minimizeInPlace(b.minimumWorld);hi.maximizeInPlace(b.maximumWorld);mesh.isPickable=false;mesh.receiveShadows=true;if(shadow)shadow.addShadowCaster(mesh);}
 const span=hi.y-lo.y;if(!Number.isFinite(span)||span<.0001){anchor.dispose();for(const a of instance.animationGroups)a.dispose();for(const s of instance.skeletons)s.dispose();return null;}
 const s=height/span,wide=Math.max(hi.x-lo.x,hi.z-lo.z),horizontal=Math.min(s,maxWidth/Math.max(wide,.0001));anchor.scaling.set(horizontal,s,horizontal);anchor.position.set(-(lo.x+hi.x)*horizontal*.5,-lo.y*s,-(lo.z+hi.z)*horizontal*.5);anchor.parent=parent;for(const a of instance.animationGroups)a.stop();
 let current=null;const clip=regex=>instance.animationGroups.find(a=>regex.test(a.name.toLowerCase())),idle=clip(/idle|breath/),walk=clip(/walk|run|fly/),attack=clip(/attack|bite|cast/);
 return {anchor,height,tick(dt,moving,u){if(!animated)return;const next=(u.wind?attack:moving?walk:idle)||idle||instance.animationGroups[0];if(next&&next!==current){current?.stop();current=next;current.start(true,1);}},dispose(){for(const a of instance.animationGroups)a.dispose();for(const s of instance.skeletons)s.dispose();anchor.dispose();}};
}
export function dressImportedGarden(B,scene,pack,{lanes,mode,qualityName,shadows,forest}){
 let count=0;const place=(type,x,z,height,angle)=>{if(!pack.containers.has(type))return;const root=new B.TransformNode('imported garden',scene);try{const a=instantiateArt(B,scene,pack,type,root,height,shadows);if(!a){root.dispose();return;}root.position.set(x,terrainHeight(x,z,lanes,mode),z);root.rotation.y=angle;count++;}catch(e){root.dispose();console.warn('Garden asset failed',type,e);}};
 for(const p of gardenSites(lanes,mode,qualityName))place(p.type,p.x,p.z,p.height,p.angle);
 for(const [i,p] of forest.entries())if(i%2===0)place('tree',p.x,p.z,2.7,i*2.4);return count;
}
