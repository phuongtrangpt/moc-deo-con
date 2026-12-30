import assert from 'node:assert/strict';import {createServer} from 'node:http';import {copyFileSync,cpSync,existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs';import {tmpdir} from 'node:os';import {join,resolve} from 'node:path';
import {VERSION} from '../lib/version.ts';import {launch,legacyData,login,rows,wait} from './helpers.mjs';
const exe=resolve('outputs/MocDeoCon.exe');
if(process.platform!=='win32'||!existsSync(exe)){if(process.env.MOC_REQUIRE_EXE)throw Error('Missing '+exe);console.log('SKIP: MocDeoCon.exe is not built (npm run build:exe on Windows)');process.exit(0)}
const running=[],folders=[],folder=n=>{const d=mkdtempSync(join(tmpdir(),'Mốc Đèo Cón '+n+' '));folders.push(d);copyFileSync(exe,join(d,'MocDeoCon.exe'));return d};
const run=(d,PORT,env={})=>{const p=launch(join(d,'MocDeoCon.exe'),[],{PORT,MOC_NEW_SHOP:'1',...env});running.push(p);return p};const active=d=>JSON.parse(readFileSync(join(d,'active.json'),'utf8')).directory;const current='.versions/'+VERSION;
async function fresh(){
 const d=folder('A'),PORT='18241';let p=run(d,PORT,{MOC_NEW_SHOP:''});assert.equal(await p.done,3,p.log);assert.deepEqual(readdirSync(d),['MocDeoCon.exe'],'Nothing is created without confirmation');
 const many=[1,2,3].map(()=>run(d,PORT));const winner=await Promise.any(many.map(async q=>{await q.until(/SO QUAN v/);return q}));for(const q of many)if(q!==winner){assert.equal(await q.done,0,q.log);assert.match(q.log,/Mở trang bán hàng|đang được mở/)}
 assert(existsSync(join(d,'data/moc-deo-con.sqlite')));p=run(d,PORT);assert.equal(await p.done,0,p.log);assert.equal(active(d),current);
 winner.kill('SIGKILL');await winner.done;await wait(800);await assert.rejects(fetch('http://127.0.0.1:'+PORT),'Server stops with the exe');p=run(d,PORT);await p.until(/SO QUAN v/);
}
async function upgrade(){
 const d=folder('B'),PORT='18242';legacyData(join(d,'data'));const before=rows(join(d,'data'));writeFileSync(join(d,'server.mjs'),'setInterval(()=>{},1000)');
 let p=run(d,PORT,{MOC_NEW_SHOP:''});await p.until(/SO QUAN v/);assert.deepEqual(rows(join(d,'data')),before);assert.equal((await login(PORT)).orders[0].code,'HD000007');assert.equal(readdirSync(join(d,'data/backups')).filter(f=>f.includes('truoc-migrate')).length,1);await p.stop();
 // A newer online update wins over the version inside the exe; if it is broken, it rolls back.
 const newer=join(d,'.versions/9.0.0');cpSync(join(d,current),newer,{recursive:true});writeFileSync(join(newer,'version.json'),JSON.stringify({version:'9.0.0'}));writeFileSync(join(d,'active.json'),JSON.stringify({directory:'.versions/9.0.0',previous:current}));
 p=run(d,PORT);await p.until(/SO QUAN v9\.0\.0/);await p.stop();writeFileSync(join(newer,'server.mjs'),'throw Error("broken release")');p=run(d,PORT);await p.until(new RegExp('SO QUAN v'+VERSION.replaceAll('.','\\.')));assert.equal(active(d),current);assert.equal((await login(PORT)).payments[0].amount,20000);
}
async function busy(){const d=folder('C'),PORT='18243',s=createServer((q,r)=>r.end('x'));await new Promise(r=>s.listen(Number(PORT),'0.0.0.0',r));const p=run(d,PORT);assert.equal(await p.done,2,p.log);assert.deepEqual(readdirSync(d),['MocDeoCon.exe']);s.closeAllConnections();s.close()}
try{await Promise.all([fresh(),upgrade(),busy()]);console.log('PASS: exe asks before a new shop, single instance, recovery after a crash, 0.2.2 data kept, online update wins, broken update rolls back, busy port')}
finally{for(const p of running)await p.stop();for(const d of folders)rmSync(d,{recursive:true,force:true,maxRetries:10,retryDelay:200})}
