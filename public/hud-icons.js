// Original vector icon set; no fonts, CDN, or emoji dependencies. All keys are internal.
const paths={
 blade:'<path d="M42 8 18 32l-5-2 2-5L39 6z" fill="url(#g)"/><path d="m12 29 11 11M17 35 7 45" stroke="#eac98b" stroke-width="5"/><path d="m18 29 21-19" stroke="#fff6d1"/>',
 plate:'<path d="M24 6 41 14v16Q35 42 24 46 13 42 7 30V14Z" fill="url(#g)"/><path d="M24 13v25M12 18l12 8 12-8" stroke="#f8d79c" stroke-width="2"/>',
 boots:'<path d="M13 6h15l1 20 12 8q5 6-3 9H9l-2-9 7-12Z" fill="url(#g)"/><path d="M13 14h15M11 20h16M10 36h29" stroke="#f7e6b2" stroke-width="2"/>',
 seed:'<path d="M24 5Q47 26 29 43 6 49 8 27 9 16 24 5Z" fill="url(#g)"/><path d="M24 11Q18 26 21 40" stroke="#ffedac" stroke-width="2"/>',
 fang:'<path d="M7 10Q25 19 43 7 41 32 22 44 26 30 7 10Z" fill="url(#g)"/><path d="M15 15q14 8 23-2" stroke="#fff3c9" stroke-width="2"/>',
 bloom:'<path d="M24 19Q7 0 5 17q-2 9 15 10Q2 38 16 44q9 4 12-12 12 18 19 4 4-10-14-12Q49 9 36 5q-9-2-12 14Z" fill="url(#g)"/><circle cx="25" cy="25" r="6" fill="#f9e4a0"/>',
 peel:'<path d="M8 11 24 5 41 11v19Q35 42 24 46 12 42 8 30Z" fill="url(#g)"/><circle cx="24" cy="24" r="11" stroke="#fff2b1" stroke-width="2"/><path d="M24 13v22M13 24h22m-19-8 16 16m0-16L16 32" stroke="#ffe6a0"/>',
 edge:'<path d="M40 4 45 11 22 36 12 26Z" fill="url(#g)"/><path d="m7 28 15 15m-5-5-9 9" stroke="#ffd18a" stroke-width="4"/><path d="M15 28 40 9" stroke="#fff5b4" stroke-width="2"/><circle cx="36" cy="13" r="4" fill="#fff4a8"/>',
 crown:'<path d="m5 14 11 10 8-17 8 17 11-10-5 25H10Z" fill="url(#g)"/><path d="M11 32h26" stroke="#fff3b6" stroke-width="2"/><circle cx="24" cy="28" r="5" fill="#b9efce"/>',
 shell:'<path d="M24 6 42 13v16Q37 41 24 46 11 41 6 29V13Z" fill="url(#g)"/><path d="m9 16 26 24M13 10l27 24M6 25l19 19M39 14 13 40m17-31L7 32m35-7L24 45" stroke="#f9db8d" stroke-width="1.4"/>',
 stride:'<path d="M13 6h15l-1 19 13 8q6 6-2 9H9L6 32l8-12Z" fill="url(#g)"/><path d="m28 12 15-7-6 13 9-1-12 11" fill="#ffeab1"/><path d="M9 35h30" stroke="#fff1be" stroke-width="2"/>',
 thorn:'<path d="M41 6 36 20 24 28 17 39 9 31 19 20 28 17Z" fill="url(#g)"/><path d="m15 31-8 11M25 24l-7-10m16 3 9 3M28 24l4 12" stroke="#fae7a6" stroke-width="3"/>',
 heart:'<path d="M24 12Q10 0 5 16 0 31 24 45 48 31 43 16 38 0 24 12Z" fill="url(#g)"/><path d="m9 25 8 0 4-9 5 17 4-8h9" stroke="#fff2b2" stroke-width="2"/>',
 piercer:'<path d="M42 5 32 26 20 29 9 42 5 38 18 25 22 14Z" fill="url(#g)"/><path d="m21 15 10 9m-5-14 10 9m-9 9-9-9" stroke="#fff1a7" stroke-width="2"/>',
 ward:'<path d="M6 21Q24 2 42 21L38 35Q24 48 10 35Z" fill="url(#g)"/><path d="M7 21q17 13 34 0M15 17q9-5 18 0" stroke="#f5e6c3" stroke-width="3"/>',
 blight:'<path d="M41 5Q36 25 16 37l-6-7Q19 11 41 5Z" fill="url(#g)"/><path d="m11 29 11 11m-6-5-8 9" stroke="#faeab2" stroke-width="3"/><circle cx="36" cy="33" r="4" fill="#c9f67a"/>',
 resolve:'<circle cx="24" cy="24" r="20" fill="url(#g)"/><circle cx="24" cy="24" r="7" fill="#fff0b5"/><path d="M24 7v8m0 18v8M7 24h8m18 0h8M12 12l6 6m12 12 6 6m0-24-6 6M18 30l-6 6" stroke="#315632" stroke-width="2"/>',
 reaper:'<path d="M6 44 30 12" stroke="#efd396" stroke-width="5"/><path d="M9 9Q32-3 45 12L28 29Q34 11 9 9Z" fill="url(#g)"/><path d="M10 9q24-5 34 3" stroke="#fff1b4" stroke-width="2"/>',
 sour:'<path d="m24 4 16 12-4 22-12 8L12 38 8 16Z" fill="url(#g)"/><path d="m24 4-8 18 8 24 8-24-8-18M8 16l8 6h16l8-6" stroke="#fff6b9" stroke-width="1.5"/>',
 nectar:'<path d="M17 5h14v9l8 10v14q-15 11-30 0V24l8-10Z" fill="url(#g)"/><path d="M16 8h16M10 27h28" stroke="#f4e3b0" stroke-width="3"/><path d="M24 28v10m-5-5h10" stroke="#fff4ce" stroke-width="3"/>',
 juice:'<path d="M17 5h14v9l8 10v14q-15 11-30 0V24l8-10Z" fill="url(#g)"/><path d="M16 8h16M10 27h28" stroke="#d4e7ff" stroke-width="3"/><path d="m27 26-8 9h6l-3 7 10-11h-6Z" fill="#e6f7ff"/>',
 slash:'<path d="M5 38Q10 11 45 5 32 18 18 37L37 26Q26 46 5 38Z" fill="url(#g)"/><path d="M9 34Q25 15 40 9" stroke="#fff2bf" stroke-width="2"/>',
 charge:'<path d="m6 14 24 0-8-9 24 19-24 19 8-9H6l12-10Z" fill="url(#g)"/><path d="M3 22h14M3 28h12" stroke="#fff1bc" stroke-width="2"/>',
 quake:'<path d="m5 31 14-22 8 12 8-16 9 26-11 9-11-7-7 10Z" fill="url(#g)"/><path d="m24 22-5 9 9 4-4 9" stroke="#fff4ba" stroke-width="2"/>',
 vines:'<path d="M9 43Q43 33 12 18 3 4 27 7 45 9 38 27" stroke="url(#g)" stroke-width="7"/><path d="M15 15 6 10 6 22ZM33 13l12-6-3 14Z" fill="#d6f19d"/>',
 cluster:'<g fill="url(#g)" stroke="#f2dbff" stroke-width="1"><circle cx="15" cy="15" r="9"/><circle cx="33" cy="15" r="9"/><circle cx="24" cy="30" r="10"/></g><path d="M23 6q1-7 10-4" stroke="#b9d787" stroke-width="3"/>',
 bomb:'<circle cx="23" cy="29" r="16" fill="url(#g)"/><path d="m25 13 6-8 8 5m-3-4 4-4m-1 11 7 2" stroke="#fff3b4" stroke-width="3"/><path d="m17 22 11 9-7 4" stroke="#fff1ad" stroke-width="2"/>',
 barrage:'<path d="m9 7 7 4-5 19-7-4Zm17-3 7 4-7 25-7-4Zm15 10 6 4-9 22-6-3Z" fill="url(#g)"/><path d="m4 36 10-4m6 9 9-6m6 9 9-7" stroke="#fff0a1" stroke-width="2"/>',
 tempest:'<path d="M24 5Q46 6 44 24 40 44 19 44 3 40 5 24 7 10 24 10 35 11 35 23 34 34 22 33 13 31 16 23 20 16 26 22" stroke="url(#g)" stroke-width="7"/><path d="m24 5 10-4-2 10" fill="#fff0be"/>',
 mango:'<path d="M27 6Q47 11 42 28 38 44 17 44 0 40 6 25 10 14 27 6Z" fill="url(#g)"/><path d="M25 8q4-9 17-4-7 10-17 4" fill="#8ec963"/>',
 pear:'<path d="M23 6q8 0 10 13 1 7 7 12 7 15-16 15T8 31q6-5 7-12Q17 6 23 6Z" fill="url(#g)"/><path d="M24 8q0-8 9-6" stroke="#d3b278" stroke-width="4"/>',
 grape:'<g fill="url(#g)"><circle cx="14" cy="14" r="9"/><circle cx="33" cy="14" r="9"/><circle cx="17" cy="29" r="10"/><circle cx="31" cy="29" r="9"/><circle cx="24" cy="40" r="7"/></g><path d="M24 7q0-7 12-5" stroke="#b8dc82" stroke-width="4"/>',
 cherry:'<circle cx="13" cy="32" r="12" fill="url(#g)"/><circle cx="35" cy="34" r="11" fill="url(#g)"/><path d="M13 23 26 5 35 24M26 5q12-4 17 5" stroke="#9fd77a" stroke-width="3"/>',
 strawberry:'<path d="M24 11Q4 3 5 22 8 37 24 46 40 37 43 22 44 3 24 11Z" fill="url(#g)"/><path d="m24 14-12-9 10 2 3-6 5 7 10-2Z" fill="#a6d16d"/><path d="M13 21h1m10-4h1m10 6h1M19 30h1m11 1h1m-7 7h1" stroke="#fff0ad" stroke-width="3" stroke-linecap="round"/>',
 coin:'<circle cx="24" cy="24" r="19" fill="url(#g)" stroke="#ffe4a0" stroke-width="2"/><path d="m24 12 10 12-10 12-10-12Z" stroke="#fff1c7" stroke-width="2"/>',
 gear:'<path d="M19 4h10l2 7 7-3 7 8-4 7 4 7-7 8-7-3-2 9H19l-2-9-7 3-7-8 4-7-4-7 7-8 7 3Z" fill="url(#g)"/><circle cx="24" cy="24" r="8" fill="#172520"/>',
 bag:'<path d="M10 17h28l5 27H5Z" fill="url(#g)"/><path d="M15 18V13a9 9 0 0 1 18 0v5" stroke="#ffe7af" stroke-width="4"/>'
};
const colors={blade:['#e8e5d3','#677984'],plate:['#9cb88a','#4f754b'],boots:['#eac77c','#886338'],seed:['#ffdf69','#c4852a'],fang:['#bca1df','#573672'],bloom:['#f9b5d3','#a85085'],peel:['#ffce61','#c47d25'],edge:['#fff0a2','#d78a20'],crown:['#ffe2a0','#ab7836'],shell:['#dfb450','#866331'],stride:['#fff29c','#cb9739'],thorn:['#d8ef9c','#54883d'],heart:['#fa91b3','#a93661'],piercer:['#f5d06d','#a66b24'],ward:['#f1d3a1','#805944'],blight:['#e4f275','#81982d'],resolve:['#b4d969','#497a32'],reaper:['#e7cbe9','#79588c'],sour:['#f4e476','#9eae44'],nectar:['#ff9690','#b93f42'],juice:['#b3d7ff','#4c73b9'],mango:['#ffd45c','#e67725'],pear:['#d6e78d','#79a442'],grape:['#c4e577','#61952e'],cherry:['#ff8687','#b92646'],strawberry:['#ff9791','#cf344e'],coin:['#fff1ab','#d29a30'],gear:['#dbc99d','#8b805d'],bag:['#e9cb8c','#9f7640']};
const abilities={Mango:['slash','plate','charge','edge'],Pear:['quake','shell','charge','quake'],Grape:['vines','plate','cluster','crown'],Cherry:['bomb','plate','charge','barrage'],Strawberry:['thorn','bloom','charge','tempest']};
const abilityColors={Mango:['#ffd66f','#b96b24'],Pear:['#c5e58b','#577f3d'],Grape:['#dec4ff','#7052a0'],Cherry:['#ffc17b','#c64b39'],Strawberry:['#ff9aa8','#a92d57']};
let serial=0;
export function icon(key,tint){const id='iconGrad'+(++serial),[a,b]=tint||colors[key]||['#dfd0ab','#82633d'];const shape=(paths[key]||paths.seed).replaceAll('url(#g)','url(#'+id+')');return '<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="none" stroke-linejoin="round" stroke-linecap="round"><defs><linearGradient id="'+id+'" x2=".8" y2="1"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient></defs>'+shape+'</svg>';}
export function abilityIcon(name,slot){return icon(abilities[name]?.[slot]||'slash',abilityColors[name]);}
export function portrait(name){return icon(String(name).toLowerCase());}
export const ITEM_ICON_IDS=Object.freeze(Object.keys(colors).filter(k=>!['mango','pear','grape','cherry','strawberry','coin','gear','bag'].includes(k)));
