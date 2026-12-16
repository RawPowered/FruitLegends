// Clip each native triangle at the costume pattern boundaries instead of coloring whole
// triangles. Interpolated vertices retain the source skin, normals and UVs.
const add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const normalized=a=>{const l=Math.hypot(...a);return l>1e-9?a.map(x=>x/l):[0,1,0];};
export function clipPolygon(poly,plane,positive=true){
 const out=[];if(!poly.length)return out;const value=v=>plane(v.xy)*(positive?1:-1);
 for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=value(a),db=value(b);const ina=da>=0,inb=db>=0;if(ina)out.push(a);if(ina!==inb){const t=da/(da-db);out.push({xy:mix(a.xy,b.xy,t),bary:mix(a.bary,b.bary,t)});}}return out;
}
export function garmentRegions(poly,top,footCut=null){
 // The planes are expressed in normalized bind-pose coordinates.
 const planes=[v=>v[1]+.245,v=>v[1]+.237,v=>v[1]+.145,v=>v[1]+.137,v=>v[1]-.033,v=>v[1]-top*.39,v=>v[1]-top*.48,v=>v[1]-top*.81,v=>v[1]-top*.86,v=>v[0]+.122,v=>v[0]-.122,v=>v[1]-top*.53-.62*v[0],v=>v[1]-top*.53+.62*v[0],v=>v[1]-top*.55-.62*v[0],v=>v[1]-top*.55+.62*v[0]];
 if(Number.isFinite(footCut))planes.push(v=>v[1]-footCut);let pieces=[poly];for(const plane of planes){const next=[];for(const p of pieces){const ds=p.map(v=>plane(v.xy));if(ds.every(d=>d>=0)||ds.every(d=>d<=0)){next.push(p);continue;}for(const side of [true,false]){const q=clipPolygon(p,plane,side);if(q.length>=3)next.push(q);}}pieces=next;}
 return pieces.map(p=>{const [x,y]=mul(p.map(v=>v.xy).reduce(add),1/p.length);const ax=Math.abs(x);let mat='skin';if(Number.isFinite(footCut)&&y<footCut)mat='hiddenFoot';else if(y<-.245)mat='dark';else if(y<-.237)mat='edge';else if(y<-.145)mat='skin';else if(y<-.137)mat='edge';else if(y<.033)mat='cloth';else if(ax<.122){if(y<top*.39)mat='corset';else if(y<top*.48)mat='gold';else if(y<top*.81){const line=y-Math.abs(x)*.62;mat=line>top*.53&&line<top*.55?'edge':'ivory';}else if(y<top*.86)mat='edge';}return {poly:p,mat};});
}
export function blendWeights(vertices,bary){
 const weights=new Map();vertices.forEach((v,i)=>v.joints.forEach((j,k)=>weights.set(j,(weights.get(j)||0)+v.weights[k]*bary[i])));
 const best=[...weights].filter(([,w])=>w>1e-8).sort((a,b)=>b[1]-a[1]||a[0]-b[0]).slice(0,4);const sum=best.reduce((n,v)=>n+v[1],0);if(sum<1e-9)throw Error('Invalid interpolated skin weights');while(best.length<4)best.push([0,0]);return {joints:best.map(x=>x[0]),weights:best.map(x=>x[1]/sum)};
}
export function tailorBody(asset,j,frame,palette,append){
 const body=j.meshes[j.nodes[frame.meshNode].mesh],prim=body.primitives[0];if(body.name!=='Superhero_Female'||body.primitives.length!==1)throw Error('Tailoring requires exact native female body');
 function reader(index){const a=j.accessors[index],v=j.bufferViews[a.bufferView],arity={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],width={5121:1,5123:2,5125:4,5126:4}[a.componentType];if(!arity||!width||v.buffer!==0||a.sparse)throw Error('Unsupported native body accessor');const stride=v.byteStride||arity*width,base=(v.byteOffset||0)+(a.byteOffset||0);return i=>{if(i<0||i>=a.count)throw Error('Body vertex out of bounds');return Array.from({length:arity},(_,k)=>{const o=base+i*stride+k*width,n=a.componentType===5126?asset.bin.readFloatLE(o):a.componentType===5125?asset.bin.readUInt32LE(o):a.componentType===5123?asset.bin.readUInt16LE(o):asset.bin[o];return a.normalized?n/({5121:255,5123:65535}[a.componentType]||1):n;});};}
 const reads=Object.fromEntries(['POSITION','NORMAL','TEXCOORD_0','JOINTS_0','WEIGHTS_0','COLOR_0'].filter(k=>prim.attributes[k]!==undefined).map(k=>[k,reader(prim.attributes[k])])),idx=reader(prim.indices),n=j.accessors[prim.indices].count,world=frame.world(frame.meshNode),hip=frame.p('hips'),neck=frame.p(frame.bones.has('neck')?'neck':'head'),h=frame.height,top=dot(neck.map((x,i)=>x-hip[i]),frame.up)/h;
 const footCut=(dot(frame.p('leftFoot').map((x,i)=>x-hip[i]),frame.up)+dot(frame.p('rightFoot').map((x,i)=>x-hip[i]),frame.up))/(2*h)-.017;
 const cache=new Map();function vert(i){if(cache.has(i))return cache.get(i);const pos=reads.POSITION(i),w=world.a.reduce((p,v,k)=>add(p,mul(v,pos[k])),world.o),rel=w.map((x,k)=>x-hip[k]);const v={pos,normal:reads.NORMAL(i),uv:reads.TEXCOORD_0(i),color:reads.COLOR_0?.(i)||[1,1,1,1],joints:reads.JOINTS_0(i),weights:reads.WEIGHTS_0(i),xy:[dot(rel,frame.left)/h,dot(rel,frame.up)/h]};cache.set(i,v);return v;}
 const groups=new Map();let triangleCount=0;
 function emit(mat,vertices,v,ids){let g=groups.get(mat);if(!g){g={pos:[],normal:[],uv:[],color:[],joints:[],weights:[],indices:[],seen:new Map()};groups.set(mat,g);}const key=ids.map((id,i)=>[id,Math.round(v.bary[i]*1e8)]).filter(x=>x[1]).sort((a,b)=>a[0]-b[0]).map(x=>x.join(':')).join(',');let index=g.seen.get(key);if(index===undefined){index=g.pos.length/3;g.seen.set(key,index);const blend=k=>vertices.map((x,i)=>mul(x[k],v.bary[i])).reduce(add);const w=blendWeights(vertices,v.bary);const pos=blend('pos'),nor=normalized(blend('normal'));g.pos.push(...pos);g.normal.push(...nor);
 if(mat==='skin')g.uv.push(...blend('uv'));else{
 const w=world.a.reduce((p,a,k)=>add(p,mul(a,pos[k])),world.o),rel=w.map((x,k)=>x-hip[k]),x=dot(rel,frame.left)/h,y=dot(rel,frame.up)/h,z=dot(rel,frame.front)/h;
 // Front and rear use the same continuous planar motif, without angular UV seam wrapping.
 const u=.5+x/(y<-.23?.20:.26),v=y<-.23?(-y-.23)/.29:y<.033?(.033-y)/.18:1-y/top;
 g.uv.push(u,v);
 }g.color.push(...blend('color'));g.joints.push(...w.joints);g.weights.push(...w.weights);}g.indices.push(index);}
 for(let i=0;i<n;i+=3){const ids=[idx(i)[0],idx(i+1)[0],idx(i+2)[0]],vs=ids.map(vert),poly=vs.map((v,k)=>({xy:v.xy,bary:[0,1,2].map(i=>i===k?1:0)}));for(const {poly:q,mat} of garmentRegions(poly,top,footCut))for(let k=1;k<q.length-1;k++){if(mat==='hiddenFoot')continue;const z=[q[0],q[k],q[k+1]];const u=z[1].bary.map((v,i)=>v-z[0].bary[i]),v=z[2].bary.map((v,i)=>v-z[0].bary[i]);if(Math.abs(u[0]*v[1]-u[1]*v[0])<1e-10)continue;for(const a of z)emit(mat,vs,a,ids);triangleCount++;}}
 body.primitives=[];for(const [name,g] of groups){let material=prim.material;if(name!=='skin'){const [color,metal,rough]=palette[name==='corset'?'dark':name];material=j.materials.push({name:'Mango couture / '+name,pbrMetallicRoughness:{baseColorFactor:[...color,1],metallicFactor:metal,roughnessFactor:rough}})-1;}const attrs={POSITION:append(g.pos,'VEC3',5126),NORMAL:append(g.normal,'VEC3',5126),TEXCOORD_0:append(g.uv,'VEC2',5126),JOINTS_0:append(g.joints,'VEC4',5123),WEIGHTS_0:append(g.weights,'VEC4',5126)};if(name==='skin')attrs.COLOR_0=append(g.color,'VEC4',5126);else{const colors=[];for(let i=0;i<g.pos.length;i+=3){const x=g.pos[i],y=g.pos[i+1],z=g.pos[i+2];const weave=.95+.025*Math.sin(x*96+y*137)*Math.sin(z*129-y*73),v=name==='dark'||name==='cloth'||name==='corset'?weave*(.89+.10*Math.sin(y*28+x*13)**2):name==='ivory'?.87+.13*Math.sin(y*21+x*15)**2:weave;colors.push(v,v,v,1);}attrs.COLOR_0=append(colors,'VEC4',5126);}body.primitives.push({attributes:attrs,indices:append(g.indices,'SCALAR',g.pos.length/3<=65536?5123:5125,34963),material});}return triangleCount;
}
