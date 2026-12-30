import assert from 'node:assert/strict';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join,resolve} from 'node:path';
import {VERSION} from '../lib/version.ts';import {initial,apply,orderAt,sum} from '../lib/domain.ts';import {defaultPermissions} from '../lib/permissions.ts';import {launch,legacyData,PASSWORD} from './helpers.mjs';
// Rules
{const s=initial(),u={id:'a',name:'Lan',role:'admin'},run=a=>apply(s,{id:crypto.randomUUID(),...a},u),at=n=>orderAt(s.orders,'table-'+n),line=(qty,extra={})=>({itemId:'pho',price:35000,qty,note:'',toppings:[],...extra});
 const order=(o,lines,extra={})=>run({type:'order',order:{id:o.id,version:o.version,type:'Tại quầy',tableId:o.tableId,customerId:o.customerId,lines,...extra}}),money=()=>s.orders.filter(o=>o.status==='open').reduce((v,o)=>v+o.total,0),qty=o=>o.lines.map(l=>l.qty);
 run({type:'item',item:{id:'pho',name:'Phở',price:35000,category:'Món chính',active:true}});run({type:'customer',customer:{id:'k1',name:'Khách 1',phone:''}});run({type:'customer',customer:{id:'k2',name:'Khách 2',phone:''}});
 // Open, order, close an empty table
 run({type:'openTable',tableId:'table-1'});assert.deepEqual([at(1).openedBy,at(1).lines.length,at(1).total],['Lan',0,0]);assert.throws(()=>run({type:'openTable',tableId:'table-1'}),/đang có khách/);assert.throws(()=>run({type:'checkout',orderId:at(1).id,version:1,cash:0,bank:0}),/chưa có món/);
 run({type:'openTable',tableId:'table-9'});run({type:'closeTable',orderId:at(9).id,version:1});assert.equal(at(9),undefined);
 order(at(1),[line(2)]);assert.equal(at(1).code,'HD000001');assert.throws(()=>run({type:'closeTable',orderId:at(1).id,version:2}),/đã gọi món/);
 // Join an empty table and one with its own order: one bill, every table still occupied
 run({type:'joinTable',orderId:at(1).id,version:2,tableId:'table-2'});run({type:'openTable',tableId:'table-3'});order(at(3),[line(3)]);const third=at(3);
 run({type:'joinTable',orderId:at(1).id,version:3,tableId:'table-3'});const o=at(1);assert(at(2)===o&&at(3)===o);assert.equal(o.tableName,'Bàn 1 + Bàn 2 + Bàn 3');assert.equal(o.total,175000);assert.deepEqual(o.lines.map(l=>l.tableId),['table-1','table-3']);assert.deepEqual([third.status,third.mergedInto],['merged',o.code]);
 assert.throws(()=>run({type:'joinTable',orderId:o.id,version:o.version,tableId:'table-3'}),/đã nằm trong đơn/);assert.throws(()=>run({type:'joinTable',orderId:o.id,version:1,tableId:'table-4'}),/vừa thay đổi/);
 for(const n of [2,3]){assert.throws(()=>run({type:'order',order:{id:'n',type:'Tại quầy',tableId:'table-'+n,lines:[line(1)]}}),/Bàn đã có đơn/);assert.throws(()=>run({type:'table',table:{id:'table-'+n,name:'Bàn '+n,active:false}}),/đang phục vụ/)}
 // Editing a shared bill keeps the tables and who ordered what
 order(o,[...o.lines,line(1,{tableId:'table-2'}),line(1,{tableId:'table-7'})]);let j=at(1);assert.deepEqual(j.lines.map(l=>l.tableId),['table-1','table-3','table-2','table-1']);assert.equal(j.tables.length,2);assert.equal(j.openedBy,'Lan');assert.throws(()=>order(j,j.lines,{type:'Mang đi'}),/tách bàn trước/);
 run({type:'move',orderId:j.id,version:j.version,tableId:'table-5'});j=at(5);assert.equal(at(1),undefined);assert.equal(j.tableName,'Bàn 5 + Bàn 2 + Bàn 3');assert.equal(j.lines[0].tableId,'table-5');
 // Undo a wrong join: the table leaves with its own dishes
 const before=money();run({type:'split',orderId:j.id,version:j.version,tableId:'table-3',lines:j.lines.filter(l=>l.tableId==='table-3').map(l=>({id:l.id,qty:l.qty}))});assert.deepEqual(qty(at(3)),[3]);assert.equal(at(3).total,105000);assert.notEqual(at(3).id,j.id);assert.equal(j.tableName,'Bàn 5 + Bàn 2');assert.equal(money(),before,'Splitting never changes the money');
 run({type:'split',orderId:j.id,version:j.version,tableId:'table-2',lines:[]});assert.equal(at(2),undefined);assert.equal(j.tableName,'Bàn 5');assert(j.lines.every(l=>l.tableId==='table-5'));
 // Split dishes to a free table and to a bill of its own
 const l=j.lines[0];run({type:'split',orderId:j.id,version:j.version,tableId:'table-6',lines:[{id:l.id,qty:1}]});assert.deepEqual(qty(at(6)),[1]);assert.equal(j.lines[0].qty,1);run({type:'split',orderId:j.id,version:j.version,tableId:'',lines:[{id:l.id,qty:1}]});assert.equal(s.orders.filter(x=>x.status==='open'&&!x.tableId).length,1);assert.equal(money(),before);assert(s.orders.filter(x=>x.status==='open').every(x=>x.total===sum(x.lines)));
 const bad=(a,re)=>assert.throws(()=>run({type:'split',orderId:j.id,version:j.version,...a}),re),first=j.lines[0];bad({tableId:'table-6',lines:[{id:first.id,qty:1}]},/đang có khách/);bad({tableId:'table-8',lines:[]},/Chọn món/);bad({tableId:'table-8',lines:j.lines.map(l=>({id:l.id,qty:l.qty}))},/để lại/);for(const lines of [[{id:first.id,qty:0}],[{id:first.id,qty:99}],[{id:first.id,qty:1.5}],[{id:'x',qty:1}],[{id:first.id,qty:1},{id:first.id,qty:1}]])bad({tableId:'table-8',lines},/không hợp lệ/);assert.equal(money(),before,'A refused split changes nothing');
 // Customers: different ones never share a bill, an empty table takes over the customer
 order(at(3),at(3).lines,{customerId:'k1'});order(at(6),at(6).lines,{customerId:'k2'});assert.throws(()=>run({type:'joinTable',orderId:at(3).id,version:at(3).version,tableId:'table-6'}),/khác khách hàng/);
 run({type:'openTable',tableId:'table-8'});run({type:'joinTable',orderId:at(8).id,version:1,tableId:'table-3'});assert.equal(at(8).customerId,'k1');assert.equal(at(3),at(8));
 // Paying frees every table of the bill
 const p=at(8);run({type:'checkout',orderId:p.id,version:p.version,cash:p.total,bank:0});assert(!at(8)&&!at(3));
}
// Codes on the tables, through the server
const dir=mkdtempSync(join(tmpdir(),'moc-table-')),PORT='18281',root='http://127.0.0.1:'+PORT;legacyData(join(dir,'data'));const p=launch(process.execPath,[resolve('outputs/Moc_Deo_Con_v'+VERSION+'/server.mjs')],{PORT,MOC_DATA_DIR:join(dir,'data')});
const call=async(body,cookie='')=>{const r=await fetch(root+'/api/data',{method:body?'POST':'GET',headers:{Cookie:cookie,'Content-Type':'application/json'},...(body?{body:JSON.stringify({id:crypto.randomUUID(),...body})}:{})});return {status:r.status,cookie:r.headers.get('set-cookie')?.split(';')[0],...await r.json()}};
try{
 await p.until(/SO QUAN v/);assert.match(await(await fetch(root+'/scan?table=abc')).text(),/id="root"/);
 const owner=(await call({type:'login',username:'admin',password:PASSWORD})).cookie;await call({type:'table',table:{id:'table-2',name:'Bàn 2',active:true}},owner);let r=await call({type:'tableQr'},owner);assert.equal(r.status,200,r.error);const codes=r.state.tableQr;assert.equal(new Set(Object.values(codes)).size,r.state.tables.length);assert(Object.values(codes).every(c=>/^[a-f0-9]{20}$/.test(c)));
 assert.deepEqual((await call({type:'tableQr'},owner)).state.tableQr,codes,'Printing again keeps the codes');
 await call({type:'user',user:{name:'Hoa',username:'nhanvien',password:'StaffOnly-1',role:'staff',active:true,permissions:defaultPermissions()}},owner);const staff=(await call({type:'login',username:'nhanvien',password:'StaffOnly-1'})).cookie;
 // Not without signing in, even on the shop computer; and the codes are only sent to whoever prints them
 assert.equal((await call({type:'scanTable',token:codes['table-1']})).status,401);assert.equal((await call()).state.tableQr,undefined);assert.equal((await call(null,staff)).state.tableQr,undefined);assert.equal((await call({type:'tableQr'},staff)).status,400);for(const token of ['table-1','0'.repeat(20),"' OR 1=1",null])assert.equal((await call({type:'scanTable',token},staff)).status,400);
 // Scan: opens, reopens without a second order, then joins
 const scan={id:'scan-1',type:'scanTable',token:codes['table-1']};r=await call(scan,staff);assert.equal(r.status,200,r.error);assert.equal(r.tableId,'table-1');let o=orderAt(r.state.orders,'table-1');assert.deepEqual([o.openedBy,o.lines.length],['Hoa',0]);r=await call(scan,staff);assert.equal(r.state.orders.filter(x=>x.status==='open').length,1);r=await call({type:'scanTable',token:codes['table-1']},staff);assert.equal(orderAt(r.state.orders,'table-1').id,o.id);
 r=await call({type:'scanTable',token:codes['table-2'],orderId:o.id,version:o.version},staff);assert.equal(r.status,200,r.error);o=orderAt(r.state.orders,'table-2');assert.equal(o.tableName,'Bàn 1 + Bàn 2');
 // A new code replaces the old one
 r=await call({type:'tableQr',tableId:'table-1'},owner);assert.notEqual(r.state.tableQr['table-1'],codes['table-1']);assert.equal(r.state.tableQr['table-2'],codes['table-2']);assert.equal((await call({type:'scanTable',token:codes['table-1']},staff)).status,400);assert.equal((await call({type:'scanTable',token:r.state.tableQr['table-1']},staff)).status,200);
 console.log('PASS: open, join, split and pay shared tables; table codes need sign-in and can be replaced');
}finally{await p.stop();rmSync(dir,{recursive:true,force:true,maxRetries:10,retryDelay:200})}
