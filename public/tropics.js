
import {corridor,riverX,CAMPS,terrainHeight} from './map-layout.js';
import {seeded} from './world-quality.js';
import {instantiateArt} from './art-pack.js';
export const TROPICS_PROPS=Object.freeze({palm:'tree_palmDetailedTall.glb',palmShort:'tree_palmDetailedShort.glb',palmBend:'tree_palmBend.glb',broadleaf:'plant_flatTall.glb',groundleaf:'grass_leafsLarge.glb',bush:'plant_bushDetailed.glb',orchid:'flower_purpleB.glb',hibiscus:'flower_redB.glb',lily:'lily_large.glb',cliff:'rock_tallA.glb',boulder:'rock_largeB.glb',rock:'rock_largeD.glb'});
export function tropicalSites(forest,lanes,mode,qualityName='high'){
 const rng=seeded(163907),sites=[],limit=qualityName==='low'?45:qualityName==='ultra'?105:75;
 for(const [i,o] of forest.entries())sites.push({type:['palm','palmBend','palmShort'][i%3],x:o.x,z:o.z,height:2.4+rng()*.65,angle:rng()*Math.PI*2});
 function safe(x,z){return !corridor(x,z,lanes,.6)&&Math.abs(x)<18.5&&Math.abs(z)<14.5&&(mode==='duel'||Math.abs(x-riverX(z))>3&&Math.hypot(x,z-5)>4.2&&!CAMPS.some(c=>Math.hypot(x-c.x,z-c.z)<2.5))&&!forest.some(o=>Math.hypot(x-o.x,z-o.z)<.85);}
 for(let i=0;i<limit*30&&sites.length<limit+forest.length;i++){const x=rng()*37-18.5,z=rng()*29-14.5;if(!safe(x,z)||sites.some(p=>Math.hypot(p.x-x,p.z-z)<.65))continue;
 const type=['broadleaf','groundleaf','bush','orchid','hibiscus','rock','lily'][sites.length%7],height=type==='bush'?.52:type==='broadleaf'?.69:type==='rock'?.24:.18+rng()*.18;sites.push({type,x,z,height,angle:rng()*Math.PI*2});}
 for(const side of [-1,1])for(let i=0;i<15;i++){const x=-28+i*4,z=side*(17.8+rng()*1.2);if(mode!=='duel'&&Math.abs(x-riverX(z))<3.8)continue;sites.push({type:i%3?'cliff':'boulder',x,z,height:side===1?1.1+rng()*1.8:.55+rng()*.65,angle:rng()*Math.PI*2});if(side===1&&i%2===0)sites.push({type:'palm',x,z:z+.8,height:3.1+rng()*.8,angle:rng()*Math.PI*2});}
 return sites;
}
// The Kenney Nature Kit uses untextured material colors. Preserve bark and flowers, shift only cyan-green foliage.
export function foliageRGB(r,g,b){
 if(g<=r*1.13||b<g*.58||b>g*1.48)return [r,g,b];
 const l=Math.max(r,g,b);return [Math.min(1,l*.54),Math.min(1,l*1.04),Math.min(1,l*.24)];
}
function recolorContainer(B,c){
 const materials=new Set(c.meshes.flatMap(m=>m.material?.subMaterials||[m.material]).filter(Boolean));
 for(const m of materials){const color=m.albedoColor||m.diffuseColor;if(!color||m.albedoTexture||m.diffuseTexture)continue;const [r,g,b]=foliageRGB(color.r,color.g,color.b);color.set(r,g,b);if('roughness'in m)m.roughness=.88;}
 // Some exporters encode the palette in COLOR_0 instead of a material.
 for(const m of c.meshes){const data=m.getVerticesData?.(B.VertexBuffer.ColorKind);if(!data||!m.getTotalVertices())continue;const stride=data.length/m.getTotalVertices();if(stride!==3&&stride!==4)continue;const colors=Array.from(data);for(let i=0;i<colors.length;i+=stride){const rgb=foliageRGB(colors[i],colors[i+1],colors[i+2]);colors[i]=rgb[0];colors[i+1]=rgb[1];colors[i+2]=rgb[2];}m.setVerticesData(B.VertexBuffer.ColorKind,colors);}
}
export async function loadTropics(B,scene){
 const containers=new Map();try{const response=await fetch('/art/tropics/manifest.json',{cache:'no-store'});if(!response.ok)return {containers,ready:false};const m=await response.json();if(m.schema!==1)return {containers,ready:false};
 await Promise.allSettled(Object.keys(TROPICS_PROPS).filter(k=>m.models?.includes(k)).map(async key=>{const c=await B.SceneLoader.LoadAssetContainerAsync('/art/tropics/',key+'.glb',scene);if(c.meshes.some(m=>m.getTotalVertices()>0)){if(['palm','palmShort','palmBend','broadleaf','groundleaf','bush'].includes(key))recolorContainer(B,c);containers.set(key,c);}else c.dispose();}));
 }catch(e){console.warn('Tropics art pack unavailable',e);}
 return {containers,ready:['palm','palmShort','palmBend'].every(k=>containers.has(k))};
}
export function dressTropics(B,scene,pack,{forest,lanes,mode,qualityName,shadows}){
 if(!pack.ready)return 0;let count=0;
 for(const p of tropicalSites(forest,lanes,mode,qualityName)){if(!pack.containers.has(p.type))continue;const root=new B.TransformNode('Tropics '+p.type,scene);try{const art=instantiateArt(B,scene,pack,p.type,root,p.height,p.height>.6?shadows:null);if(!art){root.dispose();continue;}root.position.set(p.x,terrainHeight(p.x,p.z,lanes,mode),p.z);root.rotation.y=p.angle;count++;}catch(e){root.dispose();console.warn('Tropics prop failed',p.type,e);}}
 return count;
}
