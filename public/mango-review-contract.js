// Renaissance review lane is separate from production and the rejected legacy build.
export const MANGO_SOURCE=Object.freeze({name:'RetroStyle Games — Stylized Female Warrior (free)',url:'https://www.gamedevmarket.net/asset/stylized-female-character-free-rigged-animated-hand-painted-warrior'});
export const MOTION_ROLES=Object.freeze(['idle','walk','run','attack','cast','guard','hit','death']);
export const REVIEW_BUDGET=Object.freeze({triangles:120000,bytes:80*1024*1024});
const patterns={idle:/idle/i,walk:/walk/i,run:/run|sprint/i,attack:/attack|slash|strike/i,cast:/cast|spell/i,guard:/guard|block|parry/i,hit:/hit|hurt|flinch/i,death:/death|die|defeat/i};
export function suggestRoles(names){
 const valid=names.filter(n=>typeof n==='string'&&n.length>0);
 return Object.fromEntries(MOTION_ROLES.map(k=>[k,valid.find(n=>patterns[k].test(n))||null]));
}
export function reviewGate(stats){
 const issues=[];
 if(!stats.skins||!stats.skinned)issues.push('Skinned humanoid geometry required');
 if(!stats.textures)issues.push('Embedded textures required');
 if(!stats.clips?.length)issues.push('At least one named native animation required');
 if(stats.triangles>REVIEW_BUDGET.triangles)issues.push('Review triangle budget exceeded');
 if(stats.bytes>REVIEW_BUDGET.bytes)issues.push('Review file budget exceeded');
 return issues;
}
export function validReviewEntry(e){
 return e?.schema===1&&e.status==='review-only'&&/^[a-f0-9]{64}$/.test(e.sha256||'')&&e.file==='mango-'+e.sha256.slice(0,16)+'.glb'&&typeof e.source==='string'&&e.source.length>0&&typeof e.license==='string'&&e.license.length>0&&e.stats&&Array.isArray(e.stats.clips)&&e.stats.sha256===e.sha256&&reviewGate(e.stats).length===0;
}
