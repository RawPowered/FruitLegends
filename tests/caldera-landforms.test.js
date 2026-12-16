import test from 'node:test';
import assert from 'node:assert/strict';
import {LANDFORMS,groundTint,skirtSample,volcanoSample,ringMesh,pavingWidth,riverCrossings,reviewView} from '../public/caldera-landforms.js';
import {laneZ,riverX,MAP} from '../public/map-layout.js';
test('landform meshes have finite vertices, bounded indices and consistent seams',()=>{
 for(const [sample,segments,layers] of [[skirtSample,128,6],[volcanoSample,96,24]]){
  const closedCenter=sample===volcanoSample,m=ringMesh(sample,segments,layers,{closedCenter});
  assert.equal(m.positions.length,(segments+1)*(layers+1)*3);
  assert.equal(m.indices.length,segments*layers*6-(closedCenter?segments*3:0));
  assert.equal(m.colors.length,m.positions.length/3*4);
  assert(m.positions.every(Number.isFinite));assert(m.indices.every(i=>i>=0&&i<m.positions.length/3));
  for(let j=0;j<=layers;j++)for(let k=0;k<3;k++)assert(Math.abs(m.positions[(j*(segments+1))*3+k]-m.positions[(j*(segments+1)+segments)*3+k])<1e-8);
 }
});
test('skirt meets the ground boundary; volcanic massif is beyond playable bounds',()=>{
 for(let i=0;i<360;i++){const a=i*Math.PI/180,p=skirtSample(a,0);assert(Math.abs(Math.max(Math.abs(p[0])/25,Math.abs(p[2])/19)-1)<1e-8);
 for(let j=0;j<=24;j++)assert(volcanoSample(a,j/24)[2]>MAP.limitZ);}
});
test('terrain tint and paving are bounded and deterministic; crossings follow shared coordinates',()=>{
 const lanes=[-10,0,10];
 for(let x=-25;x<=25;x++)for(let z=-19;z<=19;z++){const t=groundTint(x,z,lanes,'team');assert.deepEqual(t,groundTint(x,z,lanes,'team'));assert(t.every(v=>v>=0&&v<=1));assert(Math.abs(pavingWidth(x,1.95)-1.95)<=.07701);}
 assert.notDeepEqual(groundTint(0,0,lanes,'team'),groundTint(9,5,lanes,'team'));
 for(const p of riverCrossings(lanes)){assert(Math.abs(p.x-riverX(p.z))<1e-6);assert.equal(p.z,laneZ(p.lane,p.x));}
 assert(reviewView('overview').zoom>reviewView('mid').zoom);assert.equal(reviewView('constructor'),null);
});

test('volcanic crater closes with a nondegenerate fan',()=>{const m=ringMesh(volcanoSample,96,24,{closedCenter:true});for(let i=0;i<m.indices.length;i+=3){const [a,b,c]=m.indices.slice(i,i+3).map(j=>m.positions.slice(j*3,j*3+3));const u=b.map((v,j)=>v-a[j]),v=c.map((n,j)=>n-a[j]);const cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];assert(Math.hypot(...cross)>1e-9);}});
