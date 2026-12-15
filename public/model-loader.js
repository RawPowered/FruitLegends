import {buildWeights} from './character-rig.js';
// Restricted GLB reader for the single-mesh, vertex-colored local asset pack.
// No arbitrary remote URLs or external glTF resources are accepted.
export async function loadFruitModel(B,scene,name,height){
 const response=await fetch('/models/'+name+'.glb');
 if(!response.ok)throw Error('Asset pack missing: '+name);
 const bytes=await response.arrayBuffer();if(bytes.byteLength<28||bytes.byteLength>50000000)throw Error('Invalid model size');const d=new DataView(bytes);
 if(d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(8,true)!==bytes.byteLength)throw Error('Invalid GLB');
 const jsonSize=d.getUint32(12,true);if(jsonSize>bytes.byteLength-28||d.getUint32(16,true)!==0x4e4f534a)throw Error('Invalid GLB JSON');const json=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,jsonSize)));
 const bin=20+jsonSize+8;if(d.getUint32(bin-4,true)!==0x004e4942||d.getUint32(bin-8,true)>bytes.byteLength-bin)throw Error('Invalid GLB binary');const prim=json.meshes?.[0]?.primitives?.[0];if(!prim||prim.mode!==undefined&&prim.mode!==4)throw Error('Expected triangle mesh');
 function data(index,C,components){const a=json.accessors[index],v=json.bufferViews[a.bufferView];if(v.byteStride)throw Error('Interleaved asset not supported');return new C(bytes,bin+(v.byteOffset||0)+(a.byteOffset||0),a.count*components);}
 const positions=Float32Array.from(data(prim.attributes.POSITION,Float32Array,3));
 const idx=Uint32Array.from(data(prim.indices,Uint32Array,1)), raw=data(prim.attributes.COLOR_0,Uint8Array,4), colors=Float32Array.from(raw,v=>v/255);
 let lo=Infinity,hi=-Infinity;
 for(let i=1;i<positions.length;i+=3){lo=Math.min(lo,positions[i]);hi=Math.max(hi,positions[i]);}
 if(!Number.isFinite(lo)||!Number.isFinite(hi)||hi-lo<.00001||positions.some(v=>!Number.isFinite(v))||idx.some(v=>v>=positions.length/3)||idx.length%3!==0||colors.length!==positions.length/3*4)throw Error('Invalid mesh data');const scale=height/(hi-lo);const rig=buildWeights(name,positions,colors);
 for(let i=0;i<positions.length;i+=3){positions[i]*=scale;positions[i+1]=(positions[i+1]-lo)*scale;positions[i+2]*=scale;}
 for(let i=0;i<idx.length;i+=3){const v=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=v;}
 const hasSourceNormals=Number.isInteger(prim.attributes.NORMAL);const normals=hasSourceNormals?Float32Array.from(data(prim.attributes.NORMAL,Float32Array,3)):new Float32Array(positions.length);if(!hasSourceNormals)B.VertexData.ComputeNormals(positions,idx,normals);
 const mesh=new B.Mesh(name+' asset template',scene),vd=new B.VertexData();vd.positions=positions;vd.indices=idx;vd.normals=normals;vd.colors=colors;if(rig){vd.matricesIndices=rig.indices;vd.matricesWeights=rig.weights;}vd.applyToMesh(mesh);
 const mat=new B.StandardMaterial(name+' vertex material',scene);mat.diffuseColor=B.Color3.White();mat.specularColor=new B.Color3(.075,.075,.075);mat.specularPower=48;mat.backFaceCulling=false;
 mesh.metadata={vertexCount:positions.length/3,triangleCount:idx.length/3,bytes:bytes.byteLength,sourceNormals:hasSourceNormals,rig:rig?{pivots:rig.pivots,coverage:Array.from(rig.coverage),scale,minY:lo}:null};mesh.material=mat;mesh.receiveShadows=false;mesh.useVertexColors=true;mesh.isPickable=false;mesh.setEnabled(false);
 return mesh;
}
