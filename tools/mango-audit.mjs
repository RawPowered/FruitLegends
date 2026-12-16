// Final-stage audit of the actual exported clone, not a triangle-count proxy.
export function auditMango({j,bin}){
 const count={triangles:0,vertices:0,primitives:0,indexBytes:0,indices16:0,morphBytes:0,materials:0,uvPrimitives:0},perMaterial=[],morphViews=new Set(),activeMaterials=new Set();
 function reader(i){const a=j.accessors[i],v=j.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],w={5121:1,5123:2,5125:4,5126:4}[a.componentType];if(!n||!w||a.sparse||v.buffer!==0)throw Error('Unsupported audited accessor '+i);const stride=v.byteStride||w*n,start=(v.byteOffset||0)+(a.byteOffset||0);if(start<0||start+(a.count-1)*stride+w*n>bin.length)throw Error('Out-of-range accessor '+i);return {a,v,n,w,at:k=>Array.from({length:n},(_,l)=>{const o=start+k*stride+l*w;return a.componentType===5126?bin.readFloatLE(o):a.componentType===5125?bin.readUInt32LE(o):a.componentType===5123?bin.readUInt16LE(o):bin[o];})};}
 for(const mesh of j.meshes)for(const p of mesh.primitives){
 const pos=reader(p.attributes.POSITION),nor=reader(p.attributes.NORMAL),n=pos.a.count;count.vertices+=n;count.primitives++;activeMaterials.add(p.material);
 const ix=p.indices===undefined?null:reader(p.indices);const corners=ix?ix.a.count:n;count.triangles+=corners/3;if(ix){count.indexBytes+=ix.a.count*ix.w;if(ix.w===2)count.indices16++;for(let k=0;k<ix.a.count;k++)if(ix.at(k)[0]>=n)throw Error('Index exceeds vertex count');}
 if(p.attributes.TEXCOORD_0!==undefined)count.uvPrimitives++;
 const weights=p.attributes.WEIGHTS_0===undefined?null:reader(p.attributes.WEIGHTS_0),joints=p.attributes.JOINTS_0===undefined?null:reader(p.attributes.JOINTS_0);
 if(nor.a.count!==n||weights&&weights.a.count!==n||joints&&joints.a.count!==n)throw Error('Vertex attribute length mismatch');
 for(let k=0;k<n;k++){const normal=nor.at(k);if(!pos.at(k).every(Number.isFinite)||!normal.every(Number.isFinite)||Math.abs(Math.hypot(...normal)-1)>.025)throw Error('Invalid surface vertex');if(weights){const w=weights.at(k);if(w.some(v=>!Number.isFinite(v)||v<-.00001)||Math.abs(w.reduce((s,v)=>s+v,0)-1)>.002)throw Error('Invalid skin weights');}}
 for(const target of p.targets||[]){if(target.POSITION===undefined||target.NORMAL===undefined)throw Error('Missing position/normal morph pair');for(const k of ['POSITION','NORMAL']){const r=reader(target[k]);if(r.a.count!==n)throw Error('Morph vertex count mismatch');if(!morphViews.has(r.a.bufferView)){morphViews.add(r.a.bufferView);count.morphBytes+=r.v.byteLength;}for(let i=0;i<n;i++)if(!r.at(i).every(Number.isFinite))throw Error('Invalid morph data');}}
 const m=j.materials[p.material];perMaterial.push({material:m.name,triangles:corners/3,vertices:n,morphTargets:p.targets?.length||0});
 }
 count.materials=activeMaterials.size;
 const equipment=j.meshes.find(m=>m.name==='Golden Blade armor and saber');if(equipment?.weights?.length!==3||equipment.primitives.some(p=>p.targets?.length!==3))throw Error('Incomplete dynamic equipment');
 const mats=j.materials.filter(m=>activeMaterials.has(j.materials.indexOf(m))),silk=mats.find(m=>m.name==='Mango / silk'),blade=mats.find(m=>m.name==='Mango / bladeMetal');
 if(!silk?.extensions?.KHR_materials_sheen||!silk.normalTexture||!silk.pbrMetallicRoughness?.metallicRoughnessTexture||!blade?.extensions?.KHR_materials_clearcoat)throw Error('Incomplete silk or blade PBR contract');
 if(count.triangles>45000||bin.length>25*1024*1024)throw Error('Mango exceeds geometry budget');
 return {...count,perMaterial:perMaterial.sort((a,b)=>b.triangles-a.triangles),extensions:j.extensionsUsed||[],morphTargets:3};
}
