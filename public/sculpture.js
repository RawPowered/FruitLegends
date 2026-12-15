// Original smooth parametric sculpture library. Geometry is built once per visual archetype;
// instances share immutable buffers. All dimensions are in match-world units.
const TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const ART_REVISION='fruit-fable-v5';
export const ART_QUALITY=Object.freeze({low:12,high:20,ultra:28});
const mix=(a,b,t)=>a+(b-a)*t;
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const color=(a,b,t)=>rgb(a).map((v,i)=>mix(v,rgb(b)[i],clamp(t,0,1)));
const vec=(x,y,z)=>[x,y,z],sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l);};
export function profileSample(profile,t){const j=clamp(Math.floor(t*(profile.length-1)),0,profile.length-2),v=clamp(t*(profile.length-1)-j,0,1);return profile[j].map((x,k)=>{const a=profile[Math.max(0,j-1)][k],b=x,c=profile[j+1][k],d=profile[Math.min(profile.length-1,j+2)][k];return .5*((2*b)+(-a+c)*v+(2*a-5*b+4*c-d)*v*v+(-a+3*b-3*c+d)*v*v*v);});}
const FRUIT={
 mango:[[0,.035,0],[.11,.35,-.04],[.31,.52,-.06],[.60,.55,0],[.88,.40,.09],[1.06,.23,.13],[1.12,.018,.13]],
 pear:[[0,.025,0],[.10,.40,0],[.30,.59,0],[.55,.60,0],[.79,.42,.01],[1.04,.26,.02],[1.29,.19,.03],[1.39,.015,.02]],
 grape:[[0,.02,0],[.12,.28,0],[.34,.43,0],[.60,.43,0],[.84,.30,0],[.95,.01,0]],
 strawberry:[[0,.015,0],[.13,.20,0],[.37,.37,0],[.63,.48,0],[.85,.42,0],[.94,.015,0]],
 blueberry:[[0,.01,0],[.10,.32,0],[.25,.49,0],[.51,.50,0],[.74,.34,0],[.79,.02,0]],
 cherry:[[0,.02,0],[.12,.31,0],[.37,.45,0],[.62,.39,0],[.78,.025,0]]
};
export const PALETTES=Object.freeze({mango:['#f3a329','#ffdb53','#e75c38'],pear:['#a8b545','#e0df7a','#a9ba49'],grape:['#65942d','#bedf69','#46742a'],strawberry:['#b92549','#fb8582','#e13e5e'],blueberry:['#38477e','#99add9','#5b6db2'],cherry:['#9e193c','#ef6872','#cf2449'],dragon:['#b92260','#f17b9d','#e44582']});
const palette=(kind,t,a)=>{const p=PALETTES[kind];return color(t<.65?p[0]:p[1],t<.65?p[1]:p[2],t<.65?t/.65:(t-.65)/.35).map((v,i)=>clamp(v*(.92+.08*Math.cos(a+.4))+(i===0&&kind==='mango'?.035*Math.sin(a):0),0,1));};
export function sculptFruit(kind,segments=20){
 const profile=FRUIT[kind]||FRUIT.grape,rows=Math.max(12,segments),p=[],ix=[],c=[];
 for(let j=0;j<=rows;j++){const t=j/rows,[y,r,shift]=profileSample(profile,t);for(let i=0;i<=segments;i++){const a=i/segments*TAU,shape=kind==='mango'?1+.10*Math.sin(a)*Math.sin(t*Math.PI):kind==='cherry'?1+.05*Math.cos(a*2):1;
 p.push(Math.sin(a)*Math.max(.002,r)*shape+shift,y,Math.cos(a)*Math.max(.002,r)*.84);c.push(...palette(kind,t,a),1);
 if(j&&i){const k=j*(segments+1)+i;ix.push(k-segments-2,k-1,k-segments-1,k-segments-1,k-1,k);}}}
 return {p,ix,c};
}
function ellipsoid(n=16){const p=[],ix=[];for(let j=0;j<=n;j++){const t=j/n*Math.PI,r=Math.max(.0001,Math.sin(t))*.5,y=-.5*Math.cos(t);for(let i=0;i<=n;i++){const a=i/n*TAU;p.push(Math.sin(a)*r,y,Math.cos(a)*r);if(i&&j){const k=j*(n+1)+i;ix.push(k-n-2,k-1,k-n-1,k-n-1,k-1,k);}}}return {p,ix};}
export function sweep(points,radii,n=10){const p=[],ix=[];for(let j=0;j<points.length;j++){const t=norm(sub(points[Math.min(j+1,points.length-1)],points[Math.max(0,j-1)])),ref=Math.abs(t[1])>.95?[0,0,1]:[0,1,0],a=norm(cross(t,ref)),b=norm(cross(t,a));for(let i=0;i<=n;i++){const q=i/n*TAU,r=radii[j],v=points[j].map((x,k)=>x+r*(a[k]*Math.cos(q)+b[k]*Math.sin(q)));p.push(...v);if(i&&j){const k=j*(n+1)+i;ix.push(k-n-2,k-n-1,k-1,k-n-1,k,k-1);}}}return {p,ix};}
function leafShape(length,width,bend,n=12){const p=[],ix=[];for(let j=0;j<=n;j++){const t=j/n,w=Math.sin(Math.PI*t)*width;for(const side of [-1,0,1])p.push(w*side,length*t,bend*t*t+(1-Math.abs(side))*w*.30);if(j){const k=j*3;for(let i=0;i<2;i++)ix.push(k-3+i,k+i,k-2+i,k-2+i,k+i,k+1+i);}}return {p,ix};}
function beveled(outline,thickness,bevel=.13){const p=[],ix=[],n=outline.length,center=outline.reduce((a,v)=>[a[0]+v[0]/n,a[1]+v[1]/n],[0,0]);for(const [z,scale] of [[-thickness*.5,1-bevel],[-thickness*.25,1],[thickness*.25,1],[thickness*.5,1-bevel]])for(const v of outline)p.push(mix(center[0],v[0],scale),mix(center[1],v[1],scale),z);for(let j=1;j<4;j++)for(let i=0;i<n;i++){const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n,c=j*n+i,d=j*n+(i+1)%n;ix.push(a,c,b,b,c,d);}const f=p.length/3;p.push(...center,-thickness*.5,...center,thickness*.5);for(let i=0;i<n;i++){ix.push(f,(i+1)%n,i,f+1,3*n+i,3*n+(i+1)%n);}return {p,ix};}
const MATERIALS=Object.freeze({
 fruit:['#ffffff',0,.44],sunGold:['#ffcb56',.38,.38],sunCore:['#ffe496',.12,.32],jade:['#447a60',.15,.47],rind:['#c99b55',0,.63],plum:['#512e78',.12,.51],amethyst:['#c09af8',.1,.33],rose:['#e84f79',.15,.40],petal:['#ffb2ab',0,.48],creamBlade:['#ffedbd',.30,.38],troop:['#ffffff',.12,.62],brass:['#d9a850',.65,.34],steel:['#a9bac2',.65,.31],darksteel:['#4d6270',.48,.48],leather:['#795035',0,.78],wood:['#98673e',0,.78],leaf:['#498f45',0,.53],leafTip:['#9dce67',0,.54],ivory:['#f6e3ad',0,.62],white:['#fff8df',0,.43],eye:['#171f25',0,.19],iris:['#b4783d',0,.26],raisin:['#633855',0,.61],cloth:['#31576a',0,.74],redcloth:['#ad3f47',0,.72],neutralcloth:['#76518a',0,.72],amber:['#f0ad3d',0,.42],pulp:['#f8df92',0,.62],berry:['#a64e6d',0,.46],dragonWing:['#ffffff',0,.56],dragonBelly:['#f5e8d9',0,.65],dragonSkin:['#d72b73',0,.43],dragonCrest:['#a9d25d',0,.52],dragonSpine:['#f4578c',0,.44],dragonMouth:['#401b38',0,.76],dragonEye:['#ffc858',0,.30],dragonSeed:['#643851',0,.68],seed:['#eac77d',0,.66],glow:['#b5f479',0,.35]
});
export function archetype(u){if(u.kind==='boss')return 'dragon';if(u.siege||u.name==='Cherry')return 'cherry';if(u.kind==='summon')return 'scout';if(u.kind==='wild')return (u.fruit||'grape')+(u.leader?'-warden':'-sprout');if(u.kind==='minion')return u.ranged?'caster':'soldier';return String(u.name||'Mango').toLowerCase();}
function rotate(v,r){let [x,y,z]=v;const [a,b,c]=r||[0,0,0];[y,z]=[y*Math.cos(a)-z*Math.sin(a),y*Math.sin(a)+z*Math.cos(a)];[x,z]=[x*Math.cos(b)+z*Math.sin(b),-x*Math.sin(b)+z*Math.cos(b)];[x,y]=[x*Math.cos(c)-y*Math.sin(c),x*Math.sin(c)+y*Math.cos(c)];return [x,y,z];}
export function buildSculpture(kind,quality='high',team=0){
 const n=ART_QUALITY[quality]||20,small=kind==='soldier'||kind==='caster'||kind==='scout'||kind.endsWith('-sprout'),detail=small?Math.max(8,Math.floor(n*.45)):n,groups=new Map(),joints={},cloth=team===2?'neutralcloth':team?'redcloth':'cloth',sphere=ellipsoid(detail),simple=ellipsoid(Math.max(small?5:8,Math.floor(detail*.6)));
 const joint=(name,x=0,y=0,z=0,parent='rig')=>{joints[name]={parent,at:[x,y,z]};return name;};joint('body');const put=(j,m,shape,at=[0,0,0],scale=[1,1,1],rot=[0,0,0])=>{const key=j+'|'+m;if(!groups.has(key))groups.set(key,{joint:j,material:m,p:[],ix:[],c:[]});const g=groups.get(key),o=g.p.length/3;for(let i=0;i<shape.p.length;i+=3){const v=rotate(shape.p.slice(i,i+3).map((x,k)=>x*scale[k]),rot);g.p.push(...v.map((x,k)=>x+at[k]));g.c.push(...(shape.c?shape.c.slice(i/3*4,i/3*4+4):[1,1,1,1]));}g.ix.push(...shape.ix.map(i=>i+o));};
 const orb=(j,m,x,y,z,sx,sy,sz,rot=[0,0,0],fine=false)=>put(j,m,fine?sphere:simple,[x,y,z],[sx,sy,sz],rot);
 const tube=(j,m,pts,r,seg=8)=>put(j,m,sweep(pts,Array.isArray(r)?r:pts.map(()=>r),seg));
 const leaf=(j,x,y,z,a,l,w,b=.14,tilt=.55)=>{put(j,'leaf',leafShape(l,w,b),[x,y,z],[1,1,1],[tilt,a,0]);const v=rotate([0,l*.88,b*.78],[tilt,a,0]);tube(j,'leafTip',[[x,y,z],[x+v[0]*.5,y+v[1]*.5,z+v[2]*.5],[x+v[0],y+v[1],z+v[2]]],[.015,.012,.004],6);};
 const fruit=(j,k,x,y,z,sx,sy,sz)=>put(j,'fruit',sculptFruit(k,detail),[x,y,z],[sx,sy,sz]);
 const badge=(j,x,y,z,s)=>{orb(j,'brass',x,y,z,s,s,.065);orb(j,cloth,x,y,z+.035,s*.66,s*.66,.035);};
 function face(j,y,z,w,mood=1){for(const sign of [-1,1]){const x=sign*w*.25,tilt=sign*.11*mood;
 // Inset warm rim, ivory eye, large coherent dark pupil and one catchlight. Keep cheeks on the fruit.
 orb(j,'leather',x,y,z-.018,w*.37,w*.30,w*.13,[0,sign*.18,tilt]);
 orb(j,'white',x,y,z+.018,w*.32,w*.26,w*.11,[0,sign*.18,tilt]);
 orb(j,'eye',x-sign*w*.017,y+.004,z+.067,w*.20,w*.23,w*.075,[0,sign*.18,tilt]);
 orb(j,'white',x-.028,y+.038,z+.105,w*.075,w*.080,w*.027);
 if(!small)tube(j,'leather',[[x-sign*w*.13,y+w*.17,z+.015],[x,y+w*.20,z+.035],[x+sign*w*.14,y+w*.19,z+.010]],[.016,.025,.012],8);
 }tube(j,'leather',[[-w*.10,y-w*.20,z+.014],[0,y-w*.23,z+.04],[w*.10,y-w*.19,z+.014]],[.011,.016,.009],8);}
 function sword(j,style='sun'){const wide=style==='thorn'?.085:.145,outline=[[-wide,.10],[-wide*.76,.76],[-wide*.36,1.05],[.06,1.20],[wide,.90],[wide,.13],[0,.04]];put(j,'steel',beveled(outline,.10,.24));put(j,'brass',beveled([[-.028,.16],[-.023,.86],[.045,1.10],[.025,.19]],.026),[0,0,.065]);orb(j,'brass',0,.09,0,.42,.095,.18);tube(j,'leather',[[0,-.28,0],[0,.08,0]],.065);orb(j,'amber',0,-.29,0,.16,.17,.15);}
 function shield(j,heavy=false){const outline=heavy?[[-.38,.47],[.38,.47],[.47,.13],[.38,-.35],[0,-.62],[-.38,-.35],[-.47,.13]]:[[-.35,.35],[0,.45],[.35,.35],[.33,-.24],[0,-.48],[-.33,-.24]];put(j,'brass',beveled(outline,.16,.09));put(j,cloth,beveled(outline.map(v=>v.map(x=>x*.83)),.08,.12),[0,0,.087]);put(j,'leafTip',leafShape(.48,.12,.03),[0,-.24,.15]);for(const [x,y] of outline)orb(j,'ivory',x*.88,y*.88,.14,.06,.06,.04);}
 if(kind==='dragon'){
 // Quadrupedal boss; head, neck and chest have a single directional silhouette.
 // Longitudinal loft uses smooth elliptical sections, not stacked facial spheres.
 function loft(sections,steps=detail){
 const p=[],ix=[],c=[],rows=Math.max(12,steps),tint=['#ac235e','#f65f9d'];
 for(let j=0;j<=rows;j++){const t=j/rows,[z,y,rx,ry]=profileSample(sections,t);for(let i=0;i<=steps;i++){const a=i/steps*TAU,shade=.18+.70*(.5+.5*Math.cos(a));p.push(Math.sin(a)*Math.max(.004,rx),y+Math.cos(a)*Math.max(.004,ry),z);c.push(...color(tint[0],tint[1],shade),1);if(i&&j){const k=j*(steps+1)+i;ix.push(k-steps-2,k-1,k-steps-1,k-steps-1,k-1,k);}}}return {p,ix,c};
 }
 const uncolored=({p,ix})=>({p,ix});
 const b=joint('dragonTorso',0,.80,-.12,'body');
 put(b,'fruit',loft([[-1.04,.02,.02,.02],[-.81,.01,.46,.38],[-.36,.07,.64,.50],[.12,.12,.66,.56],[.55,.19,.50,.49],[.81,.22,.26,.29],[.91,.24,.02,.02]]));
 // Pale seeded pitaya belly, kept on the underside instead of a white bib.
 orb(b,'dragonBelly',0,-.15,.14,.88,.59,1.62,[.08,0,0],true);
 for(let i=0;i<28;i++){const a=i*2.399,z=-.61+(i%9)*.17,side=Math.sin(a)*.36;orb(b,'dragonSeed',side,-.39+.10*Math.abs(side)/.36,z,.039,.022,.056,[0,a,0]);}
 const neck=joint('neck',0,.25,.55,b);
 put(neck,'fruit',loft([[-.10,0,.32,.30],[.15,.20,.35,.32],[.37,.43,.31,.29],[.55,.55,.26,.25],[.72,.58,.20,.19]]));
 orb(neck,'dragonBelly',0,.11,.36,.45,.38,.72,[-.42,0,0],true);
 const head=joint('head',0,.59,.60,neck);
 put(head,'fruit',loft([[-.40,.04,.025,.03],[-.29,.07,.32,.30],[-.05,.08,.43,.33],[.20,.025,.36,.26],[.47,-.02,.30,.18],[.68,-.04,.28,.14],[.79,-.045,.08,.05],[.81,-.04,.015,.015]]));
 // Narrow predatory eyes on the sides, shaded by a sculpted brow, no white eyeballs.
 for(const sign of [-1,1]){
 const eye=joint('dragonEye'+sign,sign*.334,.115,.18,head);
 orb(eye,'dragonMouth',0,0,0,.25,.14,.19,[0,sign*.53,sign*.22]);
 orb(eye,'dragonEye',sign*.035,.005,.052,.17,.095,.10,[0,sign*.53,sign*.22]);
 orb(eye,'eye',sign*.063,.006,.075,.041,.084,.036,[0,sign*.53,sign*.10]);
 orb(eye,'ivory',sign*.069,.034,.086,.025,.022,.018);
 tube(head,'dragonSpine',[[sign*.18,.235,.36],[sign*.34,.263,.16],[sign*.40,.213,-.035]],[.045,.073,.045],12);
 orb(head,'dragonMouth',sign*.18,.038,.662,.078,.04,.065,[0,sign*.30,0]);
 // Swept green-tipped horns and cheek frills establish the dragonfruit silhouette.
 tube(head,'dragonCrest',[[sign*.26,.24,-.18],[sign*.39,.43,-.32],[sign*.46,.61,-.54],[sign*.42,.64,-.72]],[.15,.12,.062,.004],12);
 tube(head,'ivory',[[sign*.39,.43,-.32],[sign*.46,.61,-.54],[sign*.42,.64,-.72]],[.084,.058,.003],10);
 for(let i=0;i<3;i++){const z=-.18-i*.10;put(head,'dragonCrest',leafShape(.33-i*.04,.115,.13,10),[sign*.34,.04+i*.065,z],[1,1,1],[.84,sign*1.30,-sign*.65]);}
 }
 // Closed, tapered lower jaw; dark seam is visible only at the mouth edge.
 const jaw=joint('jaw',0,-.135,.04,head);
 put(jaw,'dragonMouth',uncolored(loft([[-.08,-.005,.25,.045],[.19,-.01,.31,.049],[.48,-.01,.27,.044],[.70,.005,.10,.018],[.73,.008,.015,.008]])));
 put(jaw,'dragonBelly',uncolored(loft([[-.12,-.055,.10,.035],[.04,-.076,.30,.10],[.27,-.071,.29,.092],[.52,-.052,.24,.066],[.71,-.024,.07,.021],[.73,-.020,.012,.008]])));
 for(const sign of [-1,1])for(let k=0;k<3;k++){const z=.24+k*.135; tube(jaw,'ivory',[[sign*(.27-k*.027),-.016,z],[sign*(.26-k*.027),.055,z]],[.034,.004],7);}
 // Botanical layered scales run from crown through the back and along the tail.
 for(let i=0;i<6;i++){const z=.58-i*.27;put(b,'dragonSpine',leafShape(.39-i*.025,.14,.20),[0,.55,z],[1,1,1],[-.67,Math.PI,0]);for(const sign of [-1,1])put(b,'dragonCrest',leafShape(.31,.105,.13),[sign*.42,.36,z],[1,1,1],[-.45,sign*1.45,-sign*.64]);}
 for(let i=0;i<3;i++)put(neck,'dragonSpine',leafShape(.25,.10,.11),[0,.35+i*.15,.01+i*.13],[1,1,1],[-.5,Math.PI,0]);
 for(let i=0;i<3;i++)put(head,'dragonCrest',leafShape(.30-i*.04,.11,.12),[0,.34,-.08-i*.10],[1,1,1],[-.55,Math.PI,0]);
 let prev=b;for(let i=0;i<6;i++){const j=joint('tail'+i,0,i===0?-.01:-.025,i===0?-.83:-.40,prev),w=.73-i*.105;orb(j,'dragonSkin',0,0,-.18,w,w*.84,.59,[0,0,0],true);orb(j,'dragonBelly',0,-w*.24,-.18,w*.70,w*.40,.47);put(j,'dragonCrest',leafShape(.27-i*.025,.10-i*.009,.11),[0,w*.38,-.13],[1,1,1],[-.5,Math.PI,0]);prev=j;}put(prev,'dragonSpine',leafShape(.43,.145,.16),[0,0,-.36],[1,1,1],[-1.08,Math.PI,0]);
 for(const sign of [-1,1]){
 for(let i=0;i<2;i++){
 const j=joint('dragonLeg'+sign+i,sign*(i?.49:.44),-.10,i?-.54:.52,b);
 orb(j,'dragonSkin',sign*.06,-.15,0,i?.54:.43,.58,.49,[.28,0,sign*.26],true);
 tube(j,'dragonSkin',[[sign*.05,-.16,0],[sign*.16,-.35,-.075],[sign*.19,-.54,.09]],[.19,.155,.11],12);
 orb(j,'dragonSkin',sign*.19,-.55,.20,.35,.19,.45,[0,sign*.13,0]);
 for(let k=0;k<3;k++)tube(j,'ivory',[[sign*.19+(k-1)*.107,-.55,.33],[sign*.19+(k-1)*.107,-.59,.49]],[.047,.004],8);
 put(j,'dragonCrest',leafShape(.22,.09,.06),[sign*.10,-.13,-.04],[1,1,1],[-.4,sign*1.55,0]);
 }
 const wing=joint('wing'+sign,sign*.48,.46,.10,b);
 // Curved membrane patches with scalloped trailing edge; no paper-flat triangular fins.
 const fingers=[[sign*.52,.58,.15],[sign*1.16,1.05,.04],[sign*2.02,.91,-.28],[sign*1.90,.20,-.65],[sign*1.42,-.12,-1.05],[sign*.80,-.16,-1.03],[sign*.26,-.14,-.67]];
 const root=[0,0,0],wrist=fingers[0];
 tube(wing,'dragonSkin',[root,[sign*.25,.37,.08],wrist,fingers[1]],[.16,.135,.09,.049],12);
 for(let i=0;i<fingers.length-1;i++){
 const A=fingers[i],D=fingers[i+1],p=[],ix=[],c=[],N=8;
 for(let r=0;r<=N;r++){const t=r/N;for(let k=0;k<=N;k++){const u=k/N,edge=A.map((v,j)=>mix(v,D[j],u)),scallop=Math.sin(Math.PI*u)*.17;edge[1]+=scallop;edge[2]+=scallop*.45;const arch=.19*Math.sin(Math.PI*t)*Math.sin(Math.PI*u);p.push(edge[0]*t,edge[1]*t+arch,edge[2]*t);c.push(...color('#9d2e6a','#ffd0cd',.25+.65*Math.sin(Math.PI*t)*Math.sin(Math.PI*u)),1);if(r&&k){const id=r*(N+1)+k;ix.push(id-N-2,id-1,id-N-1,id-N-1,id-1,id);}}}
 put(wing,'dragonWing',{p,ix,c:c.map((v,i)=>i%4===3?v:Math.pow(v,2.2))});
 tube(wing,'dragonSpine',[root,A.map((v,j)=>v*.53+(j===1?.10:0)),A],[.075,.048,.014],9);
 }
 tube(wing,'dragonCrest',[wrist,fingers[1],fingers[2]],[.084,.060,.010],10);
 put(wing,'dragonCrest',leafShape(.34,.11,.12),[sign*1.10,.88,-.07],[1,1,1],[.63,sign*1.25,sign*.22]);
 }
 }else if(kind==='cherry'){
 const hull=joint('hull',0,.38,0,'body'),pilot=joint('head',0,.73,-.17,hull);orb(hull,'sunGold',0,0,0,1.43,.58,1.78,[0,0,0],true);for(const sign of [-1,1])tube(hull,'sunGold',[[sign*.61,.03,-.95],[sign*.68,.21,-.66],[sign*.73,.25,0],[sign*.62,.21,.65],[sign*.33,.34,1.02]],[.11,.18,.22,.19,.035],14);orb(hull,'pulp',0,.18,.03,1.29,.28,1.56);for(const sign of [-1,1]){orb(hull,'leather',sign*.66,-.10,0,.29,.61,1.67);for(let i=0;i<4;i++){const wheel=joint('wheel'+sign+i,sign*.79,-.10,-.58+i*.38,hull);orb(wheel,'pulp',0,0,0,.17,.42,.42);orb(wheel,'brass',sign*.08,0,0,.11,.18,.18);for(let k=0;k<5;k++){const a=k*TAU/5;orb(wheel,'wood',sign*.094,Math.sin(a)*.12,Math.cos(a)*.12,.035,.055,.055);}}for(let i=0;i<8;i++)for(const y of [-.35,.15])orb(hull,'wood',sign*.66,y,-.64+i*.18,.30,.06,.12);tube(hull,'brass',[[sign*.51,.12,-.74],[sign*.69,.27,-.36],[sign*.70,.27,.42],[sign*.49,.10,.80]],[.064,.062,.062,.045]);}
 fruit(pilot,'cherry',0,-.24,0,1,1,1);face(pilot,.19,.38,.64);tube(pilot,'wood',[[0,.50,0],[.05,.72,-.03],[.25,.80,-.10]],[.05,.045,.022]);leaf(pilot,.22,.77,-.09,.7,.37,.12,.10,.95);for(const sign of [-1,1]){orb(pilot,'brass',sign*.19,.36,.31,.29,.20,.12);orb(pilot,'darksteel',sign*.19,.36,.38,.20,.12,.06);}
 const w=joint('weapon',0,.34,.49,hull);tube(w,'rose',[[0,0,0],[0,.01,.35],[0,.03,.82]],[.20,.16,.15],16);tube(w,'sunGold',[[0,.01,.22],[0,.02,.30]],[.21,.21],16);tube(w,'brass',[[0,.03,.73],[0,.03,.86]],[.185,.185],16);orb(w,'eye',0,.03,.865,.23,.23,.028);badge(hull,0,.07,.87,.28);
 }else if(['mango','pear','grape','strawberry'].includes(kind)){
 // Four independently designed silhouettes. Fruit is the entire body, not a head on a soldier.
 const pear=kind==='pear',mango=kind==='mango',grape=kind==='grape',straw=kind==='strawberry',bodyY=pear?.31:.40,head=joint('head',0,bodyY,0,'body'),sx=pear?1.53:mango?1.26:grape?1.32:1.24,sy=pear?1.19:mango?1.32:grape?1.30:1.32,sz=pear?1.40:1.18;
 fruit(head,kind,0,0,0,sx,sy,sz);
 // Conforming facial patches follow the actual fruit surface, instead of protruding eyeballs.
 function surface(x,y){const h=y/sy,profile=FRUIT[kind];let lo=0,hi=1;for(let i=0;i<18;i++){const t=(lo+hi)/2;if(profileSample(profile,t)[0]<h)lo=t;else hi=t;}const [,r,shift]=profileSample(profile,(lo+hi)/2),q=(x/sx-shift)/Math.max(.002,r);const angle=Math.asin(clamp(q,-.995,.995)),shape=mango?1+.10*Math.sin(angle)*Math.sin((lo+hi)/2*Math.PI):1;return Math.sqrt(Math.max(0,1-(q/shape)**2))*r*.84*sz;}
 function patch(j,m,x,y,rx,ry,angle,offset=.014){const p=[],ix=[],N=24;for(let r=0;r<=3;r++)for(let i=0;i<=N;i++){const a=i/N*TAU,dx=Math.cos(a)*rx*r/3,dy=Math.sin(a)*ry*r/3,X=x+dx*Math.cos(angle)-dy*Math.sin(angle),Y=y+dx*Math.sin(angle)+dy*Math.cos(angle);p.push(X,Y,surface(X,Y)+offset);if(r&&i){const k=r*(N+1)+i;ix.push(k-N-2,k-1,k-N-1,k-N-1,k-1,k);}}put(j,m,{p,ix});}
 const eyeY=pear?.87:mango?.91:grape?.72:.77,eyeX=pear?.28:.245,eyeW=pear?.132:.143,eyeH=pear?.102:.125;
 for(const sign of [-1,1]){const x=sign*eyeX,tilt=sign*.16;patch(head,'eye',x,eyeY,eyeW+.025,eyeH+.019,tilt,.012);patch(head,'white',x,eyeY-.006,eyeW,eyeH,tilt,.021);patch(head,grape?'plum':'eye',x-sign*.012,eyeY-.006,eyeW*.65,eyeH*.88,tilt,.029);patch(head,'eye',x-sign*.012,eyeY-.005,eyeW*.40,eyeH*.63,tilt,.035);patch(head,'white',x-.036,eyeY+.039,.026,.027,0,.041);
 const points=[[-.105,.0],[0,.033],[.105,.012]].map(([dx,dy])=>{const X=x+dx,Y=eyeY+eyeH+.044+dy-sign*dx*.18;return [X,Y,surface(X,Y)+.021];});tube(head,'eye',points,[.014,.024,.012],8);}
 const mouthY=eyeY-.24;const mouth=[[-.09,.023],[0,-.009],[.09,.025]].map(([x,dy])=>[x,mouthY+dy,surface(x,mouthY+dy)+.02]);tube(head,'leather',mouth,[.012,.018,.010],8);
 const top=FRUIT[kind].at(-1)[0]*sy,shift=FRUIT[kind].at(-1)[2]*sx;
 tube(head,'wood',[[shift,top-.04,0],[shift+.035,top+.12,-.03],[shift+.13,top+.19,-.08]],[.066,.054,.022],10);
 if(mango){leaf(head,shift+.05,top+.12,-.02,1.25,.58,.19,.16,.94);leaf(head,shift,top+.07,0,-1.1,.37,.12,.10,.85);}
 else if(pear){leaf(head,.08,top+.13,0,-1.25,.55,.17,.12,1.02);}
 else for(let i=0;i<5;i++)leaf(head,0,top-.04,0,i*TAU/5,.34,.115,.11,1.13);
 if(straw||pear)for(let i=0;i<30;i++){const t=.15+(i%9)*.075,a=i*2.399,[y,r,shift]=profileSample(FRUIT[kind],t),x=(Math.sin(a)*r+shift)*sx,Y=y*sy;if(Math.cos(a)>.68&&Y>mouthY-.12&&Y<eyeY+.22)continue;orb(head,straw?'seed':'rind',x,Y,Math.cos(a)*r*.84*sz,straw?.036:.025,straw?.065:.033,.022,[0,a,0]);}
 // A fitted sash/armor skirt emphasizes the whole fruit shape. Every hero has a different equipment language.
 const torso=joint('torso',0,.42,0,'body'),cape=joint('cape',0,.63,-.30,torso);
 const waist=pear?.80:mango?.58:.51,waistZ=pear?.45:.37;
 const belt=[];for(let i=0;i<=24;i++){const a=i*TAU/24;belt.push([Math.sin(a)*waist,.04+Math.cos(a)*.04,Math.cos(a)*waistZ]);}tube(torso,pear?'rind':grape?'plum':'leather',belt,pear?.09:.055,10);
 if(mango){for(let i=0;i<5;i++){const a=(i-2)*.39;put(torso,'sunGold',beveled([[-.15,.14],[.15,.14],[.13,-.16],[0,-.25],[-.13,-.16]],.075),[Math.sin(a)*.57,.10,Math.cos(a)*.43],[1,1,1],[0,a,0]);}orb(torso,'sunCore',0,.13,.48,.20,.20,.09);}
 if(pear){for(const sign of [-1,1]){put(torso,'rind',beveled([[-.28,.17],[.22,.25],[.31,-.08],[.10,-.26],[-.26,-.16]],.12),[sign*.36,.04,.44],[1.1,1.1,1],[0,sign*.45,0]);orb(torso,'brass',sign*.36,.08,.53,.13,.13,.06);}}
 if(grape){for(let i=0;i<6;i++){const a=(i-2.5)*.45;orb(torso,'raisin',Math.sin(a)*.52,.04,Math.cos(a)*.40,.27,.36,.19,[0,a,.2]);}orb(torso,'amethyst',0,.18,.49,.21,.28,.11);}
 if(straw){for(let i=0;i<4;i++){const a=(i-1.5)*.50;put(torso,'rose',leafShape(.42,.14,.05),[Math.sin(a)*.48,-.20,Math.cos(a)*.36],[1,1,1],[.11,a,0]);}orb(torso,'sunGold',0,.08,.44,.19,.14,.10);}
 const cp=[],ci=[];for(let row=0;row<=12;row++)for(let col=0;col<=12;col++){const t=row/12,q=col/12;cp.push((q-.5)*((pear?.60:.72)+t*.55),-t*(grape?.86:straw?.48:.65),-.10-t*.28+.07*Math.cos(q*4*Math.PI)*Math.sin(t*Math.PI));if(row&&col){const a=row*13+col;ci.push(a-14,a-1,a-13,a-13,a-1,a);}}put(cape,cloth,{p:cp,ix:ci});
 // Short chunky limbs, visible fruit-colored arms, individually themed gauntlets and boots.
 for(const sign of [-1,1]){const arm=joint('arm'+sign,sign*(pear?.77:.59),pear?.92:.88,0,'body'),leg=joint('leg'+sign,sign*(pear?.40:.28),.32,0,'body'),metal=mango?'sunGold':pear?'rind':grape?'plum':'rose';
 orb(arm,metal,sign*.025,.04,0,pear?.57:.36,pear?.37:.26,.37,[0,0,sign*.22]);tube(arm,pear?'jade':straw?'rose':grape?'leaf':'amber',[[0,-.10,0],[sign*.10,-.25,.04],[sign*.09,-.38,.15]],[pear?.16:.11,pear?.14:.09,.10],10);orb(arm,metal,sign*.09,-.38,.15,pear?.34:.25,.23,.26);orb(arm,'leather',sign*.09,-.49,.17,.23,.18,.22);
 orb(leg,'leather',0,-.10,.015,pear?.40:.28,.32,.32);orb(leg,metal,0,-.23,.15,pear?.48:.34,.24,.47,[0,0,0],true);orb(leg,'ivory',0,-.27,.20,pear?.43:.30,.09,.37);}
 const w=joint('weapon',-.09,-.49,.17,'arm-1'),sh=joint('shield',.10,-.38,.24,'arm1');
 if(mango){const blade=[[-.19,.09],[-.29,.36],[-.20,.84],[-.05,1.25],[.10,1.42],[.23,1.01],[.27,.40],[.15,.09]];put(w,'sunGold',beveled(blade,.14,.20));put(w,'creamBlade',beveled(blade.map(([x,y])=>[x*.72,y*.94+.035]),.055,.22),[0,0,.08]);tube(w,'sunCore',[[0,.18,.12],[.015,.68,.12],[.09,1.25,.10]],[.023,.035,.004]);orb(w,'sunGold',0,.03,0,.55,.15,.24);tube(w,'leather',[[0,-.27,0],[0,.05,0]],.075);orb(w,'sunCore',0,-.27,0,.18,.20,.17);shield(sh,false);}
 if(pear){tube(w,'wood',[[0,-.23,0],[0,.67,0]],[.105,.095],12);orb(w,'rind',0,.82,0,.70,.66,.65,[0,0,0],true);for(let i=0;i<8;i++){const a=i*TAU/8;tube(w,'brass',[[Math.sin(a)*.24,.82,Math.cos(a)*.24],[Math.sin(a)*.43,.82,Math.cos(a)*.43]],[.12,.014],10);}orb(w,'jade',0,1.09,0,.24,.22,.24);shield(sh,true);}
 if(grape){tube(w,'wood',[[0,-.29,0],[.06,.33,0],[-.06,.76,0],[.04,1.14,0]],[.075,.06,.052,.04],12);for(let i=0;i<3;i++){const a=i*TAU/3;tube(w,'leaf',[[0,.60,0],[Math.sin(a)*.22,.87,Math.cos(a)*.22],[Math.sin(a)*.13,1.22,Math.cos(a)*.13]],[.075,.065,.012],10);}orb(w,'amethyst',0,1.03,0,.34,.41,.34,[0,0,0],true);for(let i=0;i<5;i++){const a=i*TAU/5;orb(sh,'raisin',Math.sin(a)*.14,Math.cos(a)*.14,0,.20,.23,.15);}orb(sh,'sunGold',0,0,.10,.23,.23,.10);}
 if(straw){for(const j of [w,sh]){const blade=[[-.10,-.12],[-.18,.20],[-.12,.57],[.14,.95],[.27,1.08],[.17,.61],[.13,.23],[.10,-.12]];put(j,'rose',beveled(blade,.11,.18));put(j,'creamBlade',beveled(blade.map(([x,y])=>[x*.63,y*.93]),.05,.20),[0,0,.065]);tube(j,'leather',[[0,-.24,0],[0,.02,0]],.065);orb(j,'sunGold',0,.02,0,.34,.11,.18);}}
 }else{
 const isPear=kind==='pear',isMango=kind==='mango',isGrape=kind==='grape',isStraw=kind==='strawberry',caster=kind==='caster'||kind.startsWith('blueberry'),minion=kind==='soldier'||kind==='caster',wild=kind.includes('-'),scout=kind==='scout',leader=kind.endsWith('-warden');
 const fk=isMango?'mango':isPear?'pear':isGrape||scout||kind.startsWith('grape')?'grape':isStraw||kind.startsWith('strawberry')?'strawberry':caster?'blueberry':'cherry';
 const scale=small?.55:leader?.83:isPear?1.15:1;
 // All parts are local to an articulated body, independent of the gameplay radius.
 joints.body.scale=scale;const head=joint('head',0,isPear?.48:.78,0,'body'),torso=joint('torso',0,isPear?.40:.62,0,'body');
 const flesh=fruit(head,fk,0,0,0,isPear?1.18:1.10,isPear?1.02:1.08,1.13);
 const fy=isPear?.88:isMango?.73:.57,fz=isPear?.39:isMango?.45:.39;
 face(head,fy,fz,isPear?.79:.83,1);
 tube(head,'wood',[[0,isPear?1.25:isMango?1.10:.92,0],[.03,isPear?1.40:isMango?1.26:1.06,-.03],[.17,isPear?1.48:isMango?1.32:1.13,-.05]],[.065,.055,.028]);
 if(fk==='strawberry'||fk==='blueberry')for(let i=0;i<5;i++)leaf(head,0,fk==='blueberry'?.76:.92,0,i*TAU/5,.29,.09,.13,1.25);else{leaf(head,.13,isPear?1.40:isMango?1.23:1.04,-.04,1.10,.48,.16,.16,.95);leaf(head,.02,isPear?1.36:isMango?1.18:.99,0,-1.0,.34,.12,.11,.9);}
 if(fk==='strawberry'||isPear){for(let i=0;i<(small?14:28);i++){const t=.16+(i%7)*.095,a=i*2.399,[y,r,shift]=profileSample(FRUIT[fk],t);if(Math.cos(a)>.78&&y>fy-.16&&y<fy+.22)continue;orb(head,fk==='strawberry'?'seed':'wood',Math.sin(a)*r+shift,y*(isPear?.91:1),Math.cos(a)*r*.84,.035,.062,.028,[0,a,0]);}}
 const width=isPear?1.23:isMango?.93:.86;orb(torso,isGrape?'raisin':'leather',0,-.03,0,width,.62,.74,[0,0,0],true);orb(torso,isPear?'leather':isGrape?'raisin':isStraw?'redcloth':'brass',0,.04,.19,width*.88,.52,.42,[0,0,0],true);
 // Articulated layered cuirass, edging, heraldry, rivets and belt.
 for(let i=0;i<3;i++){orb(torso,i===2?'brass':'darksteel',0,-.20+i*.09,.32,width*(.83-i*.06),.13,.15);for(const sign of [-1,1])orb(torso,'brass',sign*width*.31,-.20+i*.09,.40,.045,.045,.036);}
 badge(torso,0,.09,.45,isPear?.23:.21);
 if(isGrape||kind.startsWith('grape'))for(let i=0;i<8;i++){const a=i*TAU/8;orb(torso,'raisin',Math.sin(a)*.40,.08,Math.cos(a)*.37,.25,.30,.22,[0,a,.12]);}
 if(!small){const cape=joint('cape',0,.21,-.30,torso);const ps=[],ix=[];for(let row=0;row<=10;row++)for(let col=0;col<=12;col++){const t=row/10,q=col/12;ps.push((q-.5)*(.57+.47*t),-t*.76,-.08-t*.20+.045*Math.cos(q*5*TAU)*Math.sin(t*Math.PI));if(row&&col){const a=row*13+col;ix.push(a-14,a-1,a-13,a-13,a-1,a);}}put(cape,cloth,{p:ps,ix});}
 for(const sign of [-1,1]){const x=sign*width*.48,arm=joint('arm'+sign,x,isPear?.83:1.07,0,'body'),leg=joint('leg'+sign,sign*(isPear?.32:.24),.39,0,'body');
 orb(arm,'darksteel',0,.01,0,isPear?.52:.38,.32,.48,[0,0,sign*.18]);orb(arm,'brass',0,.10,.03,isPear?.48:.36,.16,.39,[0,0,sign*.18]);orb(arm,'leather',sign*.055,-.25,.03,.23,.42,.27,[0,0,sign*.14]);orb(arm,'steel',sign*.075,-.40,.10,.28,.22,.28);orb(arm,'leather',sign*.08,-.52,.16,.24,.21,.22);orb(leg,'leather',0,-.12,.01,.28,.36,.28);orb(leg,'darksteel',0,-.24,.09,.32,.27,.42);orb(leg,'brass',0,-.11,.18,.25,.14,.17);orb(leg,'steel',0,-.30,.20,.31,.13,.26);}
 const weapon=joint('weapon',-.08,-.50,.16,'arm-1');
 if(caster){tube(weapon,'wood',[[0,-.38,0],[0,.60,0],[0,.89,0]],[.052,.046,.04]);orb(weapon,'brass',0,.92,0,.31,.28,.24);orb(weapon,'glow',0,.98,.025,.22,.26,.20);}
 else if(isPear||leader){tube(weapon,'wood',[[0,-.22,0],[0,.71,0]],[.085,.07]);orb(weapon,'darksteel',0,.83,0,.46,.49,.44);for(let i=0;i<7;i++){const a=i*TAU/7; tube(weapon,'brass',[[Math.sin(a)*.18,.83,Math.cos(a)*.17],[Math.sin(a)*.34,.83,Math.cos(a)*.32]],[.095,.008]);}orb(weapon,'brass',0,1.07,0,.18,.18,.18);}
 else sword(weapon,isStraw?'thorn':'sun');
 if(!caster){const sh=joint('shield',.10,-.33,.22,'arm1');if(isStraw){put(sh,'steel',beveled([[-.07,-.1],[-.07,.49],[.04,.68],[.10,.33],[.07,-.1]],.08));orb(sh,'brass',0,-.06,0,.27,.07,.13);}else shield(sh,isPear);}
 }
 // Frequent troops share a single vertex-tinted surface per animated joint.
 let batches=[...groups.values()];
 if(small){const compact=new Map();for(const g of batches){const key=g.joint;if(!compact.has(key))compact.set(key,{joint:key,material:'troop',p:[],ix:[],c:[]});const d=compact.get(key),offset=d.p.length/3,tint=rgb(MATERIALS[g.material][0]);d.p.push(...g.p);for(const i of g.ix)d.ix.push(i+offset);for(let i=0;i<g.c.length;i+=4){for(let c=0;c<3;c++)d.c.push(Math.pow(g.c[i+c]*tint[c],2.2));d.c.push(1);}}batches=[...compact.values()];}
 else for(const g of batches)if(g.material==='fruit')for(let i=0;i<g.c.length;i+=4)for(let c=0;c<3;c++)g.c[i+c]=Math.pow(g.c[i+c],2.2);
 return {kind,joints,batches,height:kind==='dragon'?2.85:kind==='cherry'?1.7:small?1.35:kind.endsWith('-warden')?1.95:kind==='pear'?2.48:2.38};
}
export function poseSculpture(kind,t,moving,attack=0,cast=0,guard=false,hit=0){const phase=t*(moving?(kind==='pear'?7:kind==='strawberry'?14:10):2.7),swing=Math.sin(Math.PI*clamp(Math.max(attack,cast),0,1)),stride=moving?Math.sin(phase):0;return {bob:moving&&kind!=='cherry'?.045*Math.abs(stride):.012*Math.sin(phase),stride,swing,guard:guard?1:0,hit:hit>0?.055*Math.sin(hit*55):0,wing:.20+Math.sin(t*2.8)*.24+swing*.23,tail:Math.sin(t*3),jaw:swing*.32,roll:moving?stride*.035:0,anticipation:Math.sin(Math.PI*clamp(Math.max(attack,cast)*2,0,1)),follow:Math.sin(Math.PI*clamp((Math.max(attack,cast)-.45)/.55,0,1))};}
const cache=new WeakMap();
export function createSculptedArt(B,scene,{u,root,mat,shadows,qualityName='high'}){
 let state=cache.get(scene);if(!state){state={materials:new Map(),templates:new Map()};cache.set(scene,state);}
 const kind=archetype(u),key=[kind,qualityName,u.team].join('|');let entry=state.templates.get(key);
 if(!entry){const model=buildSculpture(kind,qualityName,u.team);const meshes=model.batches.map(g=>{let m=state.materials.get(g.material);if(!m){const [hex,metal,rough]=MATERIALS[g.material];m=mat('sculpt '+g.material,hex,metal,rough);m.backFaceCulling=false;if(g.material==='glow')m.emissiveColor=B.Color3.FromHexString('#91d754').scale(.37);if(g.material==='fruit'){m.clearCoat.isEnabled=true;m.clearCoat.intensity=.36;m.clearCoat.roughness=.32;}state.materials.set(g.material,m);}
 const mesh=new B.Mesh('shared '+key+' '+g.joint+' '+g.material,scene),vd=new B.VertexData(),normals=[];B.VertexData.ComputeNormals(g.p,g.ix,normals);vd.positions=g.p;vd.indices=g.ix;vd.normals=normals;vd.colors=g.c;vd.applyToMesh(mesh);mesh.material=m;mesh.isPickable=false;mesh.setEnabled(false);return {mesh,joint:g.joint};});entry={model,meshes};state.templates.set(key,entry);}
 const rig=new B.TransformNode('sculpture '+kind,scene);rig.parent=root;const nodes={rig};
 for(const [id,j] of Object.entries(entry.model.joints)){const o=new B.TransformNode(id,scene);o.parent=nodes[j.parent];o.position.set(...j.at);if(j.scale)o.scaling.setAll(j.scale);nodes[id]=o;}
 for(const template of entry.meshes){const m=template.mesh.clone('actor '+u.id+' '+template.mesh.name,nodes[template.joint],true);m.setEnabled(true);m.isPickable=false;m.receiveShadows=true;shadows.addShadowCaster(m);}
 let elapsed=0,locomotion=0;return {height:entry.model.height,body:nodes.body,tick(dt,moving,u,v){elapsed+=dt;locomotion+=dt*(moving?1:.25);const attack=u.wind?.type==='attack'?1-u.wind.left/Math.max(.05,u.attackWind):v.attack>0?1-Math.min(1,v.attack/.4):0,cast=u.wind?.type==='skill'?1-u.wind.left/Math.max(.05,u.wind.ability?.wind||.3):(u.wind?.type==='acid'||u.wind?.type==='wildSkill')?.7:0,pose=poseSculpture(kind,elapsed,moving,attack,cast,u.guard>0,v.hit);rig.position.y=pose.bob;rig.rotation.z=pose.hit+pose.roll;rig.rotation.y=-.16*pose.anticipation+.24*pose.follow;
 if(nodes.head)nodes.head.rotation.x=-.045*pose.swing+.025*Math.sin(elapsed*2);
 if(nodes['leg-1']){nodes['leg-1'].rotation.x=.50*pose.stride;nodes.leg1.rotation.x=-.50*pose.stride;nodes['arm-1'].rotation.x=-1.18*pose.swing-.24*pose.stride;nodes['arm-1'].rotation.y=-.65*pose.anticipation+.95*pose.follow;nodes.arm1.rotation.x=-.40*pose.guard+.20*pose.stride;if(nodes.weapon)nodes.weapon.rotation.z=-.70*pose.swing; if(nodes.cape)nodes.cape.rotation.x=-.24*(moving?1:0)+.12*Math.sin(elapsed*4);if(kind==='strawberry'&&nodes.shield)nodes.shield.rotation.z=.70*pose.swing;if(kind==='grape'&&nodes.weapon)nodes.weapon.rotation.z=-.38*pose.swing;}
 if(kind==='cherry'){nodes.weapon.position.z=.49-.18*pose.swing;for(const [k,w] of Object.entries(nodes))if(k.startsWith('wheel')&&moving)w.rotation.x+=dt*7;}
 if(kind==='dragon'){const charging=u.wind?.type==='acid',breath=charging?.5+.35*Math.sin(elapsed*7):0;nodes['wing-1'].rotation.z=-.08-pose.wing*.55;nodes.wing1.rotation.z=.08+pose.wing*.55;nodes.neck.rotation.x=-.14*pose.anticipation+.20*pose.follow;nodes.head.rotation.x=-.10*pose.swing;nodes.jaw.rotation.x=charging?breath:pose.jaw*.8;for(let i=0;i<6;i++)nodes['tail'+i].rotation.y=Math.sin(elapsed*2.7-i*.5)*.16;for(const [k,j] of Object.entries(nodes))if(k.startsWith('dragonLeg'))j.rotation.x=moving?.14*Math.sin(elapsed*7+(k.endsWith('1')?Math.PI:0)+(k.includes('-1')?Math.PI:0)):.025*Math.sin(elapsed*2);}}
 };
}
