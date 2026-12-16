// Synthetic photographic softbox environment, Radiance RGBE with RLE scanlines.
export function makeStudioHDR(width=512,height=256,preset='studio'){
 if(!['studio','orchard'].includes(preset)||!Number.isInteger(width)||width<8||width>4096||!Number.isInteger(height)||height<4||height>2048)throw Error('Invalid HDR dimensions or preset');
 const chunks=[Buffer.from('#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y '+height+' +X '+width+'\n')];
 const lights=(preset==='orchard'?[{d:[.45,.83,-.35],power:5.5,s:38,t:[1,.91,.73]},{d:[-.67,.48,.30],power:.75,s:5,t:[.64,.83,1]}]:[{d:[.55,.72,.42],power:4.8,s:12,t:[1,.88,.72]},{d:[-.72,.40,.57],power:2.8,s:8,t:[.67,.81,1]},{d:[.1,.55,-.83],power:3.8,s:19,t:[1,.80,.50]}]).map(l=>({...l,d:l.d.map(v=>v/Math.hypot(...l.d))}));
 for(let y=0;y<height;y++){const row=Array.from({length:4},()=>Buffer.alloc(width));for(let x=0;x<width;x++){const a=(x+.5)/width*Math.PI*2,b=(y+.5)/height*Math.PI,d=[Math.sin(b)*Math.cos(a),Math.cos(b),Math.sin(b)*Math.sin(a)],rgb=preset==='orchard'?(d[1]>=0?[.22+.14*d[1],.29+.22*d[1],.37+.38*d[1]]:[.15,.22,.10].map(v=>v*(.9+.25*d[1]))):[.12,.13,.15].map(v=>v*(.5+.6*Math.max(0,d[1])));for(const l of lights){const v=l.power*Math.max(0,l.d.reduce((s,n,i)=>s+n*d[i],0))**l.s;for(let i=0;i<3;i++)rgb[i]+=v*l.t[i];}const m=Math.max(...rgb),e=Math.floor(Math.log2(m))+1,k=256/2**e;for(let i=0;i<3;i++)row[i][x]=Math.min(255,Math.floor(rgb[i]*k));row[3][x]=e+128;}
 chunks.push(Buffer.from([2,2,width>>8,width&255]));for(const channel of row)for(let i=0;i<width;i+=128){const n=Math.min(128,width-i);chunks.push(Buffer.from([n]),channel.subarray(i,i+n));}}
 return Buffer.concat(chunks);
}
