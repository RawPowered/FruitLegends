// Shared GLSL: directional flow, bank foam, layered Fresnel and lava fissures.
// Stylized optical approximations, not a physically simulated fluid or screen-space reflection pass.
export const fluidVertex=`precision highp float;
attribute vec3 position;attribute vec2 uv;
uniform mat4 world;uniform mat4 worldViewProjection;
varying vec2 vUV;varying vec3 vWorld;
void main(){vUV=uv;vWorld=(world*vec4(position,1.)).xyz;gl_Position=worldViewProjection*vec4(position,1.);}`;
export const fluidFragment=`precision highp float;
varying vec2 vUV;varying vec3 vWorld;
uniform float time;uniform float kind;uniform vec3 eye;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.55+noise(p*2.07+17.)*.28+noise(p*4.16-5.)*.12+noise(p*8.3)*.05;}
void main(){
 vec2 p=vWorld.xz;vec3 col;
 if(kind>1.5){
  vec2 q=vec2(vUV.x*12.,vUV.y*3.+time*1.7);
  float streak=fbm(q+vec2(noise(q*.6),0.));
  float foam=smoothstep(.55,.79,streak);
  col=mix(vec3(.025,.19,.26),vec3(.62,.85,.88),foam);
  col+=vec3(.09,.17,.18)*noise(q*2.);
 }else if(kind>.5){
  float a=fbm(p*1.7+vec2(time*.06,-time*.08));
  float f=abs(sin(p.x*3.7+sin(p.y*3.3+a*4.)+a*3.));
  float crack=1.-smoothstep(.035,.20,f);
  col=mix(vec3(.065,.032,.055),vec3(1.,.27,.045),crack);
  col+=vec3(.18,.035,.008)*a+vec3(.25,.08,.015)*crack*noise(p*9.);
 }else{
  float shore=abs(vUV.x-.5)*2.;
  vec2 q=vec2(p.x*2.5,p.y*.85-time*.44);
  float a=fbm(q),b=fbm(q*2.7+vec2(5.,-time*.34));
  float wave=sin(p.x*7.5+p.y*4.1+time*1.9);
  vec3 normal=normalize(vec3(.11*cos(p.x*7.5+time*1.9)+.06*(a-.5),1.,.08*cos(p.y*5.4-time*2.1)));
  vec3 view=normalize(eye-vWorld);
  float fres=pow(1.-clamp(dot(normal,view),0.,1.),4.);
  float shallow=smoothstep(.35,.94,shore);
  col=mix(vec3(.015,.12,.18),vec3(.045,.36,.34),shallow*.84+a*.16);
  float caustic=pow(max(0.,1.-abs(sin(p.x*5.+a*4.)*sin(p.y*5.7-b*4.))),10.);
  col+=vec3(.06,.15,.12)*caustic*shallow;
  col=mix(col,vec3(.21,.39,.52),fres*.78);
  float foam=smoothstep(.84,.99,shore)*smoothstep(.49,.69,a+b*.22);
  col=mix(col,vec3(.61,.81,.77),foam*.85);
  vec3 halfDir=normalize(view+normalize(vec3(-.5,1.,.35)));
  col+=vec3(.23,.33,.31)*pow(max(0.,dot(normal,halfDir)),58.)+wave*.008;
 }
 float fog=1.-exp(-.00022*dot(eye-vWorld,eye-vWorld));
 gl_FragColor=vec4(mix(col,vec3(.105,.17,.25),fog),1.);
}`;
