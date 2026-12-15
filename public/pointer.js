// Screen-aware targeting and optional mouse confinement; no simulated OS-wide input capture.
export const POINTER_RULES=Object.freeze({holdInterval:.13,holdDistance:.34,aimInterval:1/30});
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export function boundedPoint(x,z){return {x:clamp(x,-23,23),z:clamp(z,-15,15)};}
export function chooseTarget(candidates,x,y){
 let best=null,score=Infinity;for(const c of candidates){const dx=(x-c.x)/Math.max(10,c.rx),dy=(y-c.y)/Math.max(10,c.ry),d=dx*dx+dy*dy;if(d>1)continue;const value=d+(c.kind==='hero'?-.13:c.kind==='minion'?.12:0);if(value<score){score=value;best=c;}}return best?.id??null;
}
export function createPointer({canvas,doc=document,win=window,onMove,onRelease,report}){
 let x=0,y=0,active=false,held=false,last=null,clock=0,locked=false;
 const cursor=doc.createElement('div');cursor.className='battleCursor';cursor.hidden=true;doc.body.append(cursor);
 function coords(e){const r=canvas.getBoundingClientRect();if(locked){x=clamp(x+(e.movementX||0),0,r.width-1);y=clamp(y+(e.movementY||0),0,r.height-1);}else{x=clamp(e.clientX-r.left,0,r.width-1);y=clamp(e.clientY-r.top,0,r.height-1);}active=true;cursor.style.transform='translate('+ (r.left+x)+'px,'+(r.top+y)+'px)';return {x,y};}
 function style(mode){canvas.dataset.cursor=mode;cursor.dataset.cursor=mode;cursor.hidden=!locked||!active;}
 function stop(){held=false;last=null;clock=0;onRelease?.();}
 function release(){stop();active=false;cursor.hidden=true;if(doc.pointerLockElement===canvas)doc.exitPointerLock?.();}
 function changed(){locked=doc.pointerLockElement===canvas;if(!locked){stop();active=false;}canvas.classList.toggle('pointerLocked',locked);cursor.hidden=!locked;report(locked);}
 function move(e){const p=coords(e);onMove(p);}
 function down(e){const p=coords(e);if(e.button===2&&e.pointerType==='mouse'){held=true;last=null;clock=0;}return p;}
 function tick(dt,aim,move){if(!held||!active||!aim)return;clock+=dt;if(clock<POINTER_RULES.holdInterval)return;if(last&&Math.hypot(aim.x-last.x,aim.z-last.z)<POINTER_RULES.holdDistance)return;clock=0;last={...aim};move();}
 canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerleave',()=>{if(!locked){active=false;stop();}});
 win.addEventListener('pointerup',e=>{if(e.button===2)stop();},true);win.addEventListener('pointercancel',stop,true);win.addEventListener('blur',release);doc.addEventListener('visibilitychange',()=>{if(doc.hidden)release();});doc.addEventListener('pointerlockchange',changed);doc.addEventListener('pointerlockerror',()=>report(false));
 return {down,style,stop,release,tick,point:()=>active?{x,y}:null,async toggle(){if(locked){release();return;}canvas.focus({preventScroll:true});try{await canvas.requestPointerLock?.();}catch{report(false);}},isLocked:()=>locked};
}
