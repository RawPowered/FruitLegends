// Local optional CC0 HDR illumination. No browser requests to external hosts.
export async function loadOrchardHDR(B,scene,qualityName,intensity=.22){
 if(qualityName==='low')return 'DAYLIGHT';
 try{const response=await fetch('/environment/lighting.json',{cache:'no-store'});if(!response.ok)return 'DAYLIGHT';const data=await response.json();if(data.schema!==1||data.asset!=='meadow_2')return 'DAYLIGHT';
 const texture=new B.HDRCubeTexture('/environment/meadow_2_1k.hdr',scene,qualityName==='ultra'?256:128,false,true,false,true,()=>{},e=>console.warn('HDR fallback',e));
 // Direct lighting always remains available; only apply the environment once ready.
 await new Promise((resolve,reject)=>{let n=0;const id=setInterval(()=>{if(texture.isReady()){clearInterval(id);resolve();}else if(++n>=100){clearInterval(id);reject(Error('HDR texture timed out'));}},100);}).catch(e=>{texture.dispose();throw e;});
 scene.environmentTexture=texture;scene.environmentIntensity=intensity;return 'MEADOW HDR';
 }catch(e){console.warn('Optional HDR unavailable',e);return 'DAYLIGHT';}
}

export async function loadBarkDetail(B,scene,material){try{const r=await fetch('/environment/bark.json');if(!r.ok)return false;const data=await r.json();if(data.schema!==1||data.asset!=='bark_brown_02')return false;const load=(name,gamma)=>new Promise((resolve,reject)=>{const t=new B.Texture('/environment/'+name,scene,false,false,B.Texture.TRILINEAR_SAMPLINGMODE,()=>resolve(t),()=>{t.dispose();reject(Error('Bark map missing'));});t.gammaSpace=gamma;});const diffuse=await load('bark-color.jpg',true),normal=await load('bark-normal.jpg',false);normal.level=.48;material.albedoTexture=diffuse;material.bumpTexture=normal;material.albedoColor=B.Color3.White();return true;}catch(e){console.warn('Optional bark maps unavailable',e);return false;}}

// Synthetic local daylight fallback only for explicit local character trials.
export async function loadTrialDaylight(B,scene,qualityName,intensity=.36){
 if(qualityName==='low')return 'DAYLIGHT';let texture;
 try{const path='/art/source-models/mango/orchard-preview.hdr',r=await fetch(path,{method:'HEAD'});if(!r.ok)return 'DAYLIGHT';
 texture=new B.HDRCubeTexture(path,scene,128,false,true,false,true);
 await new Promise((resolve,reject)=>{let n=0;const id=setInterval(()=>{if(texture.isReady()){clearInterval(id);resolve();}else if(++n>=100){clearInterval(id);reject(Error('Trial HDR timed out'));}},100);});
 scene.environmentTexture=texture;scene.environmentIntensity=intensity;return 'TRIAL ORCHARD HDR';
 }catch(e){texture?.dispose();console.warn('Trial HDR unavailable',e);return 'DAYLIGHT';}
}
