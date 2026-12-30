import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join,resolve} from 'node:path';
import {VERSION} from '../lib/version.ts';import {vnDay} from '../lib/inventory.ts';import {defaultPermissions} from '../lib/permissions.ts';import {launch,legacyData,PASSWORD} from './helpers.mjs';
const dir=mkdtempSync(join(tmpdir(),'moc-stock-')),PORT='18251',base='http://127.0.0.1:'+PORT+'/api/data';legacyData(join(dir,'data'));
const p=launch(process.execPath,[resolve('outputs/Moc_Deo_Con_v'+VERSION+'/server.mjs')],{PORT,MOC_DATA_DIR:join(dir,'data')});
async function call(cookie,body){const r=await fetch(base+(typeof body==='string'?body:''),{method:typeof body==='object'?'POST':'GET',headers:{Cookie:cookie||'','Content-Type':'application/json'},...(typeof body==='object'?{body:JSON.stringify({id:crypto.randomUUID(),...body})}:{})});return {status:r.status,cookie:r.headers.get('set-cookie')?.split(';')[0],...await r.json()}}
const today=vnDay(new Date().toISOString()),yesterday=vnDay(new Date(Date.now()-864e5).toISOString());
try{
 await p.until(/SO QUAN v/);const owner=(await call('',{type:'login',username:'admin',password:PASSWORD})).cookie;
 const ok=async(b,c=owner)=>{const r=await call(c,b);assert.equal(r.status,200,JSON.stringify(b)+' -> '+r.error);return r.state},fail=async(b,re,c=owner)=>{const r=await call(c,b);assert.equal(r.status,400,JSON.stringify(b));assert.match(r.error,re)};
 const product=(s,id)=>s.inventory.products.find(x=>x.id===id),hand=(s,id)=>product(s,id).onHand;
 let s=(await call(owner)).state;assert.equal(product(s,'pho').kind,'DISH');assert.deepEqual(s.available,{},'Old items sell as before');
 // Goods
 await ok({type:'product',product:{id:'bo',name:'Thịt bò',baseUnit:'g',minStock:1000,units:[{name:'kg',factor:1000}]}});await fail({type:'product',product:{name:'thịt BÒ',baseUnit:'g'}},/đã có/);
 const item=(id,name,price,category='Món chính')=>({id,name,price,category,active:true}),dish=(id,name,qty,category)=>ok({type:'item',item:item(id,name,60000,category),stock:{kind:'DISH',recipe:[{ingredientId:'bo',qty}]}});
 await dish('to','Bò xào đĩa to',300);await dish('nho','Bò xào đĩa nhỏ',150);await dish('them','Thêm thịt',50,'Topping');
 s=await ok({type:'item',item:item('coca','Nước ngọt',12000,'Đồ uống'),stock:{kind:'RETAIL',baseUnit:'lon',minStock:6,units:[{name:'thùng',factor:24}]}});assert.equal(s.items.filter(i=>i.id==='bo').length,0,'Raw material is never a menu item');
 await fail({type:'item',item:item('x','X',1),stock:{kind:'DISH',recipe:[{ingredientId:'to',qty:1}]}},/không hợp lệ/);assert(!(await call(owner)).state.items.some(i=>i.id==='x'),'Item and recipe are saved together or not at all');
 // Purchase: 10 kg becomes 10000 g and reaches the cash book once
 const purchase={id:'buy-1',type:'stockPurchase',day:yesterday,note:'Chợ sáng',method:'cash',recordExpense:true,lines:[{productId:'bo',unit:'kg',qty:10,amount:2500000},{productId:'coca',unit:'thùng',qty:1.5,amount:300000}]};
 await ok(purchase);s=await ok(purchase);assert.equal(hand(s,'bo'),10000);assert.equal(hand(s,'coca'),36);assert.equal(s.expenses.length,1);assert.equal(s.expenses[0].amount,2800000);assert.equal(vnDay(s.expenses[0].at),yesterday);assert.deepEqual([s.available.to,s.available.nho,s.available.coca],[33,66,36]);
 await fail({...purchase,id:'b2',lines:[{productId:'bo',unit:'kg',qty:0.0005,amount:0}]},/lẻ/);await fail({...purchase,id:'b3',lines:[{productId:'to',unit:'phần',qty:1,amount:0}]},/không có trong kho/);await fail({...purchase,id:'b4',day:'2999-01-01'},/Ngày/);
 // Sale: only when paid, once, with toppings, retail one to one
 const line=(itemId,qty,price,toppings=[])=>({itemId,qty,price,note:'',toppings});
 s=await ok({type:'order',order:{id:'mix',type:'Mang đi',lines:[line('to',1,60000,[{id:'them'}]),line('nho',1,60000),line('coca',2,12000)]}});assert.equal(hand(s,'bo'),10000);
 const pay={id:'pay-1',type:'checkout',orderId:'mix',version:1,cash:204000,bank:0};s=await ok(pay);assert.equal(hand(s,'bo'),9500);assert.equal(hand(s,'coca'),34);s=await ok(pay);assert.equal(hand(s,'bo'),9500,'Repeated request');await fail({...pay,id:'pay-2'},/đã thanh toán/);
 // Debt also takes stock; stock may go negative; items without a recipe take nothing
 await ok({type:'order',order:{id:'debt',type:'Mang đi',customerId:'c1',lines:[line('coca',40,12000),line('pho',3,30000)]}});s=await ok({type:'checkout',orderId:'debt',version:1,cash:0,bank:0});assert.equal(hand(s,'coca'),-6);assert.equal(s.available.coca,0);
 // Two devices paying at once: stock follows only what was saved
 await ok({type:'order',order:{id:'r1',type:'Mang đi',lines:[line('nho',1,60000)]}});await ok({type:'order',order:{id:'r2',type:'Mang đi',lines:[line('nho',1,60000)]}});
 const both=await Promise.all(['r1','r2'].map(id=>call(owner,{type:'checkout',orderId:id,version:1,cash:60000,bank:0})));const paidCount=both.filter(r=>r.status===200).length;assert(paidCount>=1&&both.every(r=>[200,409].includes(r.status)));s=(await call(owner)).state;assert.equal(hand(s,'bo'),9500-150*paidCount);
 for(const o of s.orders.filter(o=>o.status==='open'))s=await ok({type:'checkout',orderId:o.id,version:o.version,cash:o.total,bank:0});assert.equal(hand(s,'bo'),9200);
 // Waste and count
 await fail({type:'stockWaste',day:today,note:'',lines:[{productId:'bo',unit:'g',qty:50}]},/lý do/);s=await ok({type:'stockWaste',day:today,note:'Hỏng',lines:[{productId:'bo',unit:'g',qty:50}]});assert.equal(hand(s,'bo'),9150);
 await fail({type:'stockCount',note:'',lines:[{productId:'bo',unit:'kg',qty:9,expected:9200}]},/vừa thay đổi/);s=await ok({type:'stockCount',note:'Cuối ngày',lines:[{productId:'bo',unit:'kg',qty:9,expected:9150},{productId:'coca',unit:'lon',qty:0,expected:-6}]});assert.equal(hand(s,'bo'),9000);assert.equal(hand(s,'coca'),0);
 // History survives a recipe change; locked units
 s=await ok({type:'item',item:item('to','Bò xào đĩa to',60000),stock:{kind:'DISH',recipe:[{ingredientId:'bo',qty:500}]}});assert.equal(hand(s,'bo'),9000);assert(product(s,'bo').locked);await fail({type:'product',product:{id:'bo',name:'Thịt bò',baseUnit:'quả'}},/đơn vị gốc/);
 // Report
 let r=await call(owner,'?view=stock-report&from='+today+'&to='+today),bo=r.rows.find(x=>x.productId==='bo');assert.deepEqual([bo.name,bo.opening,bo.purchased,bo.sold,bo.wasted,bo.counted,bo.closing],['Thịt bò',10000,0,800,50,-150,9000]);
 for(const x of r.rows)assert.equal(x.opening+x.purchased-x.sold-x.wasted+x.counted,x.closing);
 r=await call(owner,'?view=stock-report&from='+yesterday+'&to='+yesterday);bo=r.rows.find(x=>x.productId==='bo');assert.deepEqual([bo.opening,bo.purchased,bo.purchaseAmount,bo.closing],[0,10000,2500000,10000]);assert.equal((await call(owner,'?view=stock-report&from=x&to='+today)).status,400);
 // Reversal: once, cash book balanced
 let docs=(await call(owner,'?view=stock-documents&from='+yesterday+'&to='+today)).documents;assert.equal(docs.length,3);const buy=docs.find(d=>d.type==='PURCHASE');assert.equal(buy.code,'PN000001');assert.equal(buy.lines.find(l=>l.name==='Thịt bò').entered,'10 kg');
 s=await ok({type:'stockReverse',documentId:buy.id});assert.equal(hand(s,'bo'),-1000);assert.equal(s.expenses.reduce((v,e)=>v+(e.direction==='in'?e.amount:-e.amount),0),0);await fail({type:'stockReverse',documentId:buy.id},/đã được đảo/);
 docs=(await call(owner,'?view=stock-documents&from='+yesterday+'&to='+today)).documents;const back=docs.find(d=>d.type==='REVERSAL');assert.equal(back.reversesCode,'PN000001');assert(docs.find(d=>d.id===buy.id).reversed);await fail({type:'stockReverse',documentId:back.id},/Không tìm thấy/);
 // Permissions
 const staff=async(username,extra)=>{await ok({type:'user',user:{name:username,username,password:'StaffOnly-1',role:'staff',active:true,permissions:{...defaultPermissions(),...extra}}});return (await call('',{type:'login',username,password:'StaffOnly-1'})).cookie};
 const seller=await staff('seller',{}),keeper=await staff('keeper',{receiveStock:true});let v=await call(seller);assert.equal(v.state.inventory,undefined);assert.equal(v.state.available.coca,-0+Math.max(0,-36));assert.equal((await call(seller,'?view=stock-report&from='+today+'&to='+today)).status,403);
 await fail({...purchase,id:'s1',recordExpense:false},/chưa được cấp quyền/,seller);await fail({...purchase,id:'k1'},/chưa được cấp quyền/,keeper);await ok({...purchase,id:'k2',recordExpense:false},keeper);await fail({type:'stockWaste',day:today,note:'x',lines:[{productId:'bo',unit:'g',qty:1}]},/chưa được cấp quyền/,keeper);assert((await call(keeper)).state.inventory);
 await ok({type:'order',order:{id:'staff-sale',type:'Mang đi',lines:[line('coca',1,12000)]}},seller);await ok({type:'checkout',orderId:'staff-sale',version:1,cash:12000,bank:0},seller);
 // Balances always equal the ledger
 const db=new DatabaseSync(join(dir,'data/moc-deo-con.sqlite'));assert.deepEqual(db.prepare('SELECT b.product_id FROM stock_balances b WHERE b.qty<>(SELECT sum(qty) FROM inventory_transactions t WHERE t.product_id=b.product_id)').all(),[]);assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);db.close();
 console.log('PASS: goods and recipes, kg to g, cash book link, paid orders take stock once, toppings, retail, debt, negative stock, concurrent checkout, waste, count, report, reversal, permissions, balances match ledger');
}finally{await p.stop();rmSync(dir,{recursive:true,force:true,maxRetries:8,retryDelay:200})}
