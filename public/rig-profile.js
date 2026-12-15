// Cosmetic, local-only calibration. Never changes gameplay timings or hitboxes.
import {RIGS} from './character-rig.js';
export const PROFILE_KEY='fruitlegends.rigProfiles.v1';
export function normalizeProfile(name,input){
 const result={};for(const [bone] of RIGS[name]?.pivots.slice(1)||[]){
 const value=input&&Object.hasOwn(input,bone)?input[bone]:1;
 result[bone]=typeof value==='number'&&Number.isFinite(value)?Math.max(0,Math.min(1.5,value)):1;
 }return result;
}
export function readProfiles(storage){try{const raw=JSON.parse(storage.getItem(PROFILE_KEY)||'{}');return Object.fromEntries(Object.keys(RIGS).map(name=>[name,normalizeProfile(name,raw?.[name])]));}catch{return Object.fromEntries(Object.keys(RIGS).map(name=>[name,normalizeProfile(name)]));}}
export function saveProfile(storage,name,profile){if(!Object.hasOwn(RIGS,name))throw Error('Unknown rig');const all=readProfiles(storage);all[name]=normalizeProfile(name,profile);storage.setItem(PROFILE_KEY,JSON.stringify(all));return all[name];}
export function scalePose(pose,profile){return Object.fromEntries(Object.entries(pose).map(([name,axes])=>[name,axes.map(v=>v*(profile?.[name]??1))]));}
