// Donor-specific scalp profile in normalized bind-frame units, measured from the
// native head vertices. The fitted hairline is deliberately asymmetric and does
// not cover the ear, brow or face. Keep the ponytail as a separate silhouette.
const tau=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const profile=[
 [.015,.036,-.049,.057],[.035,.046,-.056,.070],
 [.055,.052,-.064,.065],[.075,.050,-.065,.057],
 [.095,.042,-.061,.053],[.115,.035,-.044,.035],
 [.125,.026,-.028,.032],[.137,.012,-.015,.016],[.145,.002,-.005,.002]
];
export function scalpProfile(y){
 y=clamp(y,profile[0][0],profile.at(-1)[0]);let i=0;while(i<profile.length-2&&y>profile[i+1][0])i++;
 const a=profile[i],b=profile[i+1],t=(y-a[0])/(b[0]-a[0]);return a.slice(1).map((x,k)=>x+(b[k+1]-x)*t);
}
export function hairline(angle){
 const f=Math.sin(angle),side=Math.abs(Math.cos(angle));
 return f>=0?.054+.049*f**1.5+.010*Math.cos(angle)*f+.006*Math.cos(angle*3)*f:.018+.034*side**1.6;
}
export function scalpPoint(angle,t,relief=0,sampler=null){
 t=clamp(t,0,1);const y=hairline(angle)+(.145-hairline(angle))*Math.sin(t*Math.PI/2),[w,back,fore]=scalpProfile(y),f=Math.sin(angle),x=Math.cos(angle);
 const clearance=(.0035+.0018*Math.sin(Math.PI*t))*(1-.88*t)+relief;
 const center=(fore+back)*.5,r=(fore-back)*.5;
 const hit=sampler?.radial(angle,y);if(hit!==null&&hit!==undefined){const approx=Math.hypot(x*w,center+f*r+.006),fitted=Math.max(hit+.003,approx)+clearance;return [x*fitted,y+clearance*.32,-.006+f*fitted];}return [x*(w+clearance),y+clearance*.32,center+f*(r+clearance)];
}
// Swept crown locks: flattened ridges hugging the measured scalp, with roots
// spaced around the hairline and gathered toward the rear of the crown.
export function crownLock(index,count,t,u,sampler=null){
 const theta=index/count*tau,drift=.14*Math.sin(theta)+.24*Math.cos(theta),a=theta+drift*t+.06*Math.sin(Math.PI*t);
 const width=(tau/count)*.51*(1-.74*t),angle=a+u*width;
 const lift=(.001+.006*Math.sin(Math.PI*t)**.75)*(1-u*u);
 return scalpPoint(angle,.05+.84*t,lift,sampler);
}
