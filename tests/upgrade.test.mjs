import assert from 'node:assert/strict';import {createServer} from 'node:http';import {cpSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs';import {tmpdir} from 'node:os';import {join,resolve} from 'node:path';
import {VERSION} from '../lib/version.ts';import {launch,legacyData,login,rows} from './helpers.mjs';
const app=resolve('outputs/Moc_Deo_Con_v'+VERSION),root=mkdtempSync(join(tmpdir(),'moc-upgrade-')),PORT='18231',running=[];const run=(entry,env={})=>{const p=launch(process.execPath,[entry],{PORT,MOC_INSTALL_ROOT:root,MOC_DATA_DIR:join(root,'data'),...env});running.push(p);return p};
const pointer=()=>readFileSync(join(root,'active.json'),'utf8');
try{
 // As an online update from 0.2.2 leaves it: the old supervisor stays in the root folder.
 cpSync('tests/fixtures/bootstrap-0.2.2.mjs',join(root,'bootstrap.mjs'));mkdirSync(join(root,'.versions'));cpSync(app,join(root,'.versions/'+VERSION),{recursive:true});writeFileSync(join(root,'active.json'),JSON.stringify({version:VERSION,directory:'.versions/'+VERSION,previous:'.'}));
 legacyData(join(root,'data'));const before=rows(join(root,'data')),active=pointer();
 let p=run(join(root,'bootstrap.mjs'));await p.until(/SO QUAN v/);assert.deepEqual(rows(join(root,'data')),before);
 const state=await login(PORT);assert.equal(state.orders[0].total,60000);assert.equal(state.payments[0].amount,20000);assert.equal(state.customers[0].prices.pho,30000);
 assert.equal((await(await fetch('http://127.0.0.1:'+PORT+'/api/health')).json()).app,'moc-deo-con');
 const saved=readdirSync(join(root,'data/backups')).filter(f=>f.includes('truoc-migrate'));assert.equal(saved.length,1);
 for(const entry of [join(root,'bootstrap.mjs'),join(app,'bootstrap.mjs')]){const second=run(entry);assert.equal(await second.done,0,second.log);assert.equal(pointer(),active,'Second launch must not roll back');assert(!/quay lai|quay lại/.test(second.log),second.log)}
 await login(PORT);await p.stop();
 p=run(join(app,'bootstrap.mjs'));await p.until(/SO QUAN v/);assert.equal(readdirSync(join(root,'data/backups')).filter(f=>f.includes('truoc-migrate')).length,1);await p.stop();
 const other=createServer((q,s)=>s.end('another program'));await new Promise(r=>other.listen(Number(PORT),'0.0.0.0',r));
 for(const entry of [join(root,'bootstrap.mjs'),join(app,'bootstrap.mjs')]){p=run(entry);assert.equal(await p.done,2,p.log);assert.equal(pointer(),active,'A busy port must not roll back')}
 await new Promise(r=>{other.close(r);other.closeAllConnections()});
 console.log('PASS: 0.2.2 data opens unchanged after upgrade, backup made once, second launch and busy port never roll back, with old and new supervisors');
}finally{for(const p of running)await p.stop();rmSync(root,{recursive:true,force:true,maxRetries:5,retryDelay:200})}
