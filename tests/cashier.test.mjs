import assert from 'node:assert/strict';import {networkInterfaces,tmpdir} from 'node:os';import {existsSync,mkdtempSync,readdirSync,rmSync} from 'node:fs';import {join,resolve} from 'node:path';
import {VERSION} from '../lib/version.ts';import {initial,apply,orderAt} from '../lib/domain.ts';import {defaultPermissions} from '../lib/permissions.ts';import {billBarcode,readBill} from '../lib/barcode.ts';import {vietQr} from '../lib/vietqr.ts';import {launch,legacyData,PASSWORD} from './helpers.mjs';
// Bank QR and bill barcode
{const crc=t=>{let c=0xffff;for(const b of Buffer.from(t)){c^=b<<8;for(let i=0;i<8;i++)c=c&0x8000?(c<<1^0x1021)&0xffff:c<<1&0xffff}return c.toString(16).toUpperCase().padStart(4,'0')};assert.equal(crc('123456789'),'29B1');
 const q=vietQr('0000000000',85000,'HD000123');assert.equal(q.slice(-4),crc(q.slice(0,-4)));assert.match(q,/^000201010212.*0006970422.*0208QRIBFTTA53037045405850005802VN62120808HD0001236304/);
 const code=billBarcode({code:'HD000123',prints:2});assert.match(code,/^29\d{11}$/);assert.deepEqual(readBill(code),{code:'HD000123',prints:2});assert.deepEqual(readBill(billBarcode({code:'HD1234567',prints:1002})),{code:'HD1234567',prints:2});for(const bad of ['8934563138165','2900001230021',code.slice(0,12),'ORD-000123'])assert.equal(readBill(bad),null)}
