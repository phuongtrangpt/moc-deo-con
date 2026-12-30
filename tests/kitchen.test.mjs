import assert from 'node:assert/strict';import {createServer} from 'node:net';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join,resolve} from 'node:path';import {build} from 'esbuild';
import {VERSION} from '../lib/version.ts';import {initial,apply} from '../lib/domain.ts';import {kitchenTickets} from '../lib/kitchen.ts';import {launch,legacyData,PASSWORD,wait} from './helpers.mjs';
const cooks=id=>id!=='bia',short=t=>t.map(t=>[t.kind+(t.more?'+':''),...t.lines.map(l=>l.qty+' '+l.name+(l.note?' ('+l.note+')':''))].join(' | '));
// What prints after each change
{const s=initial(),u={id:'a',name:'Hoa',role:'admin'};for(const [id,name] of [['pho','Phở'],['ga','Gà'],['bia','Bia']])s.items.push({id,name,price:1000,category:'Món chính',active:true});s.items.push({id:'trung',name:'Trứng',price:500,category:'Topping',active:true});
 const line=(id,itemId,qty,note='',toppings=[])=>({id,itemId,price:1000,qty,note,toppings}),find=id=>s.orders.find(o=>o.id===id);
 const act=a=>{const id=a.orderId||a.order?.id,before=structuredClone(find(id));apply(s,{id:crypto.randomUUID(),...a},u);return ['order','cancel'].includes(a.type)?short(kitchenTickets(before,find(id),cooks,'Hoa','2026-12-30T03:00:00Z')):[]},save=(lines,id='o',tableId='table-1')=>act({type:'order',order:{id,version:find(id)?.version,type:'Tại quầy',tableId,lines}});
 assert.deepEqual(save([line('1','pho',2),line('2','bia',4)]),['ORDER | 2 Phở']);assert.deepEqual(save([line('1','pho',2),line('2','bia',6)]),[],'Drinks and unchanged dishes print nothing');
 assert.deepEqual(save([line('1','pho',3),line('2','bia',6),line('3','ga',1,'cay')]),['ORDER+ | 1 Phở | 1 Gà (cay)']);assert.deepEqual(save([line('1','pho',1),line('3','ga',1,'không cay')]),['CANCEL | 2 Phở','CHANGE | 1 Gà (không cay)']);
 assert.deepEqual(save([line('1','pho',1)]),['CANCEL | 1 Gà (không cay)']);assert.deepEqual(save([line('1','pho',1,'',[{id:'trung'}])]),['CHANGE | 1 Phở']);assert.deepEqual(save([{...line('1','pho',1,'',[{id:'trung'}]),sent:{qty:0,note:'',toppings:[]}}]),[],'The device cannot rewrite what was sent');
 // Splitting and joining tell the kitchen nothing, and later changes still compare correctly
 save([line('1','pho',4,'',[{id:'trung'}])]);act({type:'split',orderId:'o',version:find('o').version,tableId:'table-2',lines:[{id:'1',qty:1}]});const other=s.orders.at(-1);assert.deepEqual([find('o').lines[0].sent.qty,other.lines[0].sent.qty],[3,1]);
 assert.deepEqual(save(other.lines,other.id,'table-2'),[]);apply(s,{id:'j',type:'joinTable',orderId:'o',version:find('o').version,tableId:'table-2'},u);assert.deepEqual(save(find('o').lines),[]);assert.deepEqual(act({type:'cancel',orderId:'o'}),['CANCEL | 3 Phở | 1 Phở']);
 assert.deepEqual(save([line('x','pho',1),line('x','pho',2)],'dup'),['ORDER | 1 Phở | 2 Phở'],'Two lines with one id both print');
}
// The picture: right size, nothing cut off, every Vietnamese letter present
const dir=mkdtempSync(join(tmpdir(),'moc-kitchen-'));
await build({entryPoints:['lib/escpos.ts'],bundle:true,format:'esm',platform:'node',outfile:join(dir,'escpos.mjs')});const {drawTicket,wrap}=await import('file:///'+join(dir,'escpos.mjs').replaceAll('\\','/')),{FONTS}=await import('../lib/kitchen-font.ts');
for(const c of 'ẮẰẲẴẶắằẳẵặẾỀỂỄỆếềểễệỐỒỔỖỘỚỜỞỠỢỨỪỬỮỰỲÝỶỸỴĐđ×»·')for(const f of ['L','M'])assert(FONTS[f].glyphs[c],c);
const ticket={kind:'ORDER',more:true,table:'Bàn 1 + Bàn 2',code:'HD000001',at:'2026-12-30T03:00:00Z',by:'Hoa',lines:[{qty:12,name:'Bò xào thập cẩm rau mùa đĩa to đặc biệt '.repeat(3),toppings:['Trứng'],note:'x'.repeat(90)}]};
/** Reads the bytes the way a printer does. */
function print(b){assert.deepEqual([...b.subarray(0,2)],[27,64]);let i=2,rows=0,width=0;while(b[i]===29&&b[i+1]===118){assert.deepEqual([b[i+2],b[i+3]],[48,0]);const w=b[i+4]+b[i+5]*256,h=b[i+6]+b[i+7]*256;width=w*8;rows+=h;i+=8+w*h}assert.deepEqual([...b.subarray(i)],[29,86,66,0],'Ends with one cut');return {width,rows}}
assert.equal(print(drawTicket(ticket,80).commands()).width,576);assert.equal(print(drawTicket(ticket,58).commands()).width,384);assert(wrap('L','Bò xào thập cẩm rau mùa',300).length>1);assert.equal(wrap('M','x'.repeat(90),200).join(''),'x'.repeat(90));
// Through the server to a stand-in printer
const jobs=[];let mode='ok';const printer=createServer(s=>{let got=Buffer.alloc(0),asked=false;s.on('error',()=>{});s.on('data',d=>{if(!asked&&d[0]===16){asked=true;d=d.subarray(6);if(mode!=='silent')s.write(Buffer.from([0x12,mode==='paper'?0x72:0x12]))}got=Buffer.concat([got,d]);if(mode==='drop'&&got.length>500)s.resetAndDestroy()});s.on('end',()=>{if(got.length)jobs.push(got);s.end()})});
await new Promise(r=>printer.listen(0,'127.0.0.1',r));const at=printer.address().port;legacyData(join(dir,'data'));const PORT='18292',p=launch(process.execPath,[resolve('outputs/Moc_Deo_Con_v'+VERSION+'/server.mjs')],{PORT,MOC_DATA_DIR:join(dir,'data')});
const call=async(body,cookie='')=>{const r=await fetch('http://127.0.0.1:'+PORT+'/api/data',{method:body?'POST':'GET',headers:{Cookie:cookie,'Content-Type':'application/json'},...(body?{body:JSON.stringify({id:crypto.randomUUID(),...body})}:{})}),j=await r.json();return {status:r.status,cookie:r.headers.get('set-cookie')?.split(';')[0],...j}};
const until=async(what,test)=>{for(let i=0;i<200;i++){if(await test())return;await wait(60)}throw Error('Waited for: '+what)},printed=n=>until(n+' tickets, got '+jobs.length,()=>jobs.length>=n);
try{
 await p.until(/SO QUAN v/);const owner=(await call({type:'login',username:'admin',password:PASSWORD})).cookie,L=(id,qty,itemId='pho')=>({id,itemId,qty,price:itemId==='pho'?35000:15000,note:'',toppings:[]});let v=0;const save=async(lines,x={})=>{const r=await call({type:'order',order:{id:'k1',version:v,type:'Tại quầy',tableId:'table-1',lines},...x});assert.equal(r.status,200,r.error);v=r.state.orders.find(o=>o.id==='k1').version;return r};
 await call({type:'item',item:{id:'lau',name:'Lẩu',price:15000,category:'Món chính',active:true},stock:{kind:'RETAIL',baseUnit:'cái'}},owner);
 await save([L('a',1)]);let r=await call({type:'printers',paper:80,kitchen:{on:true,host:'127.0.0.1',port:at}},owner);assert.equal(r.status,200,r.error);assert.equal((await call()).state.settings.kitchen,undefined,'Only the owner sees the address');
 await save([L('a',1)]);await wait(300);assert.equal(jobs.length,0,'Dishes from before are not printed');const once={id:'same-request'};await save([L('a',3)],once);v--;await save([L('a',3)],once);await printed(1);await wait(300);assert.equal(jobs.length,1,'A repeated request prints once');
 await save([L('a',3),L('c',1,'lau')]);await wait(300);assert.equal(jobs.length,1,'Packaged goods stay out of the kitchen');r=await call({type:'item',item:{id:'lau',name:'Lẩu',price:15000,category:'Món chính',active:true},stock:{kind:'RETAIL',baseUnit:'cái'},kitchen:true},owner);assert.equal(r.state.cooks.lau,true);await save([L('a',3),L('c',2,'lau')]);await printed(2);
 // Out of paper: kept, shown, printed once paper is back
 mode='paper';await save([L('a',4),L('c',2,'lau')]);await until('paper warning',async()=>/hết giấy/.test((await call()).state.printJobs[0]?.error||''));assert.equal(jobs.length,2);mode='silent';await printed(3);await until('no more warnings',async()=>!(await call()).state.printJobs.length);
 // Broken off half-way: printed again, marked as a possible copy
 mode='drop';await save([L('a',5),L('c',2,'lau')]);await until('doubt',async()=>(await call()).state.printJobs.length);mode='ok';await printed(4);assert(print(jobs[3]).rows>print(jobs[2]).rows,'Says that it may be a copy');
 // Printer off, then the program is restarted
 await new Promise(r=>{printer.close(r);printer.closeAllConnections?.()});await save([L('a',6),L('c',2,'lau')]);await until('offline warning',async()=>/Không kết nối/.test((await call()).state.printJobs[0]?.error||''));await p.stop();await new Promise(r=>printer.listen(at,'127.0.0.1',r));
 const q=launch(process.execPath,[resolve('outputs/Moc_Deo_Con_v'+VERSION+'/server.mjs')],{PORT,MOC_DATA_DIR:join(dir,'data')});try{await q.until(/SO QUAN v/);await printed(5);assert.equal((await call({type:'printTest'})).status,400);assert.equal((await call({type:'printTest'},owner)).status,200);await printed(6);
  for(const j of jobs)print(j);await call({type:'printers',paper:80,kitchen:{on:false,host:'127.0.0.1',port:at}},owner);await save([L('a',9)]);await wait(300);assert.equal(jobs.length,6,'Off means off')}finally{await q.stop()}
 console.log('PASS: only changes print, once each; tickets survive no paper, a broken connection and a restart');
}finally{await p.stop();printer.close();rmSync(dir,{recursive:true,force:true,maxRetries:10,retryDelay:200})}
