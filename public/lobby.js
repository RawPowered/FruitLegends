import {portrait} from './hud-icons.js';
import {portraitPath} from './art-pack.js';
const roster=[
 ['Mango','Fighter','#86602f','Close the distance and overwhelm enemies with decisive blade strikes.'],
 ['Pear','Tank','#516136','Hold the line, absorb pressure and control the fight.'],
 ['Grape','Commander','#574476','Command the battlefield through tactical control and summons.'],
 ['Cherry','Artillery','#743845','Deliver sustained ranged pressure and explosive damage.'],
 ['Strawberry','Duelist','#883b53','Pressure isolated enemies and capitalize on openings.']
];
const $=id=>document.getElementById(id);
let selected=localStorage.getItem('fl.hero')||'Mango';
if(!roster.some(x=>x[0]===selected))selected='Mango';
const cards=new Map(),artStates=new Map();
for(const [name,role,shade,desc] of roster){
 const b=document.createElement('button');b.className='champ';b.style.setProperty('--shade',shade);b.type='button';
 const art=document.createElement('div');art.className='art';art.innerHTML=portrait(name);
 const img=new Image();img.alt='';img.onload=()=>{art.replaceChildren(img);b.classList.add('has-portrait');};img.src=portraitPath(name);
 const cap=document.createElement('div');cap.className='caption';const title=document.createElement('strong');title.textContent=name;const sub=document.createElement('small');sub.textContent=role;const badge=document.createElement('span');badge.className='art-badge';badge.textContent='Checking art';cap.append(title,sub,badge);b.append(art,cap);b.onclick=()=>select(name);$('roster').append(b);cards.set(name,b);
}
function select(name){selected=name;const [,role,,desc]=roster.find(x=>x[0]===name);for(const [key,card] of cards)card.setAttribute('aria-pressed',String(key===name));$('selectedRole').textContent=role;$('selectedName').textContent=name;$('selectedDesc').textContent=desc;$('selectedArt').textContent=artStates.get(name)||'Checking local model status.';localStorage.setItem('fl.hero',name);}
select(selected);
async function inspectArt(){
 let actors={};
 try{const r=await fetch('/art/production/manifest.json',{cache:'no-store'});if(r.ok){const m=await r.json();if(m.schema===1)actors=m.actors||{};}}catch{}
 let staged=0;
 for(const [name] of roster){
  const status=actors[name.toLowerCase()]?.status;
  const state=status==='approved'?'Approved manifest entry':status==='candidate'?'Trial model staged':'Prototype model';
  if(status==='approved'||status==='candidate')staged++;
  artStates.set(name,state+' · actual model validation occurs during match loading.');
  cards.get(name).querySelector('.art-badge').textContent=state;
 }
 $('artSummary').textContent=staged+' / '+roster.length+' champion models staged';
 select(selected);
}
void inspectArt();
$('enter').onclick=()=>{const q=new URLSearchParams({hero:selected,mode:$('format').value,quality:$('quality').value,art:'preview'});const view=$('view').value;if(view)q.set('view',view);location.href='/?'+q;};
