
import test from 'node:test';import assert from 'node:assert/strict';import {canonical,mul,transferRotation} from '../tools/prepare-champions.mjs';
test('known humanoid naming conventions map to anatomical joints',()=>{assert.equal(canonical('J_Bip_L_UpperArm'),'leftUpperArm');assert.equal(canonical('mixamorig:RightForeArm'),'rightLowerArm');assert.equal(canonical('thigh_l'),'leftUpperLeg');assert.equal(canonical('J_Bip_C_Hips'),'hips');assert.equal(canonical('unknown'),null);});
test('rest rotation remains target bind pose and same-basis delta transfers',()=>{const i=[0,0,0,1],q=[0,Math.SQRT1_2,0,Math.SQRT1_2];assert(transferRotation(i,i,q,i,i).every((v,k)=>Math.abs(v-q[k])<1e-6));const r=transferRotation(q,i,i,i,i);assert(Math.abs(r[1]-q[1])<1e-6);assert(Math.abs(r[3]-q[3])<1e-6);});

test('additional exported bone prefixes and anatomical names map',()=>{assert.equal(canonical('Bip001 L UpperArm'),'leftUpperArm');assert.equal(canonical('LeftElbow'),'leftLowerArm');});
