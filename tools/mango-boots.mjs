// Original armored riding boot cross-sections in native foot bind-frame units.
// Foot anatomy is replaced below a clipped ankle seam rather than buried inside
// overlapping meshes. The toe is articulated using the native toe joint.
const rows=[
 [-.034,.006,-.041,-.007],[-.029,.019,-.047,.006],[-.017,.026,-.048,.017],
 [.002,.027,-.045,.020],[.021,.027,-.041,.015],[.045,.029,-.043,.002],
 [.065,.034,-.048,-.008],[.085,.033,-.048,-.013],[.103,.025,-.047,-.020],
 [.116,.014,-.043,-.025],[.124,.0015,-.036,-.031]
];
export function bootSections(side=1,sides=28){
 if(![-1,1].includes(side)||!Number.isInteger(sides)||sides<12)throw Error('Invalid boot section parameters');
 return rows.map(([z,w,bottom,top])=>Array.from({length:sides+1},(_,k)=>{
 const a=(k%sides)/sides*Math.PI*2,s=Math.sin(a),x=side*.007*Math.max(0,Math.min(1,z/.085))+w*Math.cos(a);
 const y=(bottom+top)*.5+(top-bottom)*.5*(s<0?-Math.pow(-s,.32):Math.pow(s,.82));
 return [x,y,z];
 }));
}
export function bootToeBlend(z){const t=Math.max(0,Math.min(1,(z-.050)/.049));return t*t*(3-2*t);}
export function bootMaterial(row,k,sides=28){
 const a=(k+.5)/sides*Math.PI*2,s=Math.sin(a);
 if(s<-.76)return 'bronze';
 if(row>=7&&s>.04)return row===7?'edge':'gold';
 if(row===6&&s>.52)return 'edge';
 return 'dark';
}
