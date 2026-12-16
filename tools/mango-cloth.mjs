// Lightweight authored cloth modes, in normalized character coordinates.
// Pelvis-rooted outer silk hangs in rounded folds; inner tabards follow the thighs.
// This is a deterministic baked deformation model, not a collision solver.
const sat=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=sat(x);return x*x*(3-2*x);};
export function silkPoint(sign,t,u){
 const w=.064*Math.sin(Math.PI*(.23+.71*t))+.007,fold=Math.sin(Math.PI*t)**.8;
 return [sign*(.075+.048*t+.026*Math.sin(Math.PI*t))+u*w,.046-.414*t+.018*u*u*t-.006*fold*Math.sin(u*4),-.058-.018*t-.067*fold-.018*fold*Math.cos(u*2.6*Math.PI+.8*t)];
}
export function clothWeights(y,inner=false){
 const t=smooth((-y-.012)/.14);
 return inner?.30+.70*t:.12+.48*t;
}
export function fabricDelta(x,y,z,part,mode){
 const t=smooth((-y-.005)/.36),side=Math.sign(x)||1,inner=part==='tabard',k=inner?.22:1;
 if(mode==='twist')return [k*.033*t*t*side*Math.cos(y*9),k*.007*t*t,k*.022*t*t*Math.sin(x*18+y*8)];
 return [k*.014*t*t*side,k*.012*t*t,k*.045*t*t*(.82+.18*Math.cos(x*20))];
}
// Transform the base normal by the cofactor of the deformation Jacobian.
// Normal and position targets therefore follow the same moving surface.
export function warpedNormal(p,n,warp,eps=1e-4){
 const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const cols=[0,1,2].map(k=>{const a=p.slice(),b=p.slice();a[k]+=eps;b[k]-=eps;return sub(warp(a),warp(b)).map(v=>v/(2*eps));});
 const [a,b,c]=cols,q=[cross(b,c),cross(c,a),cross(a,b)].reduce((o,v,i)=>o.map((x,k)=>x+v[k]*n[i]),[0,0,0]),l=Math.hypot(...q);
 return l>1e-10?q.map(v=>v/l):n.slice();
}
