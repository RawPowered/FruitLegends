import test from 'node:test';import assert from 'node:assert/strict';import {scalpProfile,hairline,scalpPoint,crownLock} from '../tools/mango-coiffure.mjs';
test('fitted hairline rises above brow and does not cover the face at the sides',()=>{assert.ok(hairline(Math.PI/2)>.09);assert.ok(hairline(0)>.05);assert.ok(hairline(Math.PI*1.5)<.025);assert.ok(scalpProfile(.055)[0]<.054);});
test('scalp and crown lock coordinates are finite and within head-scale bounds',()=>{for(let n=0;n<16;n++)for(let i=0;i<=20;i++){const p=scalpPoint(n/16*Math.PI*2,i/20);assert.ok(p.every(Number.isFinite));assert.ok(Math.abs(p[0])<.07&&p[1]>.01&&p[1]<.16);for(const u of [-1,0,1])assert.ok(crownLock(n,16,i/20,u).every(Number.isFinite));}});

test('sampled source surface is respected by fitted scalp',()=>{const angle=Math.PI/4,p=scalpPoint(angle,.35,0,{radial(){return .062;}});assert.ok(Math.hypot(p[0],p[2]+.006)>.065);});
