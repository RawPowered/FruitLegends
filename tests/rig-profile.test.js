import test from 'node:test';import assert from 'node:assert/strict';import {normalizeProfile,readProfiles,saveProfile,scalePose,PROFILE_KEY} from '../public/rig-profile.js';
const memory=()=>{const map=new Map();return {getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)}};
test('calibration defaults and rejects invalid values',()=>{const p=normalizeProfile('mango',{weapon:3,shield:-1,head:'4',leaf:NaN,unknown:1});assert.equal(p.weapon,1.5);assert.equal(p.shield,0);assert.equal(p.head,1);assert.equal(p.leaf,1);assert.equal(p.unknown,undefined);});
test('local profiles are model-specific and round trip',()=>{const m=memory();saveProfile(m,'mango',{weapon:.5});saveProfile(m,'dragon',{wingL:.25});assert.equal(readProfiles(m).mango.weapon,.5);assert.equal(readProfiles(m).dragon.wingL,.25);assert.equal(readProfiles(m).pear.weapon,1);});
test('broken storage restores defaults',()=>{const m=memory();m.setItem(PROFILE_KEY,'{');assert.equal(readProfiles(m).dragon.head,1);});
test('pose scaling is pure and per bone',()=>{const p={weapon:[1,2,3],head:[.5,0,0]},out=scalePose(p,{weapon:.5});assert.deepEqual(out.weapon,[.5,1,1.5]);assert.deepEqual(out.head,p.head);assert.equal(p.weapon[0],1);});
