import {terrainHeight,regionAt,riverX,laneZ,corridor,CAMPS,MAP} from './map-layout.js';
import {seeded} from './world-quality.js';
// Art-directed macro terrain, continuous microdetail and physically based surfaces.
export function paintLandscape(B,scene,ground,grass,lanes,mode,quality){
 const n=quality.scale>1?1024:2048,tex=new B.DynamicTexture('Fruit Earth biome atlas',{width:n,height:n},scene,true),c=tex.getContext(),rand=seeded(371889);
 const palettes=[[95,145,56],[122,163,62],[63,126,75],[86,141,85]];
 const low=document.createElement('canvas');low.width=192;low.height=146;const lc=low.getContext('2d'),im=lc.createImageData(low.width,low.height);
 for(let j=0;j<low.height;j++)for(let i=0;i<low.width;i++){
 const x=i/(low.width-1)*50-25,z=19-j/(low.height-1)*38,k=(j*low.width+i)*4;
 const noise=Math.sin(x*.68+z*.41)*3.4+Math.sin(z*.97-x*.33)*4+Math.cos(x*1.9+z*2.1)*2.5;
 const w=palettes.map((_,q)=>{const cx=q%2?12:-12,cz=q<2?6:-6;return Math.exp(-((x-cx)**2+(z-cz)**2)/120);});const sum=w.reduce((a,b)=>a+b);
 const edge=Math.min(...lanes.map(v=>Math.abs(z-laneZ(v,x))));const dirt=Math.max(0,1-Math.abs(edge-2.35)/1.05)*.42;
 const bank=mode==='duel'?0:Math.max(0,1-Math.abs(Math.abs(x-riverX(z))-2.45)/1.1)*.48;
 const camp=mode==='duel'?null:CAMPS.find(c=>Math.hypot(x-c.x,z-c.z)<2.9);const tint=camp?Math.max(0,1-Math.hypot(x-camp.x,z-camp.z)/2.9)*.55:0;const soil=camp?.fruit==='strawberry'?[194,140,105]:camp?.fruit==='blueberry'?[125,147,174]:[160,139,169];for(let q=0;q<3;q++){const a=palettes.reduce((v,p,k)=>v+p[q]*w[k]/sum,0)+noise;im.data[k+q]=Math.round((a*(1-dirt-bank*.5)+[174,157,104][q]*dirt+[191,174,105][q]*bank*.5)*(1-tint)+soil[q]*tint);}im.data[k+3]=255;}
 lc.putImageData(im,0,0);c.drawImage(low,0,0,n,n);
 for(let i=0;i<Math.round(130000*(n/2048));i++){const x=rand()*n,y=rand()*n;const size=.5+rand()*2.7;c.fillStyle=['#42723130','#d1df8236','#f3e4ae18','#52723825','#a49e6130'][i%5];c.fillRect(x,y,size,.6+rand()*2.7);}
 // Small clusters of actual grass blades painted as a detailed ground cover, not isolated white triangles.
 for(let i=0;i<Math.round(14500*quality.flora);i++){const x=rand()*n,y=rand()*n,wx=x/n*50-25,wz=19-y/n*38;if(corridor(wx,wz,lanes,.45)||mode!=='duel'&&Math.abs(wx-riverX(wz))<2.9)continue;const h=2+rand()*5;c.strokeStyle=i%3?'#cadc8b42':'#4f883b38';c.lineWidth=.65;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x-1,y-h*.7,x-2,y-h);c.moveTo(x,y);c.quadraticCurveTo(x+1,y-h*.7,x+2,y-h*.9);c.stroke();}
 tex.wrapU=tex.wrapV=B.Texture.CLAMP_ADDRESSMODE;tex.update();grass.albedoColor=B.Color3.White();grass.albedoTexture=tex;grass.metallic=0;grass.roughness=.96;
 const pos=ground.getVerticesData(B.VertexBuffer.PositionKind),ix=ground.getIndices();for(let i=0;i<pos.length;i+=3)pos[i+1]=terrainHeight(pos[i],pos[i+2],lanes,mode);const normals=[];B.VertexData.ComputeNormals(pos,ix,normals);ground.setVerticesData(B.VertexBuffer.PositionKind,pos);ground.setVerticesData(B.VertexBuffer.NormalKind,normals);ground.refreshBoundingInfo();
 return tex;
}
const VERT=`
precision highp float;
attribute vec3 position;
attribute vec2 uv;
uniform mat4 world;
uniform mat4 worldViewProjection;
varying vec2 vUV;
varying vec3 vWorld;
void main(){vUV=uv;vWorld=(world*vec4(position,1.0)).xyz;gl_Position=worldViewProjection*vec4(position,1.0);}
`;
const FRAG=`
precision highp float;
varying vec2 vUV;
varying vec3 vWorld;
uniform float seconds;
uniform vec3 eye;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}
float wave(vec2 p){return sin(p.x*4.1+p.y*2.3+seconds*1.4)*.44+sin(p.x*8.9-p.y*3.7+seconds*2.3)*.22+sin(p.x*15.0+p.y*8.0+seconds*3.2)*.08;}
void main(){
 vec2 p=vWorld.xz;vec2 flow=vec2(p.x*1.7,p.y*.85+seconds*.72);
 float broad=noise(flow*.7),fine=noise(flow*5.2);
 float edge=smoothstep(.70,1.,abs(vUV.x-.5)*2.);
 float bank=smoothstep(.84,.99,abs(vUV.x-.5)*2.);
 float height=wave(p),dx=wave(p+vec2(.025,0.))-height,dz=wave(p+vec2(0.,.025))-height;
 vec3 n=normalize(vec3(-dx*3.4,1.,-dz*3.4));
 vec3 view=normalize(eye-vWorld),sun=normalize(vec3(.52,.86,-.40));
 float fres=pow(1.-max(0.,dot(n,view)),3.);
 float spec=pow(max(0.,dot(n,normalize(sun+view))),40.);
 float glint=pow(max(0.,dot(n,normalize(vec3(-.7,.7,.2)+view))),100.);
 float streak=smoothstep(.76,.94,noise(vec2(p.x*7.,p.y*1.3+seconds*.9)));
 vec3 deep=vec3(.48,.205,.023),gold=vec3(.91,.52,.065),pale=vec3(1.,.83,.37);
 vec3 col=mix(deep,gold,.36+broad*.64);col=mix(col,pale,edge*.58);col+=streak*.075+fine*.035;float filaments=pow(max(0.,sin(p.x*15.+sin(p.y*2.2+seconds)*1.8+seconds*.24)),14.);col+=vec3(.12,.075,.025)*filaments*(.4+.6*broad);
 col=mix(col,vec3(.91,.83,.59),fres*.32);col+=vec3(1.,.85,.55)*(spec*.67+glint*.37);
 float foam=bank*smoothstep(.47,.73,noise(vec2(p.x*11.,p.y*9.+seconds*.8))+height*.12);
 col=mix(col,vec3(.96,.87,.64),foam*.83);
 gl_FragColor=vec4(clamp(col,0.,1.),1.);
}
`;
// Custom surface shading is optional: preserve standard material on compilation failure.
export function installJuiceShader(B,scene,mesh,camera,quality){
 if(!mesh||!quality.glow)return {tick(){},status:()=> 'STANDARD'};
 const fallback=mesh.material;let state='COMPILING',shader;
 try{shader=new B.ShaderMaterial('Amber current shader',scene,{vertexSource:VERT,fragmentSource:FRAG},{attributes:['position','uv'],uniforms:['world','worldViewProjection','seconds','eye']});shader.backFaceCulling=false;shader.setFloat('seconds',0);shader.setVector3('eye',camera.position);
 shader.forceCompilationAsync(mesh).then(()=>{mesh.material=shader;state='AMBER SHADER';}).catch(e=>{console.warn('Juice shader fallback',e);shader.dispose();mesh.material=fallback;state='STANDARD';});
 }catch(e){console.warn('Juice shader unavailable',e);mesh.material=fallback;state='STANDARD';}
 return {tick(t){if(state==='AMBER SHADER'){shader.setFloat('seconds',t);shader.setVector3('eye',camera.position);}},status:()=>state};
}
