const $=id=>document.getElementById(id);
let last=0,failed=false;
export async function stage(p,title,detail=''){
 if(failed)return;last=Math.max(last,Math.min(100,p));
 $('bootStage').textContent=title;$('bootDetail').textContent=detail;
 $('bootFill').style.width=last+'%';$('bootPercent').textContent=last+'%';
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
}
export function failBoot(error){failed=true;$('matchBoot').hidden=false;$('bootStage').textContent='Unable to enter battle';$('bootDetail').textContent=String(error?.message||error);$('bootActions').hidden=false;$('bootRetry').onclick=()=>location.reload();console.error('Match startup failed',error);}
export async function awaitReady(scene,timeout=120000){
 let timer;try{await Promise.race([scene.whenReadyAsync(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Graphics preparation timed out. Check browser console and local assets.')),timeout);})]);}
 finally{clearTimeout(timer);}
}
export async function finishBoot(){await stage(100,'Ready for battle','All required world assets loaded');$('matchBoot').hidden=true;}
