// Production art is intentionally separate from concept illustrations and legacy sculptures.
export const ACTORS=Object.freeze({mango:2.48,pear:2.75,grape:2.45,cherry:2.4,strawberry:2.45,dragon:3.0,soldier:1.15,caster:1.15,siege:1.55,scout:.95,'grape-warden':1.85,'grape-sprout':1.05,'strawberry-warden':1.85,'strawberry-sprout':1.05,'blueberry-warden':1.85,'blueberry-sprout':1.05});
export const REQUIRED_CLIPS=Object.freeze(['idle','walk','attack','cast','guard']);
export function actorKey(u){if(u.kind==='hero')return String(u.name).toLowerCase();if(u.kind==='boss')return 'dragon';if(u.kind==='minion')return u.siege?'siege':u.ranged?'caster':'soldier';if(u.kind==='summon')return 'scout';if(u.kind==='wild')return (u.fruit||'grape')+(u.leader?'-warden':'-sprout');return null;}
export function checkEntry(key,e,preview=false){
 if(!Object.hasOwn(ACTORS,key)||!e||!['candidate','approved'].includes(e.status)||!preview&&e.status!=='approved')return false;
 if(!/^[a-f0-9]{64}$/.test(e.sha256||'')||e.file!==key+'-'+e.sha256.slice(0,16)+'.glb')return false;
 if(!Number.isFinite(e.yaw)||Math.abs(e.yaw)>Math.PI*2||typeof e.source!=='string'||!e.source||typeof e.license!=='string'||!e.license)return false;
 if(e.status==='approved'&&(!e.reviewed||!REQUIRED_CLIPS.every(k=>typeof e.clips?.[k]==='string'&&e.clips[k])))return false;
 return true;
}
export function desiredClip(u,moving,hit=0){if(u.hp<=0)return 'death';if(u.wind?.type==='attack')return 'attack';if(u.wind)return 'cast';if(hit>0)return 'hit';if(u.guard>0)return 'guard';return moving?'walk':'idle';}
export async function loadProduction(B,scene,{preview=false,trialKeys=[]}={}){
 const entries=new Map(),failures=[],statuses=new Map();let manifest;
 try{const r=await fetch('/art/production/manifest.json',{cache:'no-store'});if(!r.ok)return {entries,failures,statuses};manifest=await r.json();if(manifest.schema!==1)return {entries,failures,statuses};}catch{return {entries,failures,statuses};}
 await Promise.all(Object.entries(manifest.actors||{}).map(async([key,e])=>{
 const trial=trialKeys.includes(key)&&e?.status==='candidate';if(!checkEntry(key,e,preview||trial)){statuses.set(key,'Not eligible for this match');return;}
 try{const c=await B.SceneLoader.LoadAssetContainerAsync('/art/production/',e.file,scene);
 if(!c.meshes.some(m=>m.getTotalVertices()>0)){c.dispose();throw Error('empty model');}
 if((e.status==='approved'||trial)&&(!c.skeletons.length||!REQUIRED_CLIPS.every(k=>c.animationGroups.some(a=>a.name===e.clips[k])))){c.dispose();throw Error('missing rig or clip');}
 entries.set(key,{...e,container:c});statuses.set(key,'Loaded '+e.status);
 }catch(err){statuses.set(key,'Rejected: '+err.message);failures.push(key+': '+err.message);console.warn('Production asset rejected',key,err);}
 }));return {entries,failures,statuses};
}
export function instantiateProduction(B,scene,pack,u,root,shadows){
 const key=actorKey(u),entry=pack.entries.get(key);if(!entry)return null;
 let instance,anchor;
 try{
 instance=entry.container.instantiateModelsToScene(n=>n,false,{doNotInstantiate:true});
 anchor=new B.TransformNode('production '+key+' '+u.id,scene);const fit=new B.TransformNode('model fit',scene);fit.parent=anchor;
 for(const n of instance.rootNodes)n.parent=fit;
 const lo=new B.Vector3(Infinity,Infinity,Infinity),hi=new B.Vector3(-Infinity,-Infinity,-Infinity),meshes=fit.getChildMeshes(false);
 for(const m of meshes){if(!m.getTotalVertices())continue;m.computeWorldMatrix(true);const b=m.getBoundingInfo().boundingBox;lo.minimizeInPlace(b.minimumWorld);hi.maximizeInPlace(b.maximumWorld);m.isPickable=false;m.receiveShadows=true;}
 const span=hi.y-lo.y,height=ACTORS[key];if(!Number.isFinite(span)||span<.001)throw Error('invalid bounds');
 const scale=key==='dragon'?Math.min(height/span,6.6/Math.max(hi.x-lo.x,hi.z-lo.z)):height/span;fit.scaling.setAll(scale);fit.position.set(-(lo.x+hi.x)*scale/2,-lo.y*scale,-(lo.z+hi.z)*scale/2);
 anchor.rotation.y=entry.yaw;anchor.parent=root;for(const m of meshes)if(m.getTotalVertices())shadows?.addShadowCaster(m);
 const groups=instance.animationGroups;for(const a of groups)a.stop();
 let current=null,lastWind=null,dead=false;
 function clip(name){return groups.find(g=>g.name===entry.clips?.[name])||groups.find(g=>g.name.toLowerCase()===name);}
 function tick(dt,moving,u,v={}){const state=desiredClip(u,moving,v.hit||0),next=clip(state)||clip(moving?'walk':'idle')||groups[0];if(!next)return;const oneShot=['attack','cast','hit','death'].includes(state)&&next===clip(state);const changed=next!==current||oneShot&&u.wind&&u.wind!==lastWind;if(changed){current?.stop();current=next;let speed=1;if((state==='attack'||state==='cast')&&u.wind?.left>0){const fps=next.targetedAnimations?.[0]?.animation?.framePerSecond||30;speed=Math.max(.25,Math.min(5,(next.to-next.from)/fps/u.wind.left));}next.start(!oneShot,speed);}lastWind=u.wind;}
 function dispose(){if(dead)return;dead=true;for(const a of groups)a.dispose();for(const sk of instance.skeletons)sk.dispose();for(const m of meshes)shadows?.removeShadowCaster?.(m);anchor.dispose();}
 // Deterministic isolated review mode; ordinary game tick behavior is unchanged.
 function reviewPose(name,phase=.25){const next=clip(name);if(!next||!Number.isFinite(phase)||phase<0||phase>1)throw Error('Invalid review pose');for(const group of groups)group.stop();current=next;next.start(false,1);next.goToFrame(next.from+(next.to-next.from)*phase);next.pause();return {name:next.name,frame:next.from+(next.to-next.from)*phase};}
 return {height:key==='dragon'?span*scale:height,tick,dispose,reviewPose,production:true};
 }catch(err){pack.statuses?.set(key,'Instance rejected: '+err.message);console.warn('Actor instance rejected',key,err);for(const a of instance?.animationGroups||[])a.dispose();for(const sk of instance?.skeletons||[])sk.dispose();anchor?.dispose();return null;}
}
