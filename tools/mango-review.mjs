// Native browser evidence generator. Run on an isolated art branch after building Mango.
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
const base='http://127.0.0.1:8190',out=process.env.MANGO_REVIEW_DIR||'.local/mango-review';
await mkdir(out,{recursive:true});
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'8190'},stdio:['ignore','pipe','pipe']});
server.stdout.pipe(process.stdout);server.stderr.pipe(process.stderr);
let browser;
try{
 for(let i=0;i<60;i++){try{if((await fetch(base+'/studio.html')).ok)break;}catch{}if(i===59)throw Error('Review server unavailable');await new Promise(r=>setTimeout(r,250));}
 browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1280,height:960},deviceScaleFactor:1}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')console.error(m.text());});
 await page.goto(base+'/studio.html?review=1',{waitUntil:'domcontentloaded',timeout:90000});
 await page.waitForFunction(()=>!!window.__mangoReview,null,{timeout:120000});
 const evidence=[];
 for(const [view,pose,phase] of [['front','idle',.25],['threeQuarter','idle',.25],['rear','idle',.25],['side','idle',.25],['face','idle',.25],['faceThreeQuarter','idle',.25],['faceSide','idle',.25],['game','idle',.25],['threeQuarter','walk',.3],['threeQuarter','attack',.45],['threeQuarter','cast',.5],['rear','walk',.6]]){
 console.log('Capturing '+view+' / '+pose+' / '+phase);const info=await page.evaluate(async ([v,p,t])=>Promise.race([window.__mangoReview.capture(v,p,t),new Promise((_,reject)=>setTimeout(()=>reject(Error('Scene capture timed out')),45000))]),[view,pose,phase]);
 if(!/Golden Blade v14/.test(info.source))throw Error('Unexpected candidate: '+info.source);
 const file=view+'-'+pose+'-'+phase+'.png';await page.screenshot({path:out+'/'+file,timeout:90000});evidence.push({...info,file});await writeFile(out+'/evidence.json',JSON.stringify({evidence,errors},null,2));
 }
 // Capture the actual game scene, not only the studio's isometric camera.
 await page.goto(base+'/?mode=duel&hero=Mango&art=preview&quality=ultra&review=1',{waitUntil:'domcontentloaded',timeout:90000});
 await page.waitForFunction(()=>{const r=window.__mangoMatchReview?.();return !!r&&r.lightingReady&&Math.abs(r.camera[0]-r.position[0])<.6&&Math.abs(r.camera[2]+r.camera[1]-r.position[1])<.6;},null,{timeout:120000});
 const game=await page.evaluate(()=>window.__mangoMatchReview());if(!/Golden Blade v14/.test(game.source)||game.hash!==evidence[0].hash)throw Error('Gameplay candidate does not match studio');
 await page.screenshot({path:out+'/actual-game.png',timeout:90000});
 await writeFile(out+'/evidence.json',JSON.stringify({evidence,game,errors},null,2));
 if(errors.length)throw Error('Browser errors: '+errors.join('; '));
 console.log('Captured '+evidence.length+' actual engine review frames; artistic approval still requires inspection.');
}finally{await browser?.close();server.kill();}
