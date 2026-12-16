// Art-directed leaf textures for the pinned Quaternius kit. Preserve silhouette alpha and
// source luminance detail, replace incompatible purple/neon chroma. No remote runtime requests.
export const LEAF_TEXTURES=Object.freeze({
 canopy:{Leaves_NormalTree:'Leaves_NormalTree_C.png'},
 twisted:{Leaves_TwistedTree:'Leaves_TwistedTree_C.png'},
 fern:{Leaves:'Leaves.png'},
 bush:{Leaves_NormalTree:'Leaves_NormalTree_C.png'},
 flowers:{Leaves:'Leaves.png'},
 broadleaf:{Leaves:'Leaves.png'},
 groundleaf:{Grass:'Grass.png'},
 berry:{Leaves_TwistedTree:'Leaves_TwistedTree_C.png'}
});
const clamp=v=>Math.max(0,Math.min(255,Math.round(v)));
export function leafRGB(r,g,b,key){
 const l=(Math.max(r,g,b)*.63+(r*.2126+g*.7152+b*.0722)*.37)/255;
 const t=Math.pow(l,.88);
 const palettes={
  canopy:[[15,39,29],[98,157,86]],twisted:[[15,36,33],[78,135,103]],
  fern:[[16,43,30],[91,151,81]],bush:[[20,43,30],[108,154,78]],
  flowers:[[20,43,30],[103,149,78]],broadleaf:[[15,42,35],[79,153,107]],
  groundleaf:[[24,48,29],[118,162,79]],berry:[[20,38,34],[84,125,91]]
 };
 const [dark,light]=palettes[key]||palettes.canopy;
 return dark.map((v,i)=>clamp(v+(light[i]-v)*t));
}
export function recolorPixels(pixels,key){
 for(let i=0;i<pixels.length;i+=4){
  const rgb=leafRGB(pixels[i],pixels[i+1],pixels[i+2],key);
  pixels[i]=rgb[0];pixels[i+1]=rgb[1];pixels[i+2]=rgb[2];
 }
 return pixels;
}
function imageFrom(url){return new Promise((resolve,reject)=>{
 const img=new Image(),timer=setTimeout(()=>reject(Error('Leaf texture timed out: '+url)),20000);
 img.onload=()=>{clearTimeout(timer);resolve(img);};
 img.onerror=()=>{clearTimeout(timer);reject(Error('Leaf texture unavailable: '+url));};
 img.src=url;
});}
export async function normalizeCalderaLeaves(B,scene,container,key){
 const table=LEAF_TEXTURES[key];if(!table)return 0;
 const materials=new Set(container.meshes.flatMap(m=>m.material?.subMaterials||[m.material]).filter(Boolean));
 let count=0;
 for(const material of materials){
  const filename=table[material.name];if(!filename)continue;
  const source=material.albedoTexture;if(!source)throw Error('Missing original leaf texture: '+key);
  const img=await imageFrom('/art/caldera/'+key+'/'+filename);
  const width=img.naturalWidth,height=img.naturalHeight;
  if(!width||!height||width>4096||height>4096)throw Error('Invalid leaf texture dimensions: '+key);
  const texture=new B.DynamicTexture('Caldera leaf atlas '+key,{width,height},scene,true,B.Texture.TRILINEAR_SAMPLINGMODE);
  const ctx=texture.getContext();ctx.drawImage(img,0,0);
  const data=ctx.getImageData(0,0,width,height);recolorPixels(data.data,key);ctx.putImageData(data,0,0);
  texture.hasAlpha=source.hasAlpha;texture.gammaSpace=true;
  for(const prop of ['uOffset','vOffset','uScale','vScale','uAng','vAng','wAng','wrapU','wrapV','coordinatesIndex','coordinatesMode'])if(source[prop]!==undefined)texture[prop]=source[prop];
  texture.anisotropicFilteringLevel=8;texture.update(false);
  container.textures.push(texture);
  material.albedoTexture=texture;material.albedoColor=B.Color3.White();material.metallic=0;material.roughness=.92;
  // Imported COLOR_0 can carry an incompatible seasonal palette. Keep the baked texture detail,
  // and retain the original vertex color buffer in the container for possible art inspection.
  for(const mesh of container.meshes)if(mesh.material===material)mesh.useVertexColors=false;
  count++;
 }
 if(!count)throw Error('No expected foliage material found: '+key);
 return count;
}
