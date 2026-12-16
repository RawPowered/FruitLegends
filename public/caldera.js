import {MAP,laneZ,riverX,corridor,CAMPS,terrainHeight} from './map-layout.js';
import {seeded} from './world-quality.js';
import {instantiateArt} from './art-pack.js';
import {calderaComposition} from './caldera-composition.js';
import {LANDFORMS,groundTint,skirtSample,volcanoSample,ringMesh,pavingWidth,riverCrossings} from './caldera-landforms.js';
import {fluidVertex as vertexSource,fluidFragment as fragmentSource} from './caldera-fluid.js';
import {normalizeCalderaLeaves} from './caldera-palette.js';

export const CALDERA = Object.freeze({
  name:'Dragonfruit Caldera', exposure:1.20, contrast:1.12, sky:.73, sun:1.70,
  bounce:.32, shadowDarkness:.32, fog:.015, hdr:.27,
  foliage:Object.freeze({low:110,high:280,ultra:440}),
  boundary:17.6, seed:712063
});
export function calderaSites(forest,lanes,mode,quality='high'){
  const rng=seeded(CALDERA.seed), sites=[], cap=CALDERA.foliage[quality]||CALDERA.foliage.high;
  const add=(type,x,z,height,wind=0,angle=rng()*Math.PI*2)=>sites.push({type,x,z,height,wind,angle});
  const safe=(x,z)=>Math.abs(x)<18.1&&Math.abs(z)<14.5&&!corridor(x,z,lanes,.48)&&
    (mode==='duel'||(Math.abs(x-riverX(z))>2.85&&Math.hypot(x,z-MAP.dragonZ)>4.05&&CAMPS.every(c=>Math.hypot(x-c.x,z-c.z)>2.55)));
  // Tall props correspond to actual simulation obstacle anchors; low dressing stays passable.
  for(const [i,o] of forest.entries()){
    add(i%3===0?'twisted':'canopy',o.x,o.z,2.6+rng()*.85,0);
    for(let j=0;j<4;j++){const a=j*Math.PI/2+i, x=o.x+Math.cos(a)*.8,z=o.z+Math.sin(a)*.8;
      if(safe(x,z))add(['fern','broadleaf','berry','groundleaf'][j],x,z,.30+rng()*.44,.025);}
  }
  const types=['fern','broadleaf','groundleaf','berry','fern','groundleaf','flowers','bush'];
  for(let i=0;i<cap*32&&sites.length<cap+forest.length;i++){
    const anchor=forest.length&&i%4!==0?forest[i%forest.length]:null;
    const a=rng()*Math.PI*2,r=.7+rng()*2.8;
    const x=anchor?anchor.x+Math.cos(a)*r:rng()*36-18,z=anchor?anchor.z+Math.sin(a)*r:rng()*28-14;
    if(!safe(x,z)||sites.some(p=>Math.hypot(p.x-x,p.z-z)<.43))continue;
    const type=types[i%types.length],height=(type==='bush'||type==='flowers'?.16:type==='broadleaf'?.38:.24)+rng()*(type==='bush'||type==='flowers'?.16:.38);
    add(type,x,z,height,.025+rng()*.025);
  }
  for(const s of [-1,1])for(let i=0;i<23;i++){
    const x=-26+i*2.4,z=s*(CALDERA.boundary+rng()*1.0);
    if(mode!=='duel'&&Math.abs(x-riverX(z))<3.0)continue;
    add('cliff',x,z,3.1+rng()*2.3);
    if(i%2===0)add(i%4?'canopy':'twisted',x,z+s*1.5,3.3+rng()*1.6);
  }
  return sites;
}
export const ASSETS=Object.freeze({
  canopy:'CommonTree_3.gltf',twisted:'TwistedTree_2.gltf',fern:'Fern_1.gltf',
  bush:'Bush_Common_Flowers.gltf',flowers:'Flower_4_Group.gltf',
  broadleaf:'Plant_7_Big.gltf',groundleaf:'Grass_Common_Short.gltf',
  cliff:'Rock_Medium_2.gltf',berry:'Bush_Common.gltf',
  arch:'arch.glb',steps:'steps.glb',pillar:'pillar.glb',crystal:'crystal.glb',crystalCluster:'crystalCluster.glb',standingStone:'standingStone.glb'
});
export async function loadCalderaAssets(B,scene,tropics,pack,onProgress=()=>{}){
  // A curated, consistent battlefield palette: do not mix in the old low-poly tropical pack.
  const containers=new Map();
  const r=await fetch('/art/caldera/manifest.json',{cache:'no-store'});
  if(!r.ok)throw Error('Caldera manifest missing. Run Play from the updated launcher to install assets.');
  const m=await r.json();
  if(m.schema!==1||m.license!=='CC0-1.0'||!Array.isArray(m.models))throw Error('Invalid Caldera asset manifest');
  const errors=[];let done=0;const entries=Object.entries(ASSETS);
  // Bounded batches avoid flooding the browser with simultaneous texture decodes.
  for(let i=0;i<entries.length;i+=3){
    await Promise.all(entries.slice(i,i+3).map(async ([key,file])=>{
      try{
        if(!m.models.includes(key))throw Error('missing from manifest');
        const container=await B.SceneLoader.LoadAssetContainerAsync('/art/caldera/'+key+'/',file,scene);
        if(!container.meshes.some(mesh=>mesh.getTotalVertices()>0)){container.dispose();throw Error('empty model');}
        await normalizeCalderaLeaves(B,scene,container,key);
        containers.set(key,container);
      }catch(e){errors.push(key+': '+e.message);}
      finally{onProgress(++done,entries.length,key);}
    }));
  }
  if(errors.length)throw Error('Required environment models failed: '+errors.join('; '));
  return {containers};
}
async function textured(B,scene,m,key,scale,tint){
  const load=(kind,gamma)=>new Promise((resolve,reject)=>{
    const t=new B.Texture('/environment/'+key+'-'+kind+'.jpg',scene,false,false,B.Texture.TRILINEAR_SAMPLINGMODE,()=>{
      t.uScale=t.vScale=scale;t.gammaSpace=gamma;t.anisotropicFilteringLevel=8;resolve(t);
    },(message)=>{t.dispose();reject(Error(key+' '+kind+' texture: '+(message||'not loaded')));});
  });
  const [color,normal,roughness]=await Promise.all([load('color',true),load('normal',false),load('roughness',false)]);
  m.albedoTexture=color;m.albedoColor=B.Color3.FromHexString(tint).toLinearSpace();
  normal.level=key==='stone'?.56:.72;m.bumpTexture=normal;
  m.metallicTexture=roughness;m.useRoughnessFromMetallicTextureAlpha=false;m.useRoughnessFromMetallicTextureGreen=true;m.useMetallnessFromMetallicTextureBlue=false;
}
export async function dressCaldera(B,scene,{ground,mat,lanes,mode,qualityName,quality,forest,shadows,camera,assets}){
  const rnd=seeded(CALDERA.seed), wind=[], fluids=[], compilation=[], missing=new Set(), counts={imported:0,scenery:0};
  const soil=mat('caldera loam','#405347',0,.96),road=mat('weathered temple flagstone','#9b9986',0,.87), basalt=mat('volcanic basalt','#363a42',0,.95),trim=mat('weathered limestone','#777d70',0,.84), geology=mat('caldera eroded volcanic geology','#434858',0,.94);
  const water=mat('river turquoise fallback','#168c9a',.05,.24),lava=mat('lava fallback','#d84a13',0,.65);
  lava.emissiveColor=new B.Color3(.65,.10,.015);
  const warm=mat('sanctuary amber','#eaa54a',0,.48);warm.emissiveColor=new B.Color3(.55,.19,.035);
  ground.material=soil;ground.receiveShadows=true;
  const positions=ground.getVerticesData(B.VertexBuffer.PositionKind),indices=ground.getIndices(),normal=[];
  const groundColors=[];
  for(let i=0;i<positions.length;i+=3){const x=positions[i],z=positions[i+2];positions[i+1]=terrainHeight(x,z,lanes,mode);groundColors.push(...groundTint(x,z,lanes,mode),1);}
  ground.setVerticesData(B.VertexBuffer.ColorKind,groundColors);ground.useVertexColors=true;
  B.VertexData.ComputeNormals(positions,indices,normal);ground.setVerticesData(B.VertexBuffer.PositionKind,positions);ground.setVerticesData(B.VertexBuffer.NormalKind,normal);ground.refreshBoundingInfo();
  // Use the existing locally staged CC0 PBR maps; no runtime remote fetches.
  await Promise.all([textured(B,scene,soil,'ground',19,'#a9c695'),textured(B,scene,road,'stone',4.4,'#b6ad99'),textured(B,scene,geology,'stone',3.2,'#555a67')]);
  function place(m,mater,x,y,z,shadow=false){
    m.material=mater;m.position.set(x,y,z);m.isPickable=false;m.receiveShadows=true;
    if(shadow)shadows.addShadowCaster(m);counts.scenery++;return m;
  }
  // Shared world-space UV density for plazas and sanctuary, not a stretched texture per disc.
  function paveDisc(name,radius,x,y,z,material,tessellation=64){
    const mesh=B.MeshBuilder.CreateDisc(name,{radius,tessellation},scene);
    const p=mesh.getVerticesData(B.VertexBuffer.PositionKind),uv=[];
    for(let i=0;i<p.length;i+=3)uv.push((x+p[i])/2,(z+p[i+1])/2);
    mesh.setVerticesData(B.VertexBuffer.UVKind,uv);
    mesh.rotation.x=Math.PI/2;material.backFaceCulling=false;
    return place(mesh,material,x,y,z);
  }
  function strip(name,start,end,step,point,width,y,material,waterUV=false){
    const ps=[],uv=[],ix=[],ns=[],colors=[];let n=0;
    for(let a=start;a<=end+.00001;a+=step){const [x,z,alongX]=point(a);
      for(const side of [-1,1]){const w=alongX&&material===road?pavingWidth(a,width,side*1.6):width;const xx=x+(alongX?0:side*w),zz=z+(alongX?side*w:0);
        ps.push(xx,y,zz);uv.push(...(waterUV?[(side+1)/2,a/4]:[xx/2,zz/2]));ns.push(0,1,0);const shade=.88+.09*Math.sin(a*.7+side*2)+.03*Math.sin(a*2.4);colors.push(shade,shade*.99,shade*.96,1);}
      if(n){const i=n*2;ix.push(i-2,i-1,i,i-1,i+1,i);}n++;}
    const m=new B.Mesh(name,scene),v=new B.VertexData();v.positions=ps;v.indices=ix;v.uvs=uv;v.normals=ns;if(!waterUV)v.colors=colors;v.applyToMesh(m);material.backFaceCulling=false;
    return place(m,material,0,0,0);
  }
  function fluid(mesh,kind){
    if(qualityName==='low')return;
    try{const shader=new B.ShaderMaterial('caldera fluid '+kind,scene,{vertexSource,fragmentSource},{attributes:['position','uv'],uniforms:['world','worldViewProjection','time','kind','eye']});
      shader.backFaceCulling=false;shader.setFloat('kind',kind);shader.setFloat('time',0);shader.setVector3('eye',camera.position);
      compilation.push(shader.forceCompilationAsync(mesh).then(()=>{mesh.material=shader;fluids.push(shader);}).catch(e=>{shader.dispose();throw Error('Fluid shader '+kind+': '+e.message);}));
    }catch(e){throw Error('Caldera fluid shader unavailable: '+e.message);}
  }
  for(const lane of lanes){
    const path=x=>[x,laneZ(lane,x),true];
    strip('temple lane foundation',-24,24,.25,path,2.03,.015,basalt);
    strip('temple lane paving',-24,24,.25,path,MAP.roadHalfWidth,.028,road);
  }
  if(mode!=='duel'){
    const r=z=>[riverX(z),z,false];
    strip('caldera riverbed',-19,19,.25,r,MAP.riverHalfWidth+.26,.034,basalt);
    const river=strip('caldera turquoise river',-19,19,.25,r,MAP.riverHalfWidth,.046,water,true);fluid(river,0);
    for(const {lane} of riverCrossings(lanes)){
      const bridge=strip('river crossing',-3.25,3.25,.25,x=>[x,laneZ(lane,x),true],MAP.roadHalfWidth,.071,road);
      // Low edge strips stay outside the walkable lane.
      for(const s of [-1,1])strip('bridge edging',-3.25,3.25,.25,x=>[x,laneZ(lane,x)+s*2.04,true],.10,.11,trim);
    }
    const court=paveDisc('dragon sanctuary floor',2.95,0,.17,MAP.dragonZ,road);
    const molten=place(B.MeshBuilder.CreateTorus('molten sanctuary rim',{diameter:6.45,thickness:.13,tessellation:64},scene),lava,0,.115,MAP.dragonZ);fluid(molten,1);
    for(const c of CAMPS){
      const floor=paveDisc('neutral camp stone court',1.65,c.x,.012,c.z,road,40);
      place(B.MeshBuilder.CreateTorus('camp ritual inlay',{diameter:3.25,thickness:.035,tessellation:48},scene),warm,c.x,.035,c.z);
    }
    for(const s of [-1,1]){
      const z=s*19.1,x=riverX(z);
      const fall=place(B.MeshBuilder.CreatePlane('edge waterfall',{width:4.1,height:5.8},scene),water,x,-2.85,z);
      water.backFaceCulling=false;fluid(fall,2);
    }
  }
  // Larger landforms are outside the playable boundary. No unregistered hard obstacles.
  function landform(name,data,material){
    const mesh=new B.Mesh(name,scene),v=new B.VertexData(),normals=[];
    v.positions=data.positions;v.indices=data.indices;v.uvs=data.uvs;v.colors=data.colors;
    B.VertexData.ComputeNormals(v.positions,v.indices,normals);v.normals=normals;v.applyToMesh(mesh);
    material.backFaceCulling=false;place(mesh,material,0,0,0);mesh.freezeWorldMatrix();return mesh;
  }
  landform('eroded caldera cliff strata',ringMesh(skirtSample,LANDFORMS.skirtSegments,LANDFORMS.skirtLayers,{invert:true,uvScale:18}),geology);
  if(mode!=='duel')landform('distant volcanic caldera massif',ringMesh(volcanoSample,LANDFORMS.volcanoSegments,LANDFORMS.volcanoLayers,{uvScale:8,closedCenter:true}),geology);
  for(const side of [-1,1]){
    const base=paveDisc('faction temple plaza',3.55,side*21,.048,.5,road);
  }
  const aliases={canopy:['canopy','tree','palm'],twisted:['twisted','palmBend','tree'],palm:['palm','canopy','tree'],palmBend:['palmBend','canopy','tree'],orchid:['orchid','flowers'],hibiscus:['hibiscus','flowers'],berry:['berry','bush'],groundleaf:['groundleaf','fern'],broadleaf:['broadleaf','fern'],cliff:['cliff','boulder','rock']};
  for(const p of calderaSites(forest,lanes,mode,qualityName)){
    const key=(aliases[p.type]||[p.type]).find(k=>assets.containers.has(k));
    if(!key){missing.add(p.type);continue;}
    const root=new B.TransformNode('caldera '+p.type,scene);
    try{const isInterior=Math.abs(p.x)<18.1&&Math.abs(p.z)<14.5;
      const maxWidth=isInterior?(p.height>2?2.15:p.height<.5?.65:1.05):Infinity;
      const art=instantiateArt(B,scene,assets,key,root,p.height,p.height>1.1?shadows:null,false,maxWidth);
      if(!art){root.dispose();missing.add(p.type);continue;}
      root.position.set(p.x,terrainHeight(p.x,p.z,lanes,mode)+(p.type==='cliff'?-1.8:0),p.z);root.rotation.y=p.angle;
      counts.imported++;if(!p.wind)root.freezeWorldMatrix();if(p.wind)wind.push({root,phase:rnd()*6.28,strength:p.wind});
    }catch(e){root.dispose();missing.add(p.type);console.warn('Caldera asset failed',key,e);}
  }
  // Architectural kit: monumental silhouettes beyond the playable limits; interior standing stones only on existing obstacle anchors.
  function monument(key,x,z,height,angle=0,elevation=0,faction=null){
    if(!assets.containers.has(key)){missing.add(key);return;}
    const root=new B.TransformNode('caldera ruin '+key,scene);
    try{const art=instantiateArt(B,scene,assets,key,root,height,shadows,faction!==null);if(!art){root.dispose();missing.add(key);return;}
      if(faction!==null){const material=factionMaterials[faction];for(const mesh of art.anchor.getChildMeshes(false))if(mesh.getTotalVertices())mesh.material=material;}
      root.position.set(x,terrainHeight(x,z,lanes,mode)+elevation,z);root.rotation.y=angle;root.freezeWorldMatrix();counts.imported++;
    }catch(e){root.dispose();missing.add(key);console.warn('Caldera ruin failed',key,e);}
  }
  const factionMaterials=['#46cfff','#ff4b38'].map((color,i)=>{
    const m=mat('distant faction beacon '+i,color,.15,.24);m.emissiveColor=B.Color3.FromHexString(color).scale(.20);return m;
  });
  for(const p of calderaComposition(mode,qualityName))monument(p.key,p.x,p.z,p.height,p.angle,p.y,p.faction);
  for(const side of [-1,1]){
    for(const x of [-16,-8,8,16])monument('pillar',x,side*18.2,2.75,0);
    if(mode!=='duel')monument('arch',side*4.5,side*18.6,3.3,side*Math.PI);
  }
  for(const [i,o] of forest.entries())if(i%6===0)monument('standingStone',o.x,o.z,1.05,i*2.4);
  // Exterior summit frames and vegetation tiers keep the terrain silhouette from ending at a hard box.
  if(mode!=='duel'){
    for(const [i,x] of [-10,-6,7,13].entries()){
      monument('cliff',x,29+(i%2)*2,4.4+i*.4,i*1.7,-.8);
      monument('canopy',x,26+(i%2)*2,3.6+i*.18,i*.9);
    }
  }
  assets.objectiveStone=geology;
  assets.objectiveMaterials=new Map();
  await Promise.all(compilation);
  if(missing.size)throw Error('Caldera scene could not instantiate: '+[...missing].join(', '));
  return {counts,missing,tick(t){for(const s of wind){s.root.rotation.z=Math.sin(t*1.15+s.phase)*s.strength;s.root.rotation.x=Math.cos(t*.77+s.phase)*s.strength*.65;}
    for(const sh of fluids){sh.setFloat('time',t);sh.setVector3('eye',camera.position);}},
    status:()=> 'CALDERA · '+fluids.length+' FLUID SHADERS'+(missing.size?' · MISSING '+[...missing].join(', '):'')};
}

