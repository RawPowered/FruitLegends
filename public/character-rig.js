// Provisional region-weighted skeletal rig for the user-supplied single-mesh sculptures.
// Source mesh is +Z forward. All bind pivots are in normalized source coordinates.
// Weights are shared with geometry; every visible actor owns its own skeleton.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
export const RIGS=Object.freeze({
 mango:{pivots:[['root',0,0,0],['legL',-.17,-.30,.025],['legR',.19,-.30,.025],['weapon',-.29,-.095,.10],['shield',.28,-.10,.13],['cape',0,-.045,-.13],['head',0,.035,0],['leaf',.03,.32,0]]},
 pear:{pivots:[['root',0,0,0],['legL',-.19,-.33,.025],['legR',.20,-.33,.025],['weapon',-.32,-.07,.10],['shield',.30,-.10,.13],['cape',0,-.15,-.15],['head',0,.055,0],['leaf',.10,.35,0]]},
 dragon:{pivots:[['root',0,0,0],['wingL',-.14,.065,-.015],['wingR',.14,.065,-.015],['head',0,.015,.15],['tail',0,-.10,-.20],['legL',-.14,-.12,.04],['legR',.14,-.12,.04]]}
});
export function buildWeights(name,source,colors){
 const rig=RIGS[name];if(!rig)return null;
 const count=source.length/3,indices=new Float32Array(count*4),weights=new Float32Array(count*4),coverage=new Uint32Array(rig.pivots.length);
 for(let i=0;i<count;i++){
 const x=source[i*3],y=source[i*3+1],z=source[i*3+2],ax=Math.abs(x);let scores=[];
 if(name==='dragon'){
 const wing=smooth(.115,.25,ax)*smooth(-.12,.035,y)*(1-smooth(.12,.32,z));
 scores.push([x<0?1:2,wing*.94],[3,smooth(.10,.26,z)*smooth(-.18,-.035,y)*(1-smooth(.15,.29,ax))*.85],[4,(1-smooth(-.37,-.17,z))*(1-smooth(.03,.12,y))*.9],[x<0?5:6,(1-smooth(-.20,-.115,y))*smooth(.055,.16,ax)*(1-smooth(.14,.30,Math.abs(z)))*.62]);
 }else{
 const pear=name==='pear',r=colors?.[i*4]??0,g=colors?.[i*4+1]??0,b=colors?.[i*4+2]??0;
 const fabric=smooth(.25,.45,r-g)*smooth(.12,.28,r-b),rear=1-smooth(-.12,.015,z);
 const leg=(1-smooth(pear?-.39:-.35,pear?-.30:-.27,y))*(1-smooth(.25,.38,ax))*(1-fabric*rear)*smooth(.025,.11,ax);
 const weapon=(1-smooth(-.28,-.17,x))*smooth(pear?-.39:-.28,pear?-.26:-.14,y)*(1-rear*.8*fabric);
 const shield=smooth(.23,.34,x)*smooth(-.40,-.23,y)*(1-smooth(.14,.28,y));
 const cape=rear*smooth(.04,.20,-y)*fabric;
 const head=smooth(pear?.015:.015,pear?.17:.145,y)*(1-smooth(.17,.29,ax));
 const leaf=smooth(pear?.27:.28,pear?.42:.40,y)*smooth(.045,.17,g-r+.12);
 scores.push([x<0?1:2,leg*.96],[3,weapon*.96],[4,shield*.9],[5,cape*.82],[6,head*.72],[7,leaf*.82]);
 }
 // Largest three local influences plus an anchored root; normalized exactly once.
 scores=scores.filter(a=>a[1]>.002).sort((a,b)=>b[1]-a[1]).slice(0,3);
 const strongest=scores[0]?.[1]||0,root=Math.max(.025,1-strongest),total=root+scores.reduce((a,b)=>a+b[1],0);
 indices[i*4]=0;weights[i*4]=root/total;coverage[0]++;
 scores.forEach(([id,w],j)=>{indices[i*4+j+1]=id;weights[i*4+j+1]=w/total;if(w/total>.15)coverage[id]++;});
 }
 return {indices,weights,coverage,pivots:rig.pivots};
}
export function attachRig(B,scene,mesh,rig,scale,minY){
 const skeleton=new B.Skeleton(mesh.name+' skeleton',mesh.name+' skeleton',scene);
 const root=new B.Bone('root',skeleton,null,B.Matrix.Identity()),bones={root};
 for(const [name,x,y,z] of rig.pivots.slice(1))bones[name]=new B.Bone(name,skeleton,root,B.Matrix.Translation(x*scale,(y-minY)*scale,z*scale));
 mesh.skeleton=skeleton;mesh.numBoneInfluencers=4;mesh.computeBonesUsingShaders=true;
 return {skeleton,bones,pose:{},lastX:null,lastZ:null,phase:0,motion:0};
}
export function poseFor(name,{phase=0,motion=0,attack=0,skill=-1,skillAmount=0,guard=0,hit=0,time=0,acid=0,enrage=false}={}){
 const t=time,walk=Math.sin(phase)*motion,step=Math.cos(phase)*motion,slash=Math.sin(clamp(attack)*Math.PI),cast=clamp(skillAmount),hurt=clamp(hit),breath=Math.sin(t*2.1);
 if(name==='dragon'){const flap=Math.sin(t*(enrage?4.5:2.5))*(enrage?.27:.16)+acid*.24;return {wingL:[.06,0,-flap],wingR:[.06,0,flap],head:[-.10*breath-.26*acid-.10*slash,0,0],tail:[0,.14*Math.sin(t*1.7),.04*breath],legL:[.025*breath,0,0],legR:[-.025*breath,0,0]};}
 const heavy=name==='pear',s=heavy?.72:1,wind=slash+(skill===0||skill===3?cast:0)*.6;
 return {legL:[walk*.29*s,0,0],legR:[-walk*.29*s,0,0],weapon:[-walk*.12-.52*wind,wind*.20,-wind*.22],shield:[step*.08-.28*guard,guard*.22,guard*.15],cape:[.07*motion+.055*breath+.10*cast,.035*walk,.035*step],head:[.025*breath+.055*hurt-.045*cast,walk*.026,0],leaf:[.05*breath+step*.08,0,walk*.065]};
}
export function animateRig(B,actor,name,u,v,dt,time){
 const dx=actor.lastX===null?0:v.x-actor.lastX,dz=actor.lastZ===null?0:v.z-actor.lastZ;actor.lastX=v.x;actor.lastZ=v.z;
 const speed=Math.hypot(dx,dz)/Math.max(.001,dt),target=clamp(speed/(u.speed||4));actor.motion+=(target-actor.motion)*(1-Math.exp(-10*dt));actor.phase+=dt*(name==='pear'?7.5:10.5)*actor.motion;
 const wind=u.wind,attack=wind?.type==='attack'? .15+.55*(1-clamp(wind.left/u.attackWind)):v.attack>0?.7+.3*(1-clamp(v.attack/.18)):0;
 const skill=wind?.type==='skill'?wind.slot:v.skillSlot??-1,skillAmount=wind?.type==='skill'? .3+.7*(1-clamp(wind.left/(v.skillDuration||.5))):Math.min(1,(v.skillFX||0)/.25);
 const desired=poseFor(name,{phase:actor.phase,motion:actor.motion,attack,skill,skillAmount,guard:u.guard>0?1:0,hit:v.hit/.13,time,acid:wind?.type==='acid'?1:0,enrage:u.hp/u.maxHp<.35});
 const blend=1-Math.exp(-18*dt);for(const [key,angles] of Object.entries(desired)){const bone=actor.bones[key];if(!bone)continue;const last=actor.pose[key]??=[0,0,0];for(let i=0;i<3;i++)last[i]+=(angles[i]*(actor.profile?.[key]??1)-last[i])*blend;bone.setRotation(new B.Vector3(...last),B.Space.LOCAL);}
 return actor.motion;
}
