// Shared coordinates for visual road geometry, map navigation, spawns and minimap.
export const MAP=Object.freeze({width:50,depth:38,limitX:23,limitZ:15,roadHalfWidth:1.95,riverHalfWidth:2.15,dragonX:0,dragonZ:5});
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export function laneZ(lane,x){if(lane===0)return 0;const a=Math.abs(x);return Math.sign(lane)*(10+1.15*Math.sin(Math.PI*Math.min(a,12)/12)-7.6*smooth((a-13)/9));}
export function laneStep(lane,x,team){const goal=team?-21:21,nx=team?Math.max(goal,x-2.6):Math.min(goal,x+2.6);return {x:nx,z:Math.abs(nx)>20.9?0:laneZ(lane,nx)};}
export function riverX(z){return 1.35*Math.sin(z*.22);}
export function corridor(x,z,lanes,margin=0){return lanes.some(l=>Math.abs(z-laneZ(l,x))<MAP.roadHalfWidth+margin);}
export function forestLayout(lanes,mode){const points=[];for(let i=0;i<76;i++){const x=i*17%45-22,z=((i*11%29)-14);if(Math.abs(x)>17||Math.abs(z)>13.8||corridor(x,z,lanes,.85)||(mode!=='duel'&&(Math.hypot(x,z-5)<4.1||Math.abs(x-riverX(z))<3.0||inCamp(x,z,.65))))continue;if(points.some(o=>Math.hypot(o.x-x,o.z-z)<1.85))continue;points.push({x,z,r:.58});}return points;}

export const CAMPS=Object.freeze([
 Object.freeze({id:'west-grape',name:'Raisin Hollow',x:-8,z:-5,fruit:'grape',respawn:48}),
 Object.freeze({id:'east-grape',name:'Vineguard Grove',x:8,z:5,fruit:'grape',respawn:48}),
 Object.freeze({id:'west-berry',name:'Strawberry Thicket',x:-14,z:5,fruit:'strawberry',respawn:42}),
 Object.freeze({id:'east-berry',name:'Blueberry Basin',x:14,z:-5,fruit:'blueberry',respawn:42})
]);
export function inCamp(x,z,margin=0){return CAMPS.some(c=>Math.hypot(x-c.x,z-c.z)<2.25+margin);}

export function onJuice(x,z,lanes=[-10,0,10],mode='orchard'){return mode!=='duel'&&Math.abs(x-riverX(z))<MAP.riverHalfWidth&&!corridor(x,z,lanes,.25)&&Math.hypot(x,z-MAP.dragonZ)>3.5;}
export function surfaceHeight(x,z,lanes=[-10,0,10],mode='orchard'){if(mode!=='duel'&&Math.hypot(x,z-MAP.dragonZ)<2.95)return .17;if(Math.hypot(Math.abs(x)-22,z-2)<1.7)return .083;if(Math.hypot(Math.abs(x)-22,z-.5)<3.75)return .048;if(mode!=='duel'&&Math.abs(x-riverX(z))<3.3&&corridor(x,z,lanes))return .071;if(onJuice(x,z,lanes,mode))return .046;if(corridor(x,z,lanes))return .028;return terrainHeight(x,z,lanes,mode);}

export function terrainHeight(x,z,lanes=[-10,0,10],mode='orchard'){
 const d=Math.min(...lanes.map(v=>Math.abs(z-laneZ(v,x))));
 let mask=smooth((d-2.5)/1.6)*smooth((21-Math.abs(x))/4);
 if(mode!=='duel'){mask*=smooth((Math.abs(x-riverX(z))-2.8)/1.4)*smooth((Math.hypot(x,z-5)-4.1)/1.7);
 for(const c of CAMPS)mask*=smooth((Math.hypot(x-c.x,z-c.z)-2.5)/1.4);}
 const mound=.07+.045*Math.sin(x*.63+z*.45)+.035*Math.cos(z*.85-x*.25);
 return Math.max(0,mask*mound);
}
export function regionAt(x,z,mode='orchard'){
 if(mode==='duel')return 'Orchard';
 if(Math.abs(x-riverX(z))<2.8)return 'Apple Juice River';
 if(Math.hypot(x,z-5)<4.4)return 'Dragonfruit Sanctum';
 if(x< -18)return 'Golden Mango Kingdom';
 if(x>18)return 'Crimson Pear Citadel';
 const c=CAMPS.reduce((best,c)=>Math.hypot(x-c.x,z-c.z)<Math.hypot(x-best.x,z-best.z)?c:best,CAMPS[0]);return c.name;
}
