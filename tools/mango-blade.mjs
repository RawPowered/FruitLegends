// Curved saber cross sections, generated in blade-local coordinates.
const smooth=t=>t*t*(3-2*t);
export function bladeProfile(t){
 t=Math.max(0,Math.min(1,t));const y=.066+.49*t-.038*t*t,x=.012*t+.255*t*t*t;
 const w=.022+(t<.34?.039*smooth(t/.34):.039*(1-smooth((t-.34)/.66)))-.021*smooth(t);
 return {x,y,w:Math.max(.0004,w),dy:.49-.076*t,dx:.012+.765*t*t};
}
export function bladeSections(n=28){
 return Array.from({length:n+1},(_,i)=>{const t=i/n,{x,y,w,dx,dy}=bladeProfile(t),l=Math.hypot(dx,dy),a=dy/l,b=-dx/l,thickness=.010*(1-.82*t);
 return [-1,-.76,-.36,0,.36,.76,1].map(k=>[x+a*k*w,y+b*k*w,thickness*(1-Math.abs(k)**1.3)]);});
}
