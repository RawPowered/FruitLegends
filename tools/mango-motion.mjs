// One authored breeze target on the dressed clone. Native skeleton channels remain intact.
export function motionEnvelope(clip,t){
 const strength={FL_idle:.30,FL_walk:.90,FL_attack:1,FL_cast:1,FL_guard:.22,FL_hit:.75,FL_death:.18}[clip]??.3;
 return strength*Math.sin(Math.PI*2*t)*(clip==='FL_walk'?.85:1);
}
export function addMangoMotion(result){
 const {j}=result,node=j.nodes.findIndex(n=>n.name==='Mango Golden Blade Equipment');
 if(node<0||j.meshes[j.nodes[node].mesh].weights?.length!==1)throw Error('Missing Mango breeze target');
 const parts=[result.bin];let offset=result.bin.length;
 function append(values){const bytes=Buffer.alloc(values.length*4);values.forEach((x,i)=>bytes.writeFloatLE(x,i*4));const pad=(4-offset%4)%4;if(pad){parts.push(Buffer.alloc(pad));offset+=pad;}const view=j.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length})-1;parts.push(bytes);offset+=bytes.length;return j.accessors.push({bufferView:view,componentType:5126,count:values.length,type:'SCALAR',min:[Math.min(...values)],max:[Math.max(...values)]})-1;}
 for(const clip of j.animations){const ends=clip.samplers.map(s=>{const a=j.accessors[s.input],v=j.bufferViews[a.bufferView];return result.bin.readFloatLE((v.byteOffset||0)+(a.byteOffset||0)+(a.count-1)*(v.byteStride||4));});const duration=Math.max(...ends);if(!Number.isFinite(duration)||duration<=0)throw Error('Invalid clip duration: '+clip.name);const n=24,ts=Array.from({length:n+1},(_,i)=>duration*i/n),weights=ts.map((_,i)=>i===0||i===n?0:motionEnvelope(clip.name,i/n));const sampler=clip.samplers.push({input:append(ts),output:append(weights),interpolation:'LINEAR'})-1;clip.channels.push({sampler,target:{node,path:'weights'}});}
 const bin=Buffer.concat(parts);j.buffers[0].byteLength=bin.length;j.extras.fruitLegendsMango.breezeClips=j.animations.length;return {...result,bin};
}
