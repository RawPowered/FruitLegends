import test from 'node:test';
import assert from 'node:assert/strict';
import {calderaComposition} from '../public/caldera-composition.js';
import {ASSETS} from '../public/caldera.js';
import {MAP} from '../public/map-layout.js';
test('authored Caldera composition uses existing licensed kit and stays outside gameplay bounds',()=>{
 for(const mode of ['team','orchard','duel'])for(const quality of ['low','high','ultra']){
  const sites=calderaComposition(mode,quality);
  assert.deepEqual(sites,calderaComposition(mode,quality));
  assert(sites.length>20);
  for(const p of sites){
   assert(Object.hasOwn(ASSETS,p.key));
   assert(Math.abs(p.x)>MAP.limitX||Math.abs(p.z)>MAP.limitZ);
   assert([p.x,p.z,p.height,p.angle,p.y].every(Number.isFinite));
   assert(p.height>0);
  }
  assert(sites.some(p=>p.faction===0));assert(sites.some(p=>p.faction===1));
 }
 assert(calderaComposition('team','high').length>calderaComposition('team','low').length);
});