// Rules
{const s=initial(),owner={id:'a',name:'Chủ',role:'admin'},staff={id:'b',name:'Hoa',role:'staff',permissions:{...defaultPermissions(),cancelOrder:true}},run=(a,u=owner)=>apply(s,{id:crypto.randomUUID(),...a},u),at=n=>orderAt(s.orders,'table-'+n),line=(qty,x={})=>({id:'l'+qty,itemId:'pho',price:35000,qty,note:'',toppings:[],...x});
 run({type:'item',item:{id:'pho',name:'Phở',price:35000,category:'Món chính',active:true}});const save=(n,lines,extra={},u=staff)=>{const o=at(n);run({type:'order',...extra,order:{id:o?.id||'o'+n,version:o?.version,type:'Tại quầy',tableId:'table-'+n,lines}},u)},act=(type,n,extra={},u=staff)=>run({type,orderId:at(n).id,version:at(n).version,...extra},u);
 for(const n of [1,2,3]){save(n,[line(n)]);act('requestBill',n);assert.equal(at(n).billing.state,'CHO_THANH_TOAN')}
 // Several tables wait at once; printing neither pays nor closes, and does not disturb the phone's copy of the order
 const v=at(1).version;act('printBill',1);act('printBill',2);assert.deepEqual([1,2,3].map(n=>at(n).billing.state),['DA_IN_TAM_TINH','DA_IN_TAM_TINH','CHO_THANH_TOAN']);assert.equal(at(1).version,v);assert.equal(at(1).status,'open');assert.equal(s.payments.length,0);
 act('printBill',1);assert.equal(at(1).prints,1,'Same content, same barcode');act('requestBill',1);assert.equal(at(1).billing.state,'DA_IN_TAM_TINH');
 // More dishes after printing: that sheet is outdated
 save(1,[line(1),line(5)]);assert.equal(at(1).billing,undefined);assert.equal(at(1).prints,1);act('printBill',1);assert.equal(at(1).prints,2);
 save(1,[line(1,{note:'ít cay'}),line(5)]);assert.equal(at(1).billing.state,'DA_IN_TAM_TINH','A note changes no money');save(1,[line(1)],{atCounter:true});assert.equal(at(1).billing.state,'CHO_THANH_TOAN','A correction at the counter stays in the queue');
 act('checkout',2,{cash:70000,bank:0});assert.equal(at(2),undefined);assert.equal(s.orders.find(o=>o.id==='o2').billing,undefined);assert.throws(()=>run({type:'checkout',orderId:'o2',version:1,cash:70000,bank:0}),/đã thanh toán/);assert.throws(()=>run({type:'requestBill',orderId:'o2',version:2}),/vừa thay đổi/);
 act('joinTable',1,{tableId:'table-3'});assert.equal(at(3).billing,undefined);assert.equal(at(3),at(1));
 // Tables open by their code only
 run({type:'qrOpen',required:true});assert.throws(()=>run({type:'qrOpen',required:false},staff),/chủ quán/);const no=/mã QR/;
 assert.throws(()=>run({type:'openTable',tableId:'table-5'},staff),no);assert.throws(()=>save(5,[line(1)]),no);assert.throws(()=>act('joinTable',1,{tableId:'table-5'}),no);assert.equal(at(5),undefined);
 run({type:'openTable',tableId:'table-5',viaQr:true},staff);act('joinTable',1,{tableId:'table-6',viaQr:true});run({type:'openTable',tableId:'table-7'});save(7,[line(1),line(2)]);
 act('move',7,{tableId:'table-8'});act('split',8,{tableId:'table-9',lines:[{id:'l1',qty:1}]});assert(at(8)&&at(9),'Guests already seated may be moved by hand');run({type:'order',order:{id:'away',type:'Mang đi',lines:[line(1)]}},staff);
 // Printer settings
 for(const host of ['8.8.8.8','example.com','192.168.1.999','172.32.0.1','']) assert.throws(()=>run({type:'printers',paper:80,kitchen:{on:true,host}}),/IP/);run({type:'printers',paper:58,kitchen:{on:true,host:'192.168.1.200'}});assert.deepEqual([s.settings.paper,s.settings.kitchen.port],[58,9100]);run({type:'order',order:{id:'x',type:'Mang đi',lines:[line(1)]}});assert.equal(s.orders.at(-1).shop.kitchen,undefined);
}
// Devices, approval and pictures through the server
const dir=mkdtempSync(join(tmpdir(),'moc-cashier-')),PORT='18291',data=join(dir,'data');legacyData(data);const p=launch(process.execPath,[resolve('outputs/Moc_Deo_Con_v'+VERSION+'/server.mjs')],{PORT,MOC_DATA_DIR:data});
const lan=Object.entries(networkInterfaces()).flatMap(([,l])=>l).find(n=>n.family==='IPv4'&&!n.internal&&!n.address.startsWith('169.254.'))?.address;
const call=async(body,cookie='',host='127.0.0.1',path='/api/data')=>{const r=await fetch('http://'+host+':'+PORT+path,{method:body?'POST':'GET',headers:{Cookie:cookie,'Content-Type':'application/json'},...(body?{body:JSON.stringify({id:crypto.randomUUID(),...body})}:{})});return {status:r.status,cookie:r.headers.get('set-cookie')?.split(';')[0],...await r.json()}};
try{
 await p.until(/SO QUAN v/);const owner=(await call({type:'login',username:'admin',password:PASSWORD})).cookie,line={itemId:'pho',qty:2,price:35000,note:'',toppings:[]},user=(name,permissions)=>call({type:'user',user:{name,username:name,password:'StaffOnly-1',role:'staff',active:true,permissions:{...defaultPermissions(),...permissions}}},owner);
 await user('hoa',{});await user('thungan',{cashier:true});await user('ducno',{allowDebt:true});const sign=async(username,host)=>(await call({type:'login',username,password:'StaffOnly-1'},'',host)).cookie;let r;
 const order=async(id,cookie,host)=>(await call({type:'order',order:{id,type:'Mang đi',lines:[line]}},cookie,host)).state.orders.find(o=>o.id===id);
 if(lan){ // a phone
  const hoa=await sign('hoa',lan),o=await order('p1',hoa,lan);for(const type of ['checkout','printBill','debt']){r=await call({type,orderId:'p1',version:1,cash:70000,bank:0,atCounter:true},hoa,lan);assert.equal(r.status,403,type)}
  r=await call({type:'requestBill',orderId:'p1',version:o.version},hoa,lan);assert.equal(r.status,200,r.error);assert.equal(r.state.cashier,false);r=await call();assert.equal(r.state.orders.find(o=>o.id==='p1').billing.by,'hoa');assert.equal(r.state.cashier,true);
  r=await call({type:'openTable',tableId:'table-1',viaQr:true},hoa,lan);assert.equal(r.status,200);await call({type:'qrOpen',required:true},owner);await call({type:'table',table:{id:'table-2',name:'Bàn 2',active:true}},owner);assert.equal((await call({type:'openTable',tableId:'table-2',viaQr:true},hoa,lan)).status,400,'The request cannot claim to be a scan');
  const code=(await call({type:'tableQr'},owner)).state.tableQr['table-2'];r=await call({type:'scanTable',token:code},hoa,lan);assert.equal(r.status,200,r.error);
  const cashier=await sign('thungan',lan);r=await call({type:'checkout',orderId:'p1',version:o.version,cash:70000,bank:0},cashier,lan);assert.equal(r.status,200,r.error);
 }else console.log('No network: device rules not tried');
 // On credit at the counter, with someone's approval
 await call({type:'order',order:{id:'d1',customerId:'c1',type:'Mang đi',lines:[{...line,price:30000}]}});const pay={type:'checkout',orderId:'d1',version:1,cash:0,bank:0};
 assert.match((await call(pay)).error,/nợ/);assert.match((await call({...pay,approval:{username:'ducno',password:'wrong-one'}})).error,/không đúng/);assert.match((await call({...pay,approval:{username:'hoa',password:'StaffOnly-1'}})).error,/chưa được cấp quyền/);r=await call({...pay,approval:{username:'ducno',password:'StaffOnly-1'}});assert.equal(r.status,200,r.error);assert.equal(r.state.orders.find(o=>o.id==='d1').status,'completed');
 r=await call(null,owner);assert(r.state.audit.some(a=>/ducno duyệt nợ/.test(a.by)));assert(!JSON.stringify(r.state).includes('StaffOnly-1'));
 // A screen that is up to date gets a short answer
 assert.deepEqual(Object.keys(await call(null,owner,'127.0.0.1','/api/data?tag='+encodeURIComponent(r.tag))).sort(),['cookie','same','status']);await order('t1');assert((await call(null,owner,'127.0.0.1','/api/data?tag='+encodeURIComponent(r.tag))).state);
 // Pictures
 const root='http://127.0.0.1:'+PORT,put=async(bytes,cookie=owner,item='pho')=>{const r=await fetch(root+'/api/image?item='+item,{method:'POST',headers:{Cookie:cookie},body:bytes});return {status:r.status,...await r.json().catch(()=>({}))}},jpg=n=>Buffer.concat([Buffer.from([0xff,0xd8,0xff,0xe0]),Buffer.alloc(n,1)]),folder=join(data,'uploads/items');
 assert.equal((await put(jpg(9),'')).status,403);assert.equal((await put(jpg(9),owner,'none')).status,404);assert.equal((await put(Buffer.from('<svg onload=alert(1)>')) ).status,400);assert.equal((await put(jpg(300000))).status,413);
 const first=await put(jpg(40000));assert.equal(first.status,200,first.error);assert.equal((await call()).state.images.pho,first.image);const got=await fetch(root+'/uploads/items/'+first.image);assert.equal(got.headers.get('content-type'),'image/jpeg');assert.equal((await got.arrayBuffer()).byteLength,40004);
 for(const path of ['../../moc-deo-con.sqlite','..%2f..%2fmoc-deo-con.sqlite','x.jpg'])assert.equal((await fetch(root+'/uploads/items/'+path)).status,404);
 const second=await put(Buffer.concat([Buffer.from('RIFF\0\0\0\0WEBPVP8 '),Buffer.alloc(99)]));assert.match(second.image,/webp$/);assert.deepEqual(readdirSync(folder),[second.image]);await put(Buffer.alloc(0));assert.deepEqual(readdirSync(folder),[]);assert.equal((await call()).state.images.pho,undefined);
 const kept=await put(jpg(500));await p.stop();const q=launch(process.execPath,[resolve('outputs/Moc_Deo_Con_v'+VERSION+'/server.mjs')],{PORT,MOC_DATA_DIR:data});await q.until(/SO QUAN v/);assert(existsSync(join(data,'backups/uploads/items',kept.image)),'Pictures are backed up');await q.stop();
 console.log('PASS: tables queue for payment, outdated bills, tables open by code, money only at the counter, approved credit, pictures');
}finally{await p.stop();rmSync(dir,{recursive:true,force:true,maxRetries:10,retryDelay:200})}
