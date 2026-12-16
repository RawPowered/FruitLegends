// Authored background composition. Every solid prop stays outside authoritative movement bounds.
// Uses only the existing required Caldera asset kit; no new downloads or runtime geometry blockers.
import {MAP} from './map-layout.js';
export function calderaComposition(mode='team',quality='high'){
 const sites=[];
 const add=(key,x,z,height,angle=0,y=0,faction=null)=>sites.push({key,x,z,height,angle,y,faction});
 for(const side of [-1,1]){
  // Faction gateways frame the playable approach, without blocking it.
  const yaw=side*Math.PI/2;
  add('arch',side*25.6,.5,5.2,yaw);
  for(const z of [-3.8,4.8]){
   add('pillar',side*25.1,z,4.15,yaw);
   add('crystalCluster',side*25.6,z,1.65,yaw,3.85,side===-1?0:1);
   add('cliff',side*27.8,z,4.7,yaw,-1.4);
  }
  for(const z of [-8.7,9.7]){
   add('cliff',side*26.4,z,6.1,yaw,-1.3);
   add('pillar',side*24.9,z,2.8,yaw);
   add('crystal',side*25.2,z,1.05,yaw,2.65,side===-1?0:1);
  }
  // Layered, asymmetric volcanic silhouettes beyond the far edge.
  for(const [i,x] of [-23,-16,-9,-2,5,12,19,26].entries()){
   if(mode!=='duel'&&Math.abs(x)<4)continue;
   const h=4.2+((i*7+(side===1?3:0))%5)*.72;
   add('cliff',x,side*(21.4+(i%3)*1.3),h,i*1.37,-1.1);
   if(quality!=='low')add('cliff',x+1.7,side*(25.2+(i%2)*1.8),h+2.7,i*2.1,-1.3);
  }
 }
 // All anchors must be outside the playable rectangle; geometry is decorative only.
 if(sites.some(p=>Math.abs(p.x)<=MAP.limitX&&Math.abs(p.z)<=MAP.limitZ))throw Error('Caldera composition enters playable bounds');
 return sites;
}
