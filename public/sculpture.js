// Original smooth parametric sculpture library. Geometry is built once per visual archetype;
// instances share immutable buffers. All dimensions are in match-world units.
const TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const ART_REVISION='fruit-fable-v3';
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
 fruit:['#ffffff',0,.44],troop:['#ffffff',.12,.62],brass:['#d9a850',.65,.34],steel:['#a9bac2',.65,.31],darksteel:['#4d6270',.48,.48],leather:['#795035',0,.78],wood:['#98673e',0,.78],leaf:['#498f45',0,.53],leafTip:['#9dce67',0,.54],ivory:['#f6e3ad',0,.62],white:['#fff8df',0,.43],eye:['#171f25',0,.19],iris:['#b4783d',0,.26],raisin:['#633855',0,.61],cloth:['#31576a',0,.74],redcloth:['#ad3f47',0,.72],neutralcloth:['#76518a',0,.72],amber:['#f0ad3d',0,.42],pulp:['#f8df92',0,.62],berry:['#a64e6d',0,.46],dragonWing:['#ef7b9d',0,.61],dragonBelly:['#f4dab0',0,.64],seed:['#eac77d',0,.66],glow:['#b5f479',0,.35]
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
 const b=joint('dragonTorso',0,.66,-.12,'body');orb(b,'berry',0,.30,0,1.30,1.42,2.02,[.18,0,0],true);orb(b,'dragonBelly',0,.04,.48,.87,1.04,1.28,[.22,0,0],true);
 for(let i=0;i<5;i++)orb(b,'ivory',0,.04+i*.14,.91-i*.06,.66-i*.055,.11,.10);
 const neck=joint('neck',0,.65,.56,b);tube(neck,'berry',[[0,0,0],[0,.40,.22],[0,.83,.32],[0,.97,.54]],[.40,.34,.27,.29],detail);orb(neck,'dragonBelly',0,.38,.28,.52,.84,.34,[.32,0,0]);
 const head=joint('head',0,.92,.52,neck);orb(head,'berry',0,.06,.03,.88,.76,1.05,[.08,0,0],true);orb(head,'dragonBelly',0,-.11,.43,.72,.38,.76);orb(head,'berry',0,.04,.51,.76,.30,.70);const jaw=joint('jaw',0,-.20,.15,head);orb(jaw,'dragonBelly',0,-.03,.31,.65,.22,.68);orb(jaw,'raisin',0,.065,.36,.55,.035,.54);for(const sign of [-1,1]){orb(head,'eye',sign*.31,.18,.36,.28,.22,.15,[0,sign*.30,sign*.28]);orb(head,'glow',sign*.33,.18,.43,.17,.17,.09);orb(head,'eye',sign*.33,.18,.48,.05,.15,.03);orb(head,'eye',sign*.16,.09,.83,.10,.07,.045);tube(head,'ivory',[[sign*.31,.30,-.09],[sign*.43,.55,-.24],[sign*.37,.75,-.37]],[.13,.085,.008],10);for(let k=0;k<4;k++)tube(jaw,'ivory',[[sign*.23,.07,.11+k*.11],[sign*.22,.20,.11+k*.11]],[.045,.004],6);}
 for(let i=0;i<7;i++)leaf(b,0,.98-i*.035,.70-i*.25,Math.PI,.36-i*.022,.13,.20,-.75);
 let prev=b;for(let i=0;i<6;i++){const j=joint('tail'+i,0,i===0?.16:0,i===0?-.88:-.37,prev);const w=.58-i*.075;orb(j,'berry',0,0,-.17,w,w*.85,.59);leaf(j,0,w*.36,-.1,Math.PI,.25-i*.018,.09,.12,-.65);prev=j;}leaf(prev,0,0,-.38,Math.PI,.45,.19,.12,-1.15);
 for(const sign of [-1,1]){for(let i=0;i<2;i++){const j=joint('dragonLeg'+sign+i,sign*(i?.43:.49),-.18,i?-.48:.46,b);orb(j,'berry',0,-.19,0,.43,.62,.44,[.3,0,sign*.26]);orb(j,'berry',sign*.055,-.44,.17,.41,.25,.49);for(let k=0;k<3;k++)tube(j,'ivory',[[sign*.055+(k-1)*.12,-.45,.33],[sign*.055+(k-1)*.12,-.47,.52]],[.065,.008],8);}
 const wing=joint('wing'+sign,sign*.43,.70,-.21,b),pts=[[0,0,0],[sign*.56,.64,.13],[sign*1.20,1.03,-.05],[sign*2.05,.53,-.34],[sign*1.72,-.02,-.58],[sign*1.27,.06,-.81],[sign*.85,-.12,-.66],[sign*.41,-.18,-.46]];
 // Separate membrane bays with raised structural ribs, plus botanical dragonfruit tips.
 for(let i=1;i<pts.length-1;i++){const a=pts[i],d=pts[i+1],mid=[(a[0]+d[0])*.48,(a[1]+d[1])*.48+.11,(a[2]+d[2])*.48];put(wing,'dragonWing',{p:[...pts[0],...a,...d,...mid],ix:[0,1,3,1,2,3,2,0,3]});tube(wing,'berry',[pts[0],mid,a],[.075,.045,.017]);}tube(wing,'leaf',pts.slice(0,4),[.12,.09,.06,.015]);leaf(wing,sign*1.24,.60,-.23,sign*Math.PI/2,.50,.16,.20,.6);}
 for(let i=0;i<22;i++){const a=i*2.399,y=.20+(i%4)*.16,z=-.55+((i*7)%13)*.10;orb(b,'raisin',Math.sin(a)*.55,y,z,.060,.075,.065);}
 }else if(kind==='cherry'){
 const hull=joint('hull',0,.38,0,'body'),pilot=joint('head',0,.73,-.17,hull);orb(hull,'amber',0,0,0,1.43,.58,1.78,[0,0,0],true);orb(hull,'pulp',0,.18,.03,1.29,.28,1.56);for(const sign of [-1,1]){orb(hull,'leather',sign*.66,-.10,0,.29,.61,1.67);for(let i=0;i<4;i++){const wheel=joint('wheel'+sign+i,sign*.79,-.10,-.58+i*.38,hull);orb(wheel,'pulp',0,0,0,.17,.42,.42);orb(wheel,'brass',sign*.08,0,0,.11,.18,.18);for(let k=0;k<5;k++){const a=k*TAU/5;orb(wheel,'wood',sign*.094,Math.sin(a)*.12,Math.cos(a)*.12,.035,.055,.055);}}for(let i=0;i<8;i++)for(const y of [-.35,.15])orb(hull,'wood',sign*.66,y,-.64+i*.18,.30,.06,.12);tube(hull,'brass',[[sign*.51,.12,-.74],[sign*.69,.27,-.36],[sign*.70,.27,.42],[sign*.49,.10,.80]],[.064,.062,.062,.045]);}
 fruit(pilot,'cherry',0,-.24,0,1,1,1);face(pilot,.19,.38,.64);tube(pilot,'wood',[[0,.50,0],[.05,.72,-.03],[.25,.80,-.10]],[.05,.045,.022]);leaf(pilot,.22,.77,-.09,.7,.37,.12,.10,.95);for(const sign of [-1,1]){orb(pilot,'brass',sign*.19,.36,.31,.29,.20,.12);orb(pilot,'darksteel',sign*.19,.36,.38,.20,.12,.06);}
 const w=joint('weapon',0,.34,.49,hull);tube(w,'darksteel',[[0,0,0],[0,.01,.35],[0,.03,.82]],[.18,.14,.12],16);tube(w,'brass',[[0,.03,.73],[0,.03,.86]],[.185,.185],16);orb(w,'eye',0,.03,.865,.23,.23,.028);badge(hull,0,.07,.87,.28);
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
 return {kind,joints,batches,height:kind==='dragon'?3.25:kind==='cherry'?1.7:small?1.35:kind.endsWith('-warden')?1.95:kind==='pear'?2.48:2.38};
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
 if(nodes['leg-1']){nodes['leg-1'].rotation.x=.50*pose.stride;nodes.leg1.rotation.x=-.50*pose.stride;nodes['arm-1'].rotation.x=-1.18*pose.swing-.24*pose.stride;nodes['arm-1'].rotation.y=-.65*pose.anticipation+.95*pose.follow;nodes.arm1.rotation.x=-.40*pose.guard+.20*pose.stride;if(nodes.weapon)nodes.weapon.rotation.z=-.70*pose.swing; if(nodes.cape)nodes.cape.rotation.x=-.13*(moving?1:0)+.08*Math.sin(elapsed*4);}
 if(kind==='cherry'){nodes.weapon.position.z=.49-.18*pose.swing;for(const [k,w] of Object.entries(nodes))if(k.startsWith('wheel')&&moving)w.rotation.x+=dt*7;}
 if(kind==='dragon'){nodes['wing-1'].rotation.z=-pose.wing;nodes.wing1.rotation.z=pose.wing;nodes.neck.rotation.x=-.15*pose.swing;nodes.jaw.rotation.x=pose.jaw;for(let i=0;i<6;i++)nodes['tail'+i].rotation.y=Math.sin(elapsed*2.7-i*.5)*.16;for(const [k,j] of Object.entries(nodes))if(k.startsWith('dragonLeg'))j.rotation.x=.04*Math.sin(elapsed*2);}}
 };
}
