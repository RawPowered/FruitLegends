// Clone-only complexion finishing using measured landmarks on the actual donor UV atlas.
// Original skin tone and texture detail are retained; reduce baked gray orbital shadows.
import {decodePNG,encodePNG} from './dragon-skin.mjs';
const clamp=x=>Math.max(0,Math.min(255,x)),bell=(x,c,w)=>Math.exp(-(((x-c)/w)**2));
export function retouchSkinPixel(rgb,u,v){
 const [r,g,b]=rgb,skin=Math.max(0,Math.min(1,(r-b-9)/35)),face=bell(u,.184,.118)*bell(v,.204,.115);
 const orbit=(bell(u,.132,.031)+bell(u,.236,.031))*bell(v,.177,.022);
 const cheeks=(bell(u,.095,.044)+bell(u,.274,.044))*bell(v,.220,.027);
 const lip=bell(u,.184,.033)*bell(v,.263,.010),brow=(bell(u,.132,.029)+bell(u,.236,.029))*bell(v,.148,.014);
 const warmth=face*skin,gray=face*orbit*Math.max(0,Math.min(1,(26-(r-b))/26));
 return [r+5*warmth+12*gray+5*cheeks+7*lip-3*brow,g+3*warmth+7*gray-3*cheeks-4*lip-4*brow,b+2*warmth-5*gray+3*cheeks+1*lip-5*brow].map(x=>Math.round(clamp(x)));
}
function readImage(result,m){
 const t=result.j.textures[m.pbrMetallicRoughness.baseColorTexture.index],image=result.j.images[t.source],view=result.j.bufferViews[image.bufferView];
 if(image.mimeType!=='image/png'||view.buffer!==0)throw Error('Expected embedded donor PNG');
 return {image,view};
}
export function finishComplexion(result,decode=decodePNG,encode=encodePNG){
 const {j}=result,skin=j.materials.find(m=>m.name==='MI_Superhero_Female'),brows=j.materials.find(m=>m.name==='MI_Hair_2'),eyes=j.materials.find(m=>m.name==='MI_Eyes');
 if(!skin||!brows||!eyes)throw Error('Native complexion materials missing');
 const {image,view}=readImage(result,skin),img=decode(result.bin.subarray(view.byteOffset||0,(view.byteOffset||0)+view.byteLength));
 if(img.w!==2048||img.h!==2048)throw Error('Unexpected donor skin atlas: review face landmarks before retouch');
 for(let y=0;y<img.h;y++)for(let x=0;x<img.w;x++){if(x/img.w>.35||y/img.h>.35)continue;const i=(y*img.w+x)*img.channels;img.pixels.set(retouchSkinPixel([img.pixels[i],img.pixels[i+1],img.pixels[i+2]],x/img.w,y/img.h),i);}
 const png=encode(img),start=result.bin.length,pre=Buffer.alloc((4-start%4)%4),off=start+pre.length,post=Buffer.alloc((4-png.length%4)%4);
 image.bufferView=j.bufferViews.push({buffer:0,byteOffset:off,byteLength:png.length})-1;image.name='Mango complexion / UV retouch';
 // Eliminate baked superhero muscle normals and gray donor brow map from this clone.
 delete skin.normalTexture;delete skin.pbrMetallicRoughness.metallicRoughnessTexture;
 delete brows.normalTexture;delete brows.pbrMetallicRoughness.baseColorTexture;brows.pbrMetallicRoughness.baseColorFactor=[.16,.051,.018,1];brows.pbrMetallicRoughness.roughnessFactor=.69;
 eyes.pbrMetallicRoughness.roughnessFactor=.24;skin.pbrMetallicRoughness.roughnessFactor=.57;
 const bin=Buffer.concat([result.bin,pre,png,post]);j.buffers[0].byteLength=bin.length;
 j.extras.fruitLegendsMango.complexion='donor atlas UV retouch / warm orbital and cheek finish';
 return {...result,bin};
}
// Remove unreferenced images and textures before the final accessor/view compaction.
// Only standard texture sources and known extension texture-info objects are accepted.
export function pruneTextures(j){
 const used=new Set(),refs=new Map();
 function visit(o){if(!o||typeof o!=='object')return;for(const [k,v] of Object.entries(o)){if(k.endsWith('Texture')&&v&&Number.isInteger(v.index)){used.add(v.index);refs.set(v,v.index);}else visit(v);}}
 for(const m of j.materials||[])visit(m);
 const tm=new Map(),im=new Map(),images=[],textures=[];
 for(const i of [...used].sort((a,b)=>a-b)){const t=j.textures[i];if(!t||!Number.isInteger(t.source)||t.extensions)throw Error('Unsupported texture source during compaction');
 if(!im.has(t.source)){const image=j.images[t.source];if(!image)throw Error('Missing texture image');im.set(t.source,images.push(image)-1);}
 tm.set(i,textures.push({...t,source:im.get(t.source)})-1);}
 for(const [ref,original] of refs)ref.index=tm.get(original);
 j.images=images;j.textures=textures;return j;
}
