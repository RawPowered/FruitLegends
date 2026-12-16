// Mango-only continuous bind-pose shaping. Master and original rig remain unchanged.
import {warpedNormal} from './mango-cloth.mjs';
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const l=Math.hypot(...a);return l>1e-10?mul(a,1/l):[0,1,0];};
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const bell=(x,c,w)=>Math.exp(-(((x-c)/w)**2));
function framePoint(m,v){return m.a.reduce((p,a,i)=>add(p,mul(a,v[i])),m.o);}
function localPoint(m,p){const [a,b,c]=m.a,v=sub(p,m.o),d=dot(a,cross(b,c));return [dot(v,cross(b,c)),dot(v,cross(c,a)),dot(v,cross(a,b))].map(x=>x/d);}
export function shapeFace([x,y,z]){
 // Measured donor landmarks: chin y≈0, nose tip y=.035–.05,
 // orbital/cheek band y=.05–.07, temples y=.08–.10 (height normalized).
 const blend=smooth((y+.025)/.025)*smooth((.14-y)/.03),jaw=bell(y,.020,.026),cheek=bell(y,.052,.024),temple=bell(y,.086,.025),face=smooth((z+.005)/.060),center=bell(x,0,.018);
 const eye=bell(y,.061,.013)*bell(Math.abs(x),.024,.016)*face;
 const nose=bell(y,.040,.015)*center*face;
 const brow=bell(y,.074,.016)*face;
 const chin=bell(y,.003,.015)*face;
 const lips=bell(y,.018,.007)*bell(x,0,.019)*face;return [x*(1-blend*(.20*jaw+.055*cheek-.035*temple))*(1+.15*eye),y+blend*(.004*chin+.0038*eye+.0022*brow),z+blend*(-.004*chin-.0075*nose-.006*brow+.004*cheek*face+.002*lips)];
}
export function makeSculpt(frame){
 const h=frame.height,origin=frame.p('hips'),axes=[frame.left,frame.up,frame.front];
 const to=v=>axes.map(a=>dot(sub(v,origin),a)/h),from=v=>axes.reduce((p,a,i)=>add(p,mul(a,v[i]*h)),origin);
 const head=to(frame.p('head')),neck=to(frame.p(frame.bones.has('neck')?'neck':'head')),shoulder=to(frame.p('leftUpperArm')),knee=to(frame.p('leftLowerLeg')),ankle=to(frame.p('leftFoot')),thigh=to(frame.p('leftUpperLeg'));
 return function(v){
 const q=to(v);let [x,y,z]=q;const a=Math.abs(x),s=Math.sign(x)||1;
 // Same continuous function for body, eyes, eyebrows and equipment.
 if(y>head[1]-.035&&a<.12){const p=add(head,shapeFace(sub(q,head))),k=smooth((.12-a)/.025);[x,y,z]=q.map((v,i)=>v+(p[i]-v)*k);}
 const torso=smooth((.158-a)/.045)*smooth((y+.065)/.055)*smooth((neck[1]-y)/.035),waist=bell(y,.112,.085),upper=bell(y,.246,.085);
 x*=1-torso*(.135*waist+.105*upper);z*=1-torso*(.045*waist+.075*upper);
 const n=smooth((y-(neck[1]-.055))/.045)*smooth((head[1]+.005-y)/.035)*smooth((.085-a)/.025);x*=1-.115*n;
 if(y<-.018){const t=clamp((thigh[1]-y)/(thigh[1]-ankle[1])),center=thigh[0]+(ankle[0]-thigh[0])*t,mid=bell(y,(thigh[1]+knee[1])*.5,.13),calf=bell(y,(knee[1]+ankle[1])*.5,.11),fade=smooth((-y-.018)/.07)*smooth((y-ankle[1])/.06),k=fade*(.105*mid+.10*calf)*smooth(a/.04);x=s*(center+(Math.abs(x)-center)*(1-k));const cz=thigh[2]+(ankle[2]-thigh[2])*t;z=cz+(z-cz)*(1-k*.65);}
 const arm=smooth((a-shoulder[0]-.015)/.04)*smooth((.255-a)/.05)*bell(y,shoulder[1],.09);y=shoulder[1]+(y-shoulder[1])*(1-.12*arm);z=shoulder[2]+(z-shoulder[2])*(1-.12*arm);
 return from([x,y,z]);};
}
export function sculptClone(result,frame){
 const {j}=result,bin=Buffer.from(result.bin),deform=makeSculpt(frame),done=new Set();
 for(const node of j.nodes){if(node.mesh===undefined||node.skin!==frame.skin)continue;const mesh=j.meshes[node.mesh],world=frame.world(frame.meshNode);for(const p of mesh.primitives){const pi=p.attributes.POSITION,ni=p.attributes.NORMAL;if(done.has(pi))continue;done.add(pi);
 const pa=j.accessors[pi],na=j.accessors[ni],pv=j.bufferViews[pa.bufferView],nv=j.bufferViews[na.bufferView];if(pa.componentType!==5126||na.componentType!==5126)throw Error('Unexpected sculpt vertex format');
 const read=(a,v,i)=>[0,1,2].map(k=>bin.readFloatLE((v.byteOffset||0)+(a.byteOffset||0)+i*(v.byteStride||12)+k*4));
 const write=(a,v,i,xyz)=>xyz.forEach((x,k)=>bin.writeFloatLE(x,(v.byteOffset||0)+(a.byteOffset||0)+i*(v.byteStride||12)+k*4));
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],eps=frame.height*1e-4,warp=v=>localPoint(world,deform(framePoint(world,v))),targets=(p.targets||[]).filter(t=>t.POSITION!==undefined).map(t=>{const a=j.accessors[t.POSITION];const na=t.NORMAL===undefined?null:j.accessors[t.NORMAL];return {a,v:j.bufferViews[a.bufferView],na,nv:na?j.bufferViews[na.bufferView]:null,lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity]};});
 for(let i=0;i<pa.count;i++){const pos=read(pa,pv,i),normal=read(na,nv,i),d=warp(pos);
 const cols=[0,1,2].map(k=>{const u=pos.slice(),v=pos.slice();u[k]+=eps;v[k]-=eps;return mul(sub(warp(u),warp(v)),.5/eps);});
 const [a,b,c]=cols,nn=unit(add(add(mul(cross(b,c),normal[0]),mul(cross(c,a),normal[1])),mul(cross(a,b),normal[2])));
 for(const t of targets){const delta=read(t.a,t.v,i),deformed=add(pos,delta),corrected=sub(warp(deformed),d);if(t.na){const targetNormal=unit(add(normal,read(t.na,t.nv,i))),warped=warpedNormal(deformed,targetNormal,warp,eps);write(t.na,t.nv,i,sub(warped,nn));}write(t.a,t.v,i,corrected);for(let k=0;k<3;k++){t.lo[k]=Math.min(t.lo[k],corrected[k]);t.hi[k]=Math.max(t.hi[k],corrected[k]);}}write(pa,pv,i,d);write(na,nv,i,nn);for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],d[k]);hi[k]=Math.max(hi[k],d[k]);}}
 pa.min=lo;pa.max=hi;delete na.min;delete na.max;for(const t of targets){t.a.min=t.lo;t.a.max=t.hi;if(t.na){delete t.na.min;delete t.na.max;}}
 }}
 const skin=j.materials.find(m=>m.name==='MI_Superhero_Female');if(skin){if(skin.normalTexture)skin.normalTexture.scale=.025;delete skin.pbrMetallicRoughness.metallicRoughnessTexture;skin.pbrMetallicRoughness.roughnessFactor=.62;skin.pbrMetallicRoughness.metallicFactor=0;skin.extensions={...skin.extensions,KHR_materials_specular:{specularFactor:.34}};j.extensionsUsed=[...new Set([...(j.extensionsUsed||[]),'KHR_materials_specular'])];}
 const brows=j.materials.find(m=>m.name==='MI_Hair_2');if(brows){brows.pbrMetallicRoughness.baseColorFactor=[.28,.105,.045,1];if(brows.normalTexture)brows.normalTexture.scale=.25;}
 const eyes=j.materials.find(m=>m.name==='MI_Eyes');if(eyes){eyes.pbrMetallicRoughness.roughnessFactor=.24;if(eyes.normalTexture)eyes.normalTexture.scale=.20;}
 return {...result,j,bin};
}
