// Original convex jewelry profiles. A broad bezel encloses a polished inset
// instead of placing a flat faceted prism on top of armor.
export function cabochonProfile(w,h,depth){
 if(![w,h,depth].every(v=>Number.isFinite(v)&&v>0))throw Error('Invalid cabochon dimensions');
 return [[0,w*.97,h*.97],[depth*.12,w,h],[depth*.46,w*.89,h*.89],[depth*.76,w*.65,h*.65],[depth*.95,w*.33,h*.33],[depth,w*.002,h*.002]];
}
export function pauldronProfile(size=1){
 if(!Number.isFinite(size)||size<.5||size>1.2)throw Error('Invalid pauldron scale');
 return [[-.039,.004,.004],[-.035,.024,.023],[-.025,.041,.039],[-.012,.053,.050],[.009,.060,.055],[.029,.057,.052],[.050,.047,.044],[.065,.036,.034],[.072,.032,.031]].map(([y,a,b])=>[y,a*size,b*size]);
}
