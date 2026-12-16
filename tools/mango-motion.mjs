// Independent authored ponytail and silk follow-through. Native skeletal channels are retained.
const tau=Math.PI*2,clamp=(x,a=-1,b=1)=>Math.max(a,Math.min(b,x));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export function motionEnvelope(clip,t,part='hair'){
 t=clamp(t,0,1);if(t===0||t===1)return 0;
 if(part==='twist')return .58*motionEnvelope(clip,t,'cloth')*Math.cos(tau*t+.7);
 const hair=part==='hair',phase=hair?0:.17;
 if(clip==='FL_idle')return .20*(hair?1:.65)*Math.sin(tau*t)*Math.sin(Math.PI*t);
 if(clip==='FL_walk')return clamp((hair?.77:.86)*(Math.sin(tau*t-phase*tau)*Math.sin(Math.PI*t)+.15*Math.sin(tau*2*t)));
 if(clip==='FL_guard')return .16*Math.sin(tau*t)*Math.sin(Math.PI*t);
 // A small anticipation, then delayed overshoot and damped return to rest.
 const amplitude={FL_attack:.94,FL_cast:1,FL_hit:.70,FL_death:.28}[clip]??.3;
 const delay=hair?.12:.23,u=clamp((t-delay)/(1-delay),0,1);
 const anticipation=-.12*Math.sin(Math.PI*clamp(t/delay,0,1));
 const response=Math.sin(tau*1.22*u)*Math.pow(1-u,1.12)*smooth(u/.13)*smooth((1-u)/.17);
 return clamp(amplitude*(anticipation+response*1.5));
}
export function addMangoMotion(result){
 const {j}=result,node=j.nodes.findIndex(n=>n.name==='Mango Golden Blade Equipment');
 if(node<0)throw Error('Missing Mango motion node');const count=j.meshes[j.nodes[node].mesh].weights?.length;
 if(count!==3)throw Error('Expected three independent Mango motion targets');
 const parts=[result.bin];let offset=result.bin.length;
 function append(values){const bytes=Buffer.alloc(values.length*4);values.forEach((x,i)=>bytes.writeFloatLE(x,i*4));const pad=(4-offset%4)%4;if(pad){parts.push(Buffer.alloc(pad));offset+=pad;}const view=j.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length})-1;parts.push(bytes);offset+=bytes.length;return j.accessors.push({bufferView:view,componentType:5126,count:values.length,type:'SCALAR',min:[Math.min(...values)],max:[Math.max(...values)]})-1;}
 for(const clip of j.animations){if(clip.channels.some(c=>c.target.node===node&&c.target.path==='weights'))throw Error('Duplicate Mango motion channel');const ends=clip.samplers.map(s=>{const a=j.accessors[s.input],v=j.bufferViews[a.bufferView];return result.bin.readFloatLE((v.byteOffset||0)+(a.byteOffset||0)+(a.count-1)*(v.byteStride||4));});const duration=Math.max(...ends);if(!Number.isFinite(duration)||duration<=0)throw Error('Invalid clip duration: '+clip.name);const n=32,ts=Array.from({length:n+1},(_,i)=>duration*i/n),weights=ts.flatMap((_,i)=>[motionEnvelope(clip.name,i/n,'hair'),motionEnvelope(clip.name,i/n,'cloth'),motionEnvelope(clip.name,i/n,'twist')]);const sampler=clip.samplers.push({input:append(ts),output:append(weights),interpolation:'LINEAR'})-1;clip.channels.push({sampler,target:{node,path:'weights'}});}
 const bin=Buffer.concat(parts);j.buffers[0].byteLength=bin.length;j.extras.fruitLegendsMango.breezeClips=j.animations.length;j.extras.fruitLegendsMango.motionTargets=count;return {...result,bin};
}
