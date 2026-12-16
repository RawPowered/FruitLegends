// Blend native sword idle toward native relaxed idle; relax the off-hand arm and preserve the weapon grip and all other clips.
const clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
export function blendQuaternion(a,b,t){if(a.reduce((s,v,i)=>s+v*b[i],0)<0)b=b.map(x=>-x);const q=mix(a,b,t),n=Math.hypot(...q);if(n<1e-9)throw Error('Degenerate idle quaternion');return q.map(x=>x/n);}
function read(asset,i){const a=asset.j.accessors[i],v=asset.j.bufferViews[a.bufferView],n={SCALAR:1,VEC3:3,VEC4:4}[a.type];if(a.componentType!==5126||!n||a.sparse||v.buffer!==0)throw Error('Unsupported native idle accessor');const stride=v.byteStride||n*4,base=(a.byteOffset||0)+(v.byteOffset||0);return Array.from({length:a.count},(_,k)=>Array.from({length:n},(_,l)=>asset.bin.readFloatLE(base+k*stride+l*4)));}
function sample(times,values,t,rot){let l=0,h=times.length-1;if(t<=times[0][0])return values[0];if(t>=times[h][0])return values[h];while(h-l>1){const m=(h+l)>>1;if(times[m][0]<=t)l=m;else h=m;}const k=(t-times[l][0])/(times[h][0]-times[l][0]);return rot?blendQuaternion(values[l],values[h],k):mix(values[l],values[h],k);}
export function idleStrength(name,path){if(!['rotation','translation'].includes(path))return 0;if(/^(pelvis|thigh_[lr]|calf_[lr]|foot_[lr]|ball_[lr])$/i.test(name))return .78;if(/^spine_0[123]$/i.test(name))return .46;if(/^(neck_01|head)$/i.test(name))return .72;if(path==='rotation'&&/^(clavicle_l|upperarm_l|lowerarm_l)$/i.test(name))return .78;if(path==='rotation'&&/^clavicle_r$/i.test(name))return .20;return 0;}
export function refineIdle(result,source){
 const j=result.j,from=source.j.animations.find(a=>a.name==='Idle_Loop'),to=j.animations.find(a=>a.name==='FL_idle');if(!from||!to)throw Error('Native relaxed idle unavailable');
 const index=new Map(from.channels.map(ch=>[source.j.nodes[ch.target.node].name+'|'+ch.target.path,ch]));const parts=[result.bin];let offset=result.bin.length,changed=0;
 for(const ch of to.channels){const name=j.nodes[ch.target.node].name,path=ch.target.path,k=idleStrength(name,path),other=index.get(name+'|'+path);if(!k||!other)continue;const a=to.samplers[ch.sampler],b=from.samplers[other.sampler];if((a.interpolation||'LINEAR')!=='LINEAR'||(b.interpolation||'LINEAR')!=='LINEAR')continue;
 const ts=read(result,a.input),vs=read(result,a.output),st=read(source,b.input),sv=read(source,b.output);if(ts.length!==vs.length||st.length!==sv.length)continue;
 const dt=ts.at(-1)[0]-ts[0][0],ds=st.at(-1)[0]-st[0][0],rot=path==='rotation',n=vs[0].length,bytes=Buffer.alloc(vs.length*n*4);
 for(let i=0;i<vs.length;i++){const t=st[0][0]+clamp(dt>0?(ts[i][0]-ts[0][0])/dt:0)*ds,v=sample(st,sv,t,rot),q=rot?blendQuaternion(vs[i],v,k):mix(vs[i],v,k);q.forEach((x,m)=>bytes.writeFloatLE(x,(i*n+m)*4));}
 const pad=(4-offset%4)%4;if(pad){parts.push(Buffer.alloc(pad));offset+=pad;}const view=j.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length})-1;parts.push(bytes);offset+=bytes.length;const ac={...j.accessors[a.output],bufferView:view};delete ac.byteOffset;delete ac.min;delete ac.max;const output=j.accessors.push(ac)-1;ch.sampler=to.samplers.push({...a,output})-1;changed++;
 }
 if(!changed)throw Error('No compatible lower-body idle channels');const bin=Buffer.concat(parts);j.buffers[0].byteLength=bin.length;j.extras.fruitLegendsMango.relaxedIdleChannels=changed;return {...result,bin};
}
