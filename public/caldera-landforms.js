// Caldera authored terrain geometry and color. Render-only: authoritative pathing is unchanged.
import {MAP,laneZ,riverX,CAMPS} from './map-layout.js';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
const mix=(a,b,t)=>a+(b-a)*t;
const palette={
 canopy:[.41,.67,.38], moss:[.62,.76,.42], loam:[.68,.55,.39],
 wet:[.34,.50,.42], ash:[.52,.43,.42], basalt:[.44,.48,.53]
};
export const LANDFORMS=Object.freeze({skirtSegments:128,skirtLayers:6,volcanoSegments:96,volcanoLayers:24,volcanoCenter:[3,37],volcanoRadius:13,volcanoHeight:13});
export function groundTint(x,z,lanes,mode){
 const lane=Math.min(...lanes.map(l=>Math.abs(z-laneZ(l,x))));
 const path=1-smooth((lane-1.8)/2.2);
 const wet=mode==='duel'?0:1-smooth((Math.abs(x-riverX(z))-2.05)/2.7);
 const ash=mode==='duel'?0:1-smooth((Math.hypot(x,z-MAP.dragonZ)-3.1)/3.4);
 const variation=clamp(.5+.24*Math.sin(x*.32+z*.26)+.18*Math.cos(x*.67-z*.42)+.08*Math.sin(x*2.1+z*1.8));
 const brightness=.80+.20*variation;
 return palette.canopy.map((v,i)=>{
  let c=mix(v,palette.moss[i],variation);
  c=mix(c,palette.loam[i],path*.78);
  c=mix(c,palette.wet[i],wet*.85);
  c=mix(c,palette.ash[i],ash*.78);
  return clamp(c*brightness+.22);
 });
}
// The edge is aligned with the rectangular ground; the lower rings vary in width and stratum depth.
export function skirtSample(theta,t){
 const dx=Math.cos(theta),dz=Math.sin(theta);
 const radius=1/Math.max(Math.abs(dx)/25,Math.abs(dz)/19);
 const erosion=(.8*Math.sin(theta*7)+.35*Math.cos(theta*17)+.2*Math.sin(theta*31));
 const expansion=t*(1.4+erosion*.75);
 const y=-.04-t*5.8+Math.sin(theta*13)*t*.40;
 return [(radius+expansion)*dx,y,(radius+expansion)*dz];
}
export function volcanoSample(theta,t){
 const {volcanoCenter:[cx,cz],volcanoRadius:r,volcanoHeight:h}=LANDFORMS;
 const ridges=.10*Math.sin(theta*5)+.06*Math.cos(theta*9)+.035*Math.sin(theta*17);
 const radial=r*t*(1+ridges);
 // A broad eroded shield, broken crater rim and a recessed caldera, not a cone.
 const rim=Math.exp(-Math.pow((t-.29)/.115,2));
 const slope=Math.pow(Math.max(0,1-t),1.8);
 const height=h*(.63*slope+.40*rim)*(1+ridges*.45*Math.sin(Math.PI*t));
 const y=height+(Math.sin(theta*11+t*19)*.25+Math.sin(theta*23-t*16)*.13)*Math.sin(Math.PI*t);
 return [cx+Math.cos(theta)*radial,y-1.2,cz+Math.sin(theta)*radial];
}
export function ringMesh(sample,segments,layers,{invert=false,uvScale=3,closedCenter=false}={}){
 const positions=[],uvs=[],indices=[],colors=[];
 for(let j=0;j<=layers;j++){
  const t=j/layers;
  for(let i=0;i<=segments;i++){
   const a=2*Math.PI*i/segments,p=sample(a,t);
   positions.push(...p);uvs.push(i/segments*uvScale,t*uvScale);
   const stripe=.82+.12*Math.sin(a*7+t*13)+.06*Math.cos(a*19-t*22);
   colors.push(stripe,stripe*.97,stripe*.94,1);
  }
 }
 for(let j=0;j<layers;j++)for(let i=0;i<segments;i++){
  const a=j*(segments+1)+i,b=a+segments+1;
  if(closedCenter&&j===0)indices.push(...(invert?[a,b,b+1]:[a,b+1,b]));
  else indices.push(...(invert?[a,b,a+1,a+1,b,b+1]:[a,a+1,b,a+1,b+1,b]));
 }
 return {positions,uvs,indices,colors};
}
export function pavingWidth(a,width,seed=0){
 // Broken margins only; the central combat corridor and its surface elevation stay intact.
 return width+(.045*Math.sin(a*2.7+seed)+.032*Math.sin(a*5.3-seed))*(width>1?1:0);
}
export function riverCrossings(lanes){
 return lanes.map(l=>{
  // Solve x=riverX(laneZ(l,x)); this matches the existing gameplay river coordinates.
  let x=0;for(let i=0;i<12;i++)x=riverX(laneZ(l,x));
  return {lane:l,x,z:laneZ(l,x)};
 });
}
export function reviewView(name){
 const views={blue:{x:-20,z:.5,zoom:15},red:{x:20,z:.5,zoom:15},mid:{x:0,z:0,zoom:17},north:{x:0,z:10,zoom:15},south:{x:0,z:-10,zoom:15},sanctuary:{x:0,z:5,zoom:15},jungle:{x:-10,z:-5,zoom:14},overview:{x:0,z:1,zoom:27}};
 return Object.hasOwn(views,name)?views[name]:null;
}
