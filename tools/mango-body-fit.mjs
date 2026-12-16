// Intersect the actual source body triangles in normalized rig coordinates.
// Horizontal slice -> radial scalp hit; x/y projected triangle -> garment depth.
// No external mesh package or arbitrary body proxies required.
const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const lerp=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
export function sliceTriangle(tri,y){
 const hits=[];for(let i=0;i<3;i++){const a=tri[i],b=tri[(i+1)%3],da=a[1]-y,db=b[1]-y;if((da<=0&&db>0)||(db<=0&&da>0))hits.push(lerp(a,b,-da/(db-da)));}
 return hits.length===2?hits:null;
}
export function radialHit(segment,angle,center=-.006){
 if(!segment)return null;const a=[segment[0][0],segment[0][2]-center],b=[segment[1][0],segment[1][2]-center],d=[Math.cos(angle),Math.sin(angle)],v=sub(b,a),cross=(a,b)=>a[0]*b[1]-a[1]*b[0],det=cross(d,v);
 if(Math.abs(det)<1e-10)return null;const t=cross(a,v)/det,u=cross(a,d)/det;
 return t>0&&u>=-1e-6&&u<=1+1e-6?t:null;
}
export function projectedDepth(tri,x,y){
 const [a,b,c]=tri,u=sub(b,a),v=sub(c,a),px=x-a[0],py=y-a[1],det=u[0]*v[1]-u[1]*v[0];
 if(Math.abs(det)<1e-12)return null;const s=(px*v[1]-py*v[0])/det,t=(u[0]*py-u[1]*px)/det;
 if(s<-.00001||t<-.00001||s+t>1.00001)return null;
 return a[2]+u[2]*s+v[2]*t;
}
export function createBodySampler(asset,frame){
 const j=asset.j,prim=j.meshes[j.nodes[frame.meshNode].mesh].primitives[0],w=frame.world(frame.meshNode),hip=frame.p('hips'),head=frame.p('head'),axes=[frame.left,frame.up,frame.front],h=frame.height;
 function read(index){const a=j.accessors[index],v=j.bufferViews[a.bufferView],n=a.type==='SCALAR'?1:3,width={5121:1,5123:2,5125:4,5126:4}[a.componentType];if(!width||a.sparse)throw Error('Unsupported body surface accessor');return i=>Array.from({length:n},(_,k)=>{const o=(v.byteOffset||0)+(a.byteOffset||0)+i*(v.byteStride||n*width)+k*width;return a.componentType===5126?asset.bin.readFloatLE(o):a.componentType===5125?asset.bin.readUInt32LE(o):a.componentType===5123?asset.bin.readUInt16LE(o):asset.bin[o];});}
 const pos=read(prim.attributes.POSITION),ix=read(prim.indices),n=j.accessors[prim.indices].count,cache=new Map(),headOffset=axes.map(a=>dot(sub(head,hip),a)/h);
 function point(i){if(!cache.has(i)){const p=pos(i),q=w.a.reduce((o,a,k)=>o.map((x,l)=>x+a[l]*p[k]),w.o);cache.set(i,axes.map(a=>dot(sub(q,hip),a)/h));}return cache.get(i);}
 const scalp=[],body=[];
 for(let i=0;i<n;i+=3){const tri=[point(ix(i)[0]),point(ix(i+1)[0]),point(ix(i+2)[0])];if(tri.every(p=>p[1]>-.23&&p[1]<.10&&Math.abs(p[0])<.18))body.push(tri);const q=tri.map(p=>sub(p,headOffset));if(q.every(p=>p[1]>.006&&Math.abs(p[0])<.08))scalp.push(q);}
 if(!scalp.length||!body.length)throw Error('Missing fitted body surface');
 const slices=new Map();
 function sliceRadius(angle,k){const yy=k*.0015;if(!slices.has(k))slices.set(k,scalp.map(t=>sliceTriangle(t,yy)).filter(Boolean));let far=0;for(const seg of slices.get(k)){const r=radialHit(seg,angle);if(r!==null)far=Math.max(far,r);}return far||null;}
 function radial(angle,y){const k=Math.floor(y/.0015),t=y/.0015-k,a=sliceRadius(angle,k),b=sliceRadius(angle,k+1);return a===null?b:b===null?a:a+(b-a)*t;}
 function depth(x,y){let far=-Infinity;for(const tri of body){const d=projectedDepth(tri,x,y);if(d!==null)far=Math.max(far,d);}return Number.isFinite(far)?far:null;}
 return {radial,depth};
}
