// Original Mango visual vocabulary. Cosmetic only: simulation ranges, timing and damage are authoritative.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function mangoEffectProfile(slot,range=1.8){
 const r=clamp(Number.isFinite(range)?range:1.8,.6,4.5);
 switch(slot){
 case 0:return {kind:'slice',radius:r,arc:2.42,life:.36};
 case 1:return {kind:'guard',radius:1.05,arc:Math.PI*2,life:.44};
 case 2:return {kind:'rush',radius:r,arc:Math.PI*1.2,life:.40};
 case 3:return {kind:'harvest',radius:r,arc:Math.PI*2,life:.65};
 default:return {kind:'strike',radius:r,arc:2.15,life:.27};
 }
}
// Two-sided tapered ribbon, with vertex alpha fading to zero at ends.
// No allocation per animation frame; shape is generated once per impact.
export function mangoRibbon(radius,arc,width,segments=32,lift=.18){
 const positions=[],indices=[],colors=[];
 for(let i=0;i<=segments;i++){
 const t=i/segments,a=(t-.5)*arc,fade=Math.sin(Math.PI*t)**.7;
 for(let k=0;k<3;k++){
 const r=radius-width*(1-k/2)*(.16+.84*fade),y=.07+lift*Math.sin(Math.PI*t)+.07*(k/2);
 positions.push(Math.sin(a)*r,y,Math.cos(a)*r);
 colors.push(1,k===2?.91:k===1?.65:.35,k===2?.56:k===1?.13:.035,fade*(k===0?.04:k===1?.83:.98));
 }
 if(i){const n=i*3;for(let k=0;k<2;k++)indices.push(n-3+k,n+k,n-2+k,n-2+k,n+k,n+1+k);}
 }
 return {positions,indices,colors};
}
// Petal-shaped rays for the ultimate, read as a golden blossom at match zoom.
export function harvestPetals(radius,count=8){
 const positions=[],indices=[],colors=[];
 for(let k=0;k<count;k++){
 const a=k*Math.PI*2/count,base=positions.length/3;
 const point=(r,angle,y,alpha)=>{positions.push(Math.sin(a+angle)*r,y,Math.cos(a+angle)*r);colors.push(1,.65+.25*r/radius,.08+.3*r/radius,alpha);};
 point(radius*.18,0,.07,.08);point(radius*.58,-.23,.13,.7);point(radius,0,.40,.96);point(radius*.58,.23,.13,.7);point(radius*.57,0,.27,.95);
 indices.push(base,base+1,base+4,base+1,base+2,base+4,base+2,base+3,base+4,base+3,base,base+4);
 }
 return {positions,indices,colors};
}
export function createMangoFX(B,scene,quality,material,add){
 const segments=quality==='low'?18:quality==='ultra'?40:28;
 function mesh(name,data,x,y,z,facing,life,update){
 const m=new B.Mesh(name,scene),vd=new B.VertexData(),normals=[];B.VertexData.ComputeNormals(data.positions,data.indices,normals);Object.assign(vd,{...data,normals});vd.applyToMesh(m);m.hasVertexAlpha=true;m.material=material('#ffdb79',true);m.position.set(x,y,z);m.rotation.y=facing;m.isPickable=false;add(m,life,t=>update(m,t));return m;
 }
 function arc(x,y,z,facing,p,r,width,offset=0){return mesh('Mango '+p.kind+' ribbon',mangoRibbon(r,p.arc,width,segments),x,y+offset,z,facing,p.life,(m,t)=>{m.visibility=(1-t)**.8;m.scaling.setAll(.87+.16*t);m.rotation.y=facing+.32*t;});}
 function impact(slot,x,y,z,facing,range){
 const p=mangoEffectProfile(slot,range);
 if(p.kind==='harvest'){
 mesh('Mango Golden Harvest blossom',harvestPetals(p.radius),x,y+.12,z,facing,p.life,(m,t)=>{m.scaling.setAll(.48+.57*Math.sin(Math.min(1,t*2.1)*Math.PI/2));m.visibility=(1-t)**.6;m.rotation.y=facing+.26*t;});
 arc(x,y,z,facing,p,p.radius,.32,.18);
 }else if(p.kind==='guard'){arc(x,y,z,facing,p,p.radius,.14,.65);arc(x,y,z,facing,p,p.radius*.86,.12,1.08);}
 else if(p.kind==='rush'){arc(x,y,z,facing,p,p.radius,.36,.24);arc(x,y,z,facing+.3,p,p.radius*.78,.22,.48);}
 else {arc(x,y,z,facing,p,p.radius,.44,.34);if(quality!=='low')arc(x,y,z,facing-.14,p,p.radius*.91,.13,.43);}
 }
 return {impact};
}
