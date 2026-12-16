import test from 'node:test';
import assert from 'node:assert/strict';
import {CALDERA,calderaSites,ASSETS} from '../public/caldera.js';
import {forestLayout,corridor,CAMPS,riverX,MAP} from '../public/map-layout.js';
import {readFile} from 'node:fs/promises';
test('Caldera sites deterministic, density scales, anchors preserve gameplay geometry',()=>{
 const lanes=[-10,0,10],forest=forestLayout(lanes,'team');
 const low=calderaSites(forest,lanes,'team','low'),high=calderaSites(forest,lanes,'team','high'),ultra=calderaSites(forest,lanes,'team','ultra');
 assert.deepEqual(high,calderaSites(forest,lanes,'team','high'));assert(low.length<high.length&&high.length<ultra.length);
 for(const p of high){assert(Number.isFinite(p.height));if(p.wind){assert(!corridor(p.x,p.z,lanes,.48));assert(Math.abs(p.x-riverX(p.z))>2.85);assert(Math.hypot(p.x,p.z-MAP.dragonZ)>4.05);assert(CAMPS.every(c=>Math.hypot(p.x-c.x,p.z-c.z)>2.55));}}
 for(const o of forest)assert(high.some(p=>p.x===o.x&&p.z===o.z&&p.height>2));
 assert.equal(CALDERA.name,'Dragonfruit Caldera');assert.equal(Object.keys(ASSETS).length,15);
});
test('Active game never invokes retired map renderers',async()=>{
 const src=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 assert.match(src,/dressCaldera\(B,scene/);
 for(const old of ['dressOrchard','createWonderland','installGarden','installRealm','buildFruitArchitecture','dressImportedGarden','dressTropics','buildFruitFortification'])assert(!src.includes(old),old);
});
