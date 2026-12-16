// Mango surface authoring: original deterministic UV-domain textile and hair patterns.
import {encodePNG} from './dragon-skin.mjs';
const sat=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const tau=Math.PI*2;
function sdSegment(x,y,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,t=sat(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy));return Math.hypot(x-ax-t*dx,y-ay-t*dy);}
function leafDistance(x,y,ax,ay,bx,by,w){const dx=bx-ax,dy=by-ay,l=Math.hypot(dx,dy),t=((x-ax)*dx+(y-ay)*dy)/(l*l),p=Math.abs((x-ax)*dy-(y-ay)*dx)/l;if(t<0||t>1)return 1;return p-w*Math.sin(Math.PI*t)**.8;}
export function botanical(u,v){
 const x=u-.5,y=v,stem=.027*Math.sin((v-.2)*8);
 let line=Math.abs(x-stem)<.006&&y>.24&&y<.83?1:0;
 for(let i=0;i<4;i++){const t=.40+i*.105;for(const side of [-1,1]){const a=.027*Math.sin((t-.2)*8),b=side*(.20-.022*i),end=t-.12+.012*i;const d=leafDistance(x,y,a,t,b,end,.030-.003*i);if(d<0){const vein=sdSegment(x,y,a,t,b,end);line=Math.max(line,vein<.0025?.56:.92);}if(sdSegment(x,y,a,t,b,end)<.003)line=Math.max(line,.78);}}
 const petal=Math.hypot(x,y-.265);for(let k=0;k<5;k++){const a=k*tau/5,dx=.052*Math.cos(a),dy=.043*Math.sin(a);if(leafDistance(x,y,0,.265,dx,.265+dy,.014)<0)line=1;}
 if(petal<.012)line=1;
 const border=Math.min(u,1-u);if((border>.037&&border<.044)||(border>.065&&border<.069)||Math.abs(v-.91)<.004)line=Math.max(line,.85);
 return line;
}
export function surfacePixel(kind,u,v){
 const weave=Math.sin(u*tau*72)*Math.sin(v*tau*96),fine=.5+.5*Math.sin(u*tau*37+Math.sin(v*tau*2)*.4);
 let color,rough,metal,height;
 if(kind==='silk'||kind==='tabard'){
 const motif=botanical(u,v),fold=.91+.09*Math.cos(u*tau*2+.45*Math.sin(v*tau));const ivory=kind==='tabard';
 const base=ivory?[.87,.79,.63]:mix([.88,.28,.035],[1,.62,.14],.22+.28*Math.sin(v*Math.PI));
 color=mix(base.map(x=>x*fold*(.985+.015*weave)),[1,.78,.28],motif);rough=.56-.17*motif;metal=.015+.28*motif;height=.012*weave+.10*motif;
  }else if(kind==='bodice'||kind==='corset'){
 const x=Math.abs(u-.5),v0=v,grain=.5+.5*Math.sin(u*tau*76)*Math.sin(v*tau*91);
 const contour=Math.abs(x-(.255-.18*Math.sin((v0-.18)*Math.PI*2)));
 const braid=Math.max(0,1-contour/.014),second=Math.max(0,1-Math.abs(contour-.025)/.004);
 if(kind==='bodice'){
 const frame=Math.max(braid*.8,second*.45),center= Math.max(0,1-Math.abs(x-.015)/.007)*Math.max(0,1-Math.abs(v0-.39)/.13);
 const gold=Math.max(frame,center*.8);color=mix([.93,.90,.81],[.88,.64,.24],gold);rough=.37-.10*gold;metal=.24+.47*gold;height=.04*grain+.14*gold;
 }else{
 const stitch=(Math.sin(v*tau*90)>.45?1:0)*Math.max(0,1-Math.abs(contour-.013)/.006);
 const ribs=Math.max(braid*.60,stitch*.66);color=mix([.075,.049,.030],[.55,.36,.12],ribs);rough=.62-.18*ribs;metal=.04+.35*ribs;height=.035*grain+.09*ribs;
 }
 }else if(kind==='leather'||kind==='ceramic'||kind==='blade'){
 const grain=.5+.5*Math.sin(u*tau*58+Math.sin(v*28)*.6)*Math.cos(v*tau*47),motif=botanical(u,v);
 if(kind==='leather'){color=mix([.11,.066,.040],[.28,.19,.12],.35+.18*grain);rough=.70-.09*grain;metal=.02;height=.035*grain;}
 else if(kind==='ceramic'){color=mix([.80,.75,.64],[1,.96,.86],.58+.22*Math.cos(u*tau));rough=.35;metal=.22;height=.025*grain;}
 else {color=mix([.61,.28,.035],[1,.79,.27],.46+.39*Math.sin(v*Math.PI)+.06*grain);rough=.20+.035*grain;metal=.82;height=.025*grain;}
 }else if(kind==='hair'){
 const strand=.5+.5*Math.sin(tau*(u*31+.10*Math.sin(v*6+u*4))),ribbon=.5+.5*Math.cos(tau*(u*4+.08*Math.sin(v*8)));
 color=mix([.44,.135,.025],[1,.66,.22],.38+.12*strand+.30*ribbon);rough=.31+.15*(1-strand);metal=0;height=.020*strand+.008*fine;
 }else{
 const border=Math.min(u,1-u),motif=botanical(u,v)*.58,grain=.5+.5*Math.sin(u*tau*113+.35*Math.sin(v*40))*Math.sin(v*tau*97);const recessed=border<.045?.18:0;
 color=mix([.55,.36,.13],[1,.88,.52],.76+.035*grain-recessed);color=mix(color,[.42,.23,.08],motif*.48);rough=.25+.19*motif+.018*grain;metal=.86;height=.012*grain-.10*motif;
 }
 return {color:color.map(sat),rough:sat(rough),metal:sat(metal),height};
}
export function makeSurface(kind,w=256,h=512){
 const color=Buffer.alloc(w*h*3),orm=Buffer.alloc(w*h*3),normal=Buffer.alloc(w*h*3),heights=new Float32Array(w*h);const q=x=>Math.round(sat(x)*255);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,p=surfacePixel(kind,(x+.5)/w,(y+.5)/h);color.set(p.color.map(q),i*3);orm.set([255,q(p.rough),q(p.metal)],i*3);heights[i]=p.height;}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,dx=(heights[y*w+Math.min(w-1,x+1)]-heights[y*w+Math.max(0,x-1)])*.55,dy=(heights[Math.min(h-1,y+1)*w+x]-heights[Math.max(0,y-1)*w+x])*.55,l=Math.hypot(dx,dy,1);normal.set([q(.5-.5*dx/l),q(.5-.5*dy/l),q(.5+.5/l)],i*3);}
 return {color,orm,normal,w,h};
}
export function applyMangoSurfaces(result,encoder=encodePNG){
 const {j}=result,parts=[result.bin];let offset=result.bin.length;
 j.images||=[];j.textures||=[];j.samplers||=[];const sampler=j.samplers.push({magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497})-1;
 function tex(name,pixels,w,h){const bytes=encoder({w,h,channels:3,pixels});const pad=(4-offset%4)%4;if(pad){parts.push(Buffer.alloc(pad));offset+=pad;}const view=j.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length})-1;parts.push(bytes);offset+=bytes.length;const source=j.images.push({name,mimeType:'image/png',bufferView:view})-1;return j.textures.push({name,source,sampler})-1;}
 const maps={};
 for(const kind of ['silk','tabard','hair','gold','leather','ceramic','blade','bodice','corset']){const s=makeSurface(kind,kind==='silk'||kind==='tabard'?512:256,512);maps[kind]={baseColorTexture:{index:tex(kind+' albedo',s.color,s.w,s.h)},metallicRoughnessTexture:{index:tex(kind+' roughness-metallic',s.orm,s.w,s.h)},normalTexture:{index:tex(kind+' relief',s.normal,s.w,s.h),scale:kind==='silk'||kind==='tabard'?.26:kind==='hair'?.12:kind==='gold'?.28:kind==='bodice'||kind==='corset'?.35:.45}};}
 let assigned=0;
 for(const m of j.materials){if(!m.name?.startsWith('Mango / ')&&!m.name?.startsWith('Mango couture / '))continue;const key=m.name.split(' / ').at(-1),couture=m.name.startsWith('Mango couture / '),kind=couture&&key==='ivory'?'bodice':couture&&key==='corset'?'corset':key.startsWith('hair')?'hair':key==='silk'||key==='tabard'?key:key==='gold'||key==='bronze'?'gold':key==='dark'||key==='cloth'?'leather':key==='ivory'?'ceramic':key==='bladeMetal'?'blade':null;if(!kind)continue;const map=maps[kind];m.pbrMetallicRoughness={...m.pbrMetallicRoughness,baseColorFactor:kind==='hair'?(key==='hairDark'?[.74,.46,.22,1]:key==='hairLight'?[1,.80,.45,1]:[1,.64,.29,1]):key==='bronze'?[.68,.49,.28,1]:[1,1,1,1],metallicFactor:1,roughnessFactor:1,baseColorTexture:{...map.baseColorTexture},metallicRoughnessTexture:{...map.metallicRoughnessTexture}};m.normalTexture={...map.normalTexture};if(kind==='silk'||kind==='tabard'){m.extensions={...m.extensions,KHR_materials_sheen:{sheenColorFactor:kind==='silk'?[.60,.22,.055]:[.32,.27,.20],sheenRoughnessFactor:.66}};}if(kind==='gold'||kind==='blade'){m.extensions={...m.extensions,KHR_materials_clearcoat:{clearcoatFactor:.16,clearcoatRoughnessFactor:.32}};}assigned++;}
 const pad=(4-offset%4)%4;if(pad)parts.push(Buffer.alloc(pad));const bin=Buffer.concat(parts);j.buffers[0].byteLength=bin.length;j.extras.fruitLegendsMango.surfaceMaterials=assigned;return {...result,bin};
}
