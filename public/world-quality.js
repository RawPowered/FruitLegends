// Visual settings do not modify authoritative gameplay coordinates or rules.
export const QUALITY=Object.freeze({
 low:Object.freeze({shadow:1024,blur:8,scale:1.25,flora:.65,landmarks:12,slices:8,motes:12,wakes:10,glow:false}),
 high:Object.freeze({shadow:2048,blur:16,scale:1,flora:1,landmarks:22,slices:16,motes:30,wakes:20,glow:true}),
 ultra:Object.freeze({shadow:4096,blur:24,scale:1,flora:1.25,landmarks:30,slices:24,motes:48,wakes:32,glow:true})
});
export const qualityFor=q=>Object.hasOwn(QUALITY,q)?q:'high';
export function seeded(seed){let n=seed>>>0;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
export function fruitShape(kind,x,y,z){const t=y+.5,r=Math.hypot(x,z);let w=1,h=1;
 if(kind==='strawberry'){w=.52+.60*t+.18*Math.sin(t*Math.PI);h=1.28;}
 if(kind==='blueberry'){w=1.08;h=.85;}
 if(kind==='grape'){w=.93;h=1.17;}
 if(kind==='apple'){w=1.03+.07*Math.cos(y*7);h=.95;y-=Math.max(0,1-r*8)*Math.pow(Math.abs(y)*2,8)*Math.sign(y)*.065;}
 if(kind==='watermelon'){w=1.16;h=.93;}
 return [x*w,y*h,z*w];
}
