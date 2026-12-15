// Scope keyboard ownership to the battlefield. Reserved browser shortcuts require permission
// and actual fullscreen; Shift+QWER always provides an ordinary-key alternative.
export const LOCK_CODES=Object.freeze(['KeyQ','KeyW','KeyE','KeyR']);
export const ABILITY_CODES=LOCK_CODES;
export const INPUT_ACTIONS=Object.freeze({KeyA:'attackMove',KeyS:'stop',KeyB:'recall',KeyP:'shop',KeyY:'camera',Space:'center',Tab:'scoreboard',Escape:'cancel',KeyF:'fullscreen'});
const KEY_CODES=Object.freeze({q:'KeyQ',w:'KeyW',e:'KeyE',r:'KeyR',a:'KeyA',s:'KeyS',b:'KeyB',p:'KeyP',y:'KeyY',f:'KeyF',' ':'Space',spacebar:'Space',tab:'Tab',escape:'Escape'});
export function codeFor(e){const key=String(e.key||'').toLowerCase();return e.code&&e.code!=='Unidentified'?e.code:KEY_CODES[key]||(/^[1-6]$/.test(key)?'Digit'+key:'');}
export function isEditing(target){return !!(target?.isContentEditable||target?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"],[role="combobox"]'));}
export function isInteractive(target){return isEditing(target)||!!target?.closest?.('button,a,summary,[role="button"],[role="dialog"]');}
export function resolveShortcut(e,scope='match'){
 if(e.isComposing||e.keyCode===229||e.metaKey||e.altKey||e.getModifierState?.('AltGraph')||scope==='editing'||scope==='inactive')return null;
 const code=codeFor(e),slot=ABILITY_CODES.indexOf(code);
 if(scope==='modal'){if(!e.ctrlKey&&!e.shiftKey&&(code==='Escape'||code==='KeyP'))return {action:code==='Escape'?'cancel':'shop',code};return null;}
 if(slot>=0){if(e.ctrlKey&&e.shiftKey)return null;return {action:e.ctrlKey||e.shiftKey?'rank':'cast',slot,code};}
 if(e.ctrlKey||e.shiftKey)return null;
 if(/^Digit[1-6]$/.test(code)||/^Numpad[1-6]$/.test(code)&&/^[1-6]$/.test(e.key))return {action:'item',slot:Number(code.at(-1))-1,code};
 const action=INPUT_ACTIONS[code];return action?{action,code}:null;
}
export function createInputState({scope,dispatch,release,reset}){
 const held=new Map();
 function swallow(e){if(e.cancelable!==false)e.preventDefault();e.stopImmediatePropagation?.();}
 function down(e){
 const binding=resolveShortcut(e,scope(e));if(!binding)return false;
 // Suppress browser default behavior for every delivered event, including repeats.
 swallow(e);if(e.repeat||held.has(binding.code))return true;
 held.set(binding.code,binding);dispatch(binding,e);return true;
 }
 function up(e){const code=codeFor(e),binding=held.get(code);if(!binding)return false;held.delete(code);swallow(e);release(binding,e);return true;}
 function clear(){for(const binding of held.values())release(binding);held.clear();reset();}
 return {down,up,clear,heldCount:()=>held.size};
}
export function createKeyboardCapture({doc,keyboard,report}){
 let wanted=false,locked=false,pending=null,epoch=0,denied=false;
 function update(){report(locked?'KEYBOARD CAPTURED':doc.fullscreenElement?'FULLSCREEN · SHIFT TO RANK':'WINDOWED · SHIFT TO RANK',locked);}
 function unlock(){epoch++;locked=false;try{keyboard?.unlock?.();}catch{}update();}
 async function acquire(){
 if(!wanted||denied||!doc.fullscreenElement||!keyboard?.lock||locked||pending){update();return false;}
 const generation=epoch;
 // Promise turn prevents a synchronous API exception from leaving a stale pending reference.
 pending=Promise.resolve().then(()=>keyboard.lock([...LOCK_CODES])).then(()=>{if(generation!==epoch||!wanted||!doc.fullscreenElement){try{keyboard.unlock?.();}catch{}return false;}locked=true;return true;}).catch(()=>{if(generation===epoch)denied=true;return false;}).finally(()=>{pending=null;update();});return pending;
 }
 async function toggle(){
 if(doc.fullscreenElement){wanted=false;unlock();try{await doc.exitFullscreen();}catch{}update();return false;}
 if(!doc.documentElement.requestFullscreen){update();return false;}
 wanted=true;denied=false;try{await doc.documentElement.requestFullscreen();update();await acquire();return !!doc.fullscreenElement;}catch{wanted=false;unlock();return false;}
 }
 function fullscreenChanged(){if(!doc.fullscreenElement){wanted=false;unlock();}else update();}
 function resume(){if(wanted&&!denied&&doc.fullscreenElement)void acquire();}
 return {toggle,unlock,resume,fullscreenChanged,update,isLocked:()=>locked};
}
export function installMatchInput({win=window,doc=document,canvas,modal,ended,dispatch,release,reset,report}){
 let active=false;
 const capture=createKeyboardCapture({doc,keyboard:win.navigator?.keyboard,report});
 const machine=createInputState({scope(e){
 if(isEditing(e.target)||isEditing(doc.activeElement))return 'editing';
 if(ended())return 'inactive';
 if(modal())return 'modal';
 return active&&!isInteractive(e.target)&&!isInteractive(doc.activeElement)?'match':'inactive';
 },dispatch,release,reset});
 function suspend(){active=false;machine.clear();capture.unlock();}
 function focus(){if(ended()||modal()||doc.hidden)return;active=true;canvas.focus({preventScroll:true});if(doc.hasFocus?.()!==false)capture.resume();}
 function focusIn(e){if(e.target===canvas&&!modal()&&!ended()){active=true;if(doc.hasFocus?.()!==false)capture.resume();return;}if(isInteractive(e.target))suspend();}
 function onPointer(e){if(e.target===canvas)focus();}
 function changed(){machine.clear();capture.fullscreenChanged();}
 win.addEventListener('keydown',machine.down,true);win.addEventListener('keyup',machine.up,true);
 win.addEventListener('blur',suspend);win.addEventListener('pagehide',suspend);
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)suspend();});
 doc.addEventListener('fullscreenchange',changed);doc.addEventListener('focusin',focusIn);
 canvas.addEventListener('pointerdown',onPointer,true);
 capture.update();
 return {focus,suspend,clear:machine.clear,async toggleFullscreen(){if(modal()||ended())return;focus();await capture.toggle();if(doc.hasFocus?.()!==false)focus();},capture};
}
