// Local optional CC0 HDR illumination. No browser requests to external hosts.
export async function loadOrchardHDR(B,scene,qualityName){
 if(qualityName==='low')return 'DAYLIGHT';
 try{const response=await fetch('/environment/lighting.json',{cache:'no-store'});if(!response.ok)return 'DAYLIGHT';const data=await response.json();if(data.schema!==1||data.asset!=='meadow_2')return 'DAYLIGHT';
 const texture=new B.HDRCubeTexture('/environment/meadow_2_1k.hdr',scene,qualityName==='ultra'?256:128,false,true,false,true,()=>{},e=>console.warn('HDR fallback',e));
 // Direct lighting always remains available; only apply the environment once ready.
 await new Promise((resolve,reject)=>{let n=0;const id=setInterval(()=>{if(texture.isReady()){clearInterval(id);resolve();}else if(++n>=100){clearInterval(id);reject(Error('HDR texture timed out'));}},100);}).catch(e=>{texture.dispose();throw e;});
 scene.environmentTexture=texture;scene.environmentIntensity=.45;return 'MEADOW HDR';
 }catch(e){console.warn('Optional HDR unavailable',e);return 'DAYLIGHT';}
}