// Required imported objective kit; missing art blocks match startup.
export function buildCalderaFortification(B,scene,{root,u,mat,shadows,assets}){
  const core=u.kind==='core',color=u.team?'#b82435':'#167eaa',stone=assets.objectiveStone||mat('caldera objective stone','#666c71',0,.83);
  const cache=assets.objectiveMaterials||(assets.objectiveMaterials=new Map());
  let gemMat=cache.get(u.team);if(!gemMat){gemMat=mat('caldera faction crystal',color,.27,.30);const tint=B.Color3.FromHexString(u.team?'#ff3c48':'#35c9ff');gemMat.emissiveColor=tint.scale(.16);cache.set(u.team,gemMat);}
  const add=(mesh,m,y)=>{mesh.parent=root;mesh.position.y=y;mesh.material=m;mesh.isPickable=false;mesh.receiveShadows=true;shadows.addShadowCaster(mesh);return mesh;};
  const deck=add(B.MeshBuilder.CreateCylinder('temple objective plinth',{height:.22,diameter:core?2.05:1.75,tessellation:12},scene),stone,.11);
  add(B.MeshBuilder.CreateCylinder('carved upper plinth',{height:.14,diameterTop:core?1.66:1.36,diameterBottom:core?1.94:1.64,tessellation:12},scene),stone,.28);
  add(B.MeshBuilder.CreateTorus('faction temple inlay',{diameter:core?1.70:1.28,thickness:.047,tessellation:48},scene),gemMat,.365);
  // Imported carved stone modules make a coherent radial crown; stay compact around the objective.
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2+Math.PI/4,anchor=new B.TransformNode('objective stone buttress',scene);
    anchor.parent=root;anchor.position.set(Math.cos(a)*.61,.32,Math.sin(a)*.61);anchor.rotation.y=a;
    const imported=instantiateArt(B,scene,assets,'standingStone',anchor,core?.72:.60,shadows);
    if(!imported){anchor.dispose();throw Error('Required objective stone buttress could not be instantiated');}
    for(const mesh of imported.anchor.getChildMeshes(false))if(mesh.getTotalVertices()&&mesh.material&&!mesh.material.albedoTexture)mesh.material=stone;
  }
  const pillar=new B.TransformNode('objective pillar anchor',scene);pillar.parent=root;
  let imported=null;
  try{if(assets.containers.has('pillar'))imported=instantiateArt(B,scene,assets,'pillar',pillar,core?1.0:1.75,shadows);}catch(e){console.warn('Objective pillar fallback',e);}
  pillar.position.y=.36;
  if(!imported)throw Error('Required objective pillar could not be instantiated');
  for(const mesh of imported.anchor.getChildMeshes(false))if(mesh.getTotalVertices()&&mesh.material&&!mesh.material.albedoTexture)mesh.material=stone;
  const gem=new B.TransformNode('caldera faction heart',scene);gem.parent=root;
  let art=null;try{
    const crystalKey=core?'crystalCluster':'crystal';
    if(assets.containers.has(crystalKey))art=instantiateArt(B,scene,assets,crystalKey,gem,core?1.55:.78,shadows,true);
    if(art)for(const m of art.anchor.getChildMeshes(false)){if(m.getTotalVertices())m.material=gemMat;}
  }catch(e){console.warn('Objective crystal fallback',e);}
  if(!art)throw Error('Required objective crystal could not be instantiated');
  gem.position.y=core?1.36:2.11;
  return gem;
}
