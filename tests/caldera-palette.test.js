import test from 'node:test';import assert from 'node:assert/strict';
import {LEAF_TEXTURES,leafRGB,recolorPixels} from '../public/caldera-palette.js';
import {calderaSites} from '../public/caldera.js';
import {forestLayout} from '../public/map-layout.js';
test('leaf art palette remaps saturated seasonal colors to green while preserving texture alpha and luminance',()=>{
 for(const key of Object.keys(LEAF_TEXTURES)){
  const dark=leafRGB(10,5,10,key),light=leafRGB(220,220,220,key),purple=leafRGB(160,20,240,key);
  assert(light.every((v,i)=>v>dark[i]));assert(purple[1]>purple[0]&&purple[1]>purple[2]);
  const pixels=new Uint8ClampedArray([160,20,240,77,20,25,10,0]);recolorPixels(pixels,key);
  assert.equal(pixels[3],77);assert.equal(pixels[7],0);assert.deepEqual(Array.from(pixels.slice(0,3)),purple);
 }
});
test('curated Caldera excludes optional blocky palms and oversized interior flowers',()=>{
 const lanes=[-10,0,10],forest=forestLayout(lanes,'team');
 for(const p of calderaSites(forest,lanes,'team','ultra')){
  assert(!['palm','palmBend','orchid','hibiscus'].includes(p.type));
  if(['flowers','bush'].includes(p.type))assert(p.height<=.33);
 }
});
