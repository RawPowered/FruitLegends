import test from 'node:test';import assert from 'node:assert/strict';import {foliageRGB} from '../public/tropics.js';
test('cyan foliage becomes green while bark and red petals are preserved',()=>{const [r,g,b]=foliageRGB(.04,.6,.54);assert(g>r&&r>b);assert.deepEqual(foliageRGB(.4,.18,.08),[.4,.18,.08]);assert.deepEqual(foliageRGB(.8,.15,.12),[.8,.15,.12]);});
