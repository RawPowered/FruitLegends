import {MAP,laneZ,riverX,corridor,CAMPS,terrainHeight} from './map-layout.js';
import {seeded} from './world-quality.js';
import {instantiateArt} from './art-pack.js';
import {calderaComposition} from './caldera-composition.js';

export const CALDERA = Object.freeze({
  name:'Dragonfruit Caldera', exposure:1.18, contrast:1.13, sky:.68, sun:1.65,
  bounce:.35, shadowDarkness:.34, fog:.013, hdr:.16,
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
    add(['canopy','palm','twisted','palmBend'][i%4],o.x,o.z,3.2+rng()*1.25,0);
    for(let j=0;j<4;j++){const a=j*Math.PI/2+i, x=o.x+Math.cos(a)*.8,z=o.z+Math.sin(a)*.8;
      if(safe(x,z))add(['fern','broadleaf','bush','orchid'][j],x,z,.52+rng()*.48,.04);}
  }
  const types=['fern','broadleaf','groundleaf','bush','orchid','hibiscus','flowers','berry'];
  for(let i=0;i<cap*32&&sites.length<cap+forest.length;i++){
    const x=rng()*36-18,z=rng()*28-14;
    if(!safe(x,z)||sites.some(p=>Math.hypot(p.x-x,p.z-z)<.43))continue;
    add(types[i%types.length],x,z,.34+rng()*.46,.04+rng()*.025);
  }
  for(const s of [-1,1])for(let i=0;i<23;i++){
    const x=-26+i*2.4,z=s*(CALDERA.boundary+rng()*1.0);
    if(mode!=='duel'&&Math.abs(x-riverX(z))<3.0)continue;
    add('cliff',x,z,3.1+rng()*2.3);
    if(i%2===0)add(i%4?'canopy':'palm',x,z+s*1.5,3.3+rng()*1.6);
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
  const containers=new Map([...pack.containers,...tropics.containers]);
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
  normal.level=.62;m.bumpTexture=normal;
  m.metallicTexture=roughness;m.useRoughnessFromMetallicTextureAlpha=false;m.useRoughnessFromMetallicTextureGreen=true;m.useMetallnessFromMetallicTextureBlue=false;
}
const vertexSource='precision highp float;attribute vec3 position;attribute vec2 uv;uniform mat4 world;uniform mat4 worldViewProjection;varying vec2 vUV;varying vec3 vWorld;void main(){vUV=uv;vWorld=(world*vec4(position,1.)).xyz;gl_Position=worldViewProjection*vec4(position,1.);}';
const fragmentSource='precision highp float;varying vec2 vUV;varying vec3 vWorld;uniform float time;uniform float kind;uniform vec3 eye;float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}void main(){vec2 p=vWorld.xz;float a=noise(p*3.+vec2(time*.16,-time*.55));float b=noise(p*12.+vec2(time*.5,-time));float w=sin(p.x*8.+p.y*6.+time*2.);vec3 col;if(kind>1.5){vec2 q=vUV*vec2(8.,2.);q.y+=time*2.;float streak=noise(q);col=mix(vec3(.04,.29,.35),vec3(.65,.9,.94),smoothstep(.25,.8,streak));}else if(kind>.5){float crack=abs(sin(p.x*3.+sin(p.y*3.5)+a*2.));col=mix(vec3(.055,.027,.035),vec3(1.,.26,.035),1.-smoothstep(.04,.26,crack));col+=vec3(.15,.025,.005)*a;}else{float edge=smoothstep(.7,1.,abs(vUV.x-.5)*2.);vec3 n=normalize(vec3(.11*cos(p.x*8.+time*2.),1.,.1*cos(p.y*6.+time)));float fres=pow(1.-max(0.,dot(n,normalize(eye-vWorld))),3.);col=mix(vec3(.025,.18,.25),vec3(.06,.5,.52),a);col+=vec3(.1,.22,.22)*fres+vec3(.025,.06,.065)*w;col=mix(col,vec3(.65,.88,.85),edge*smoothstep(.4,.76,b));}float fog=1.-exp(-.00016*dot(eye-vWorld,eye-vWorld));gl_FragColor=vec4(mix(col,vec3(.12,.19,.27),fog),1.);}';
export async function dressCaldera(B,scene,{ground,mat,lanes,mode,qualityName,quality,forest,shadows,camera,assets}){
  const rnd=seeded(CALDERA.seed), wind=[], fluids=[], compilation=[], missing=new Set(), counts={imported:0,scenery:0};
  const soil=mat('caldera loam','#405347',0,.96),road=mat('weathered temple flagstone','#9b9986',0,.87), basalt=mat('volcanic basalt','#363a42',0,.95),trim=mat('weathered limestone','#777d70',0,.84);
  const water=mat('river turquoise fallback','#168c9a',.05,.24),lava=mat('lava fallback','#d84a13',0,.65);
  lava.emissiveColor=new B.Color3(.65,.10,.015);
  const warm=mat('sanctuary amber','#eaa54a',0,.48);warm.emissiveColor=new B.Color3(.55,.19,.035);
  ground.material=soil;ground.receiveShadows=true;
  const positions=ground.getVerticesData(B.VertexBuffer.PositionKind),indices=ground.getIndices(),normal=[];
  for(let i=0;i<positions.length;i+=3)positions[i+1]=terrainHeight(positions[i],positions[i+2],lanes,mode);
  B.VertexData.ComputeNormals(positions,indices,normal);ground.setVerticesData(B.VertexBuffer.PositionKind,positions);ground.setVerticesData(B.VertexBuffer.NormalKind,normal);ground.refreshBoundingInfo();
  // Use the existing locally staged CC0 PBR maps; no runtime remote fetches.
  await Promise.all([textured(B,scene,soil,'ground',16,'#6b9a55'),textured(B,scene,road,'stone',3.5,'#c2b29a')]);
  function place(m,mater,x,y,z,shadow=false){
    m.material=mater;m.position.set(x,y,z);m.isPickable=false;m.receiveShadows=true;
    if(shadow)shadows.addShadowCaster(m);counts.scenery++;return m;
  }
  function strip(name,start,end,step,point,width,y,material,waterUV=false){
    const ps=[],uv=[],ix=[],ns=[];let n=0;
    for(let a=start;a<=end+.00001;a+=step){const [x,z,alongX]=point(a);
      for(const side of [-1,1]){const xx=x+(alongX?0:side*width),zz=z+(alongX?side*width:0);
        ps.push(xx,y,zz);uv.push(...(waterUV?[(side+1)/2,a/4]:[xx/3,zz/3]));ns.push(0,1,0);}
      if(n){const i=n*2;ix.push(i-2,i-1,i,i-1,i+1,i);}n++;}
    const m=new B.Mesh(name,scene),v=new B.VertexData();v.positions=ps;v.indices=ix;v.uvs=uv;v.normals=ns;v.applyToMesh(m);material.backFaceCulling=false;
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
    for(const lane of lanes){
      const bridge=strip('river crossing',-3.25,3.25,.25,x=>[x,laneZ(lane,x),true],MAP.roadHalfWidth,.071,road);
      // Low edge strips stay outside the walkable lane.
      for(const s of [-1,1])strip('bridge edging',-3.25,3.25,.25,x=>[x,laneZ(lane,x)+s*2.04,true],.07,.12,trim);
    }
    const court=place(B.MeshBuilder.CreateDisc('dragon sanctuary floor',{radius:2.95,tessellation:64},scene),road,0,.17,MAP.dragonZ);court.rotation.x=Math.PI/2;road.backFaceCulling=false;
    const molten=place(B.MeshBuilder.CreateTorus('molten sanctuary rim',{diameter:6.45,thickness:.13,tessellation:64},scene),lava,0,.115,MAP.dragonZ);fluid(molten,1);
    for(const c of CAMPS){
      const floor=place(B.MeshBuilder.CreateDisc('neutral camp stone court',{radius:1.65,tessellation:40},scene),road,c.x,.012,c.z);floor.rotation.x=Math.PI/2;
      place(B.MeshBuilder.CreateTorus('camp ritual inlay',{diameter:3.25,thickness:.035,tessellation:48},scene),warm,c.x,.035,c.z);
    }
    for(const s of [-1,1]){
      const z=s*19.1,x=riverX(z);
      const fall=place(B.MeshBuilder.CreatePlane('edge waterfall',{width:4.1,height:4.8},scene),water,x,-2.35,z);
      water.backFaceCulling=false;fluid(fall,2);
    }
  }
  // Larger landforms are outside the playable boundary. No unregistered hard obstacles.
  const shelf=place(B.MeshBuilder.CreateBox('caldera island foundation',{width:50,height:4,depth:38},scene),basalt,0,-2.02,0);
  for(const side of [-1,1]){
    const base=place(B.MeshBuilder.CreateDisc('faction temple plaza',{radius:3.55,tessellation:64},scene),road,side*21,.048,.5);base.rotation.x=Math.PI/2;
  }
  const aliases={canopy:['canopy','tree','palm'],twisted:['twisted','palmBend','tree'],palm:['palm','canopy','tree'],palmBend:['palmBend','canopy','tree'],orchid:['orchid','flowers'],hibiscus:['hibiscus','flowers'],berry:['berry','bush'],groundleaf:['groundleaf','fern'],broadleaf:['broadleaf','fern'],cliff:['cliff','boulder','rock']};
  for(const p of calderaSites(forest,lanes,mode,qualityName)){
    const key=(aliases[p.type]||[p.type]).find(k=>assets.containers.has(k));
    if(!key){missing.add(p.type);continue;}
    const root=new B.TransformNode('caldera '+p.type,scene);
    try{const art=instantiateArt(B,scene,assets,key,root,p.height,p.height>1.1?shadows:null);
      if(!art){root.dispose();missing.add(p.type);continue;}
      root.position.set(p.x,terrainHeight(p.x,p.z,lanes,mode)+(p.type==='cliff'?-1.8:0),p.z);root.rotation.y=p.angle;
      counts.imported++;if(p.wind)wind.push({root,phase:rnd()*6.28,strength:p.wind});
    }catch(e){root.dispose();missing.add(p.type);console.warn('Caldera asset failed',key,e);}
  }
  // Architectural kit: monumental silhouettes beyond the playable limits; interior standing stones only on existing obstacle anchors.
  function monument(key,x,z,height,angle=0,elevation=0,faction=null){
    if(!assets.containers.has(key)){missing.add(key);return;}
    const root=new B.TransformNode('caldera ruin '+key,scene);
    try{const art=instantiateArt(B,scene,assets,key,root,height,shadows,faction!==null);if(!art){root.dispose();missing.add(key);return;}
      if(faction!==null){const material=factionMaterials[faction];for(const mesh of art.anchor.getChildMeshes(false))if(mesh.getTotalVertices())mesh.material=material;}
      root.position.set(x,terrainHeight(x,z,lanes,mode)+elevation,z);root.rotation.y=angle;counts.imported++;
    }catch(e){root.dispose();missing.add(key);console.warn('Caldera ruin failed',key,e);}
  }
  const factionMaterials=['#46cfff','#ff4b38'].map((color,i)=>{
    const m=mat('distant faction beacon '+i,color,.15,.24);m.emissiveColor=B.Color3.FromHexString(color).scale(.65);return m;
  });
  for(const p of calderaComposition(mode,qualityName))monument(p.key,p.x,p.z,p.height,p.angle,p.y,p.faction);
  for(const side of [-1,1]){
    for(const x of [-16,-8,8,16])monument('pillar',x,side*18.2,2.75,0);
    if(mode!=='duel')monument('arch',side*4.5,side*18.6,3.3,side*Math.PI);
  }
  for(const [i,o] of forest.entries())if(i%6===0)monument('standingStone',o.x,o.z,1.05,i*2.4);
  await Promise.all(compilation);
  if(missing.size)throw Error('Caldera scene could not instantiate: '+[...missing].join(', '));
  return {counts,missing,tick(t){for(const s of wind){s.root.rotation.z=Math.sin(t*1.15+s.phase)*s.strength;s.root.rotation.x=Math.cos(t*.77+s.phase)*s.strength*.65;}
    for(const sh of fluids){sh.setFloat('time',t);sh.setVector3('eye',camera.position);}},
    status:()=> 'CALDERA · '+fluids.length+' FLUID SHADERS'+(missing.size?' · MISSING '+[...missing].join(', '):'')};
}

// Required imported objective kit; missing art blocks match startup.
export function buildCalderaFortification(B,scene,{root,u,mat,shadows,assets}){
  const core=u.kind==='core',color=u.team?'#ff4b38':'#46cfff',stone=mat('caldera objective stone','#666c71',0,.83);
  const gemMat=mat('caldera faction crystal',color,.12,.22);
  const tint=B.Color3.FromHexString(color);gemMat.emissiveColor=tint.scale(.55);
  const add=(mesh,m,y)=>{mesh.parent=root;mesh.position.y=y;mesh.material=m;mesh.isPickable=false;mesh.receiveShadows=true;shadows.addShadowCaster(mesh);return mesh;};
  const deck=add(B.MeshBuilder.CreateCylinder('temple objective plinth',{height:.22,diameter:core?2.6:1.75,tessellation:32},scene),stone,.11);
  add(B.MeshBuilder.CreateTorus('faction temple inlay',{diameter:core?2.12:1.44,thickness:.055,tessellation:48},scene),gemMat,.24);
  const pillar=new B.TransformNode('objective pillar anchor',scene);pillar.parent=root;
  let imported=null;
  try{if(assets.containers.has('pillar'))imported=instantiateArt(B,scene,assets,'pillar',pillar,core?1.0:1.75,shadows);}catch(e){console.warn('Objective pillar fallback',e);}
  pillar.position.y=.22;
  if(!imported)throw Error('Required objective pillar could not be instantiated');
  const gem=new B.TransformNode('caldera faction heart',scene);gem.parent=root;
  let art=null;try{
    if(assets.containers.has('crystal'))art=instantiateArt(B,scene,assets,'crystal',gem,core?1.5:.72,shadows,true);
    if(art)for(const m of art.anchor.getChildMeshes(false)){if(m.getTotalVertices())m.material=gemMat;}
  }catch(e){console.warn('Objective crystal fallback',e);}
  if(!art)throw Error('Required objective crystal could not be instantiated');
  gem.position.y=core?1.22:1.97;
  return gem;
}
