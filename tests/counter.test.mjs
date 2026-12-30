import assert from 'node:assert/strict';import {request} from 'node:http';import {networkInterfaces} from 'node:os';import {isThisMachine} from '../lib/local.ts';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join,resolve} from 'node:path';
import {VERSION} from '../lib/version.ts';import {launch,legacyData,PASSWORD} from './helpers.mjs';
const dir=mkdtempSync(join(tmpdir(),'moc-counter-')),PORT='18271',root='http://127.0.0.1:'+PORT;legacyData(join(dir,'data'));
const p=launch(process.execPath,[resolve('outputs/Moc_Deo_Con_v'+VERSION+'/server.mjs')],{PORT,MOC_DATA_DIR:join(dir,'data')});
const call=async(body,cookie='',path='/api/data')=>{const r=await fetch(root+path,{method:body?'POST':'GET',headers:{Cookie:cookie,'Content-Type':'application/json'},...(body?{body:JSON.stringify({id:crypto.randomUUID(),...body})}:{})});return {status:r.status,cookie:r.headers.get('set-cookie')?.split(';')[0],...await r.json()}};
const asHost=host=>new Promise((done,fail)=>request({port:PORT,host:'127.0.0.1',path:'/api/data',headers:{Host:host}},r=>{let t='';r.on('data',d=>t+=d);r.on('end',()=>done(JSON.parse(t)))}).on('error',fail).end());
for(const [from,want]of [['127.0.0.1',true],['::ffff:127.0.0.1',true],['::1',true],['192.168.1.20',false],['::ffff:192.168.1.20',false],['127.0.0.1.evil',false],['',false],[undefined,false]])assert.equal(isThisMachine(from),want,from);
/** A network address, even this computer's own, is treated like any other device. */
const fromAfar=(host,localAddress,headers={})=>new Promise((done,fail)=>request({host,localAddress,port:PORT,path:'/api/data',headers,timeout:4000},r=>{let t='';r.on('data',d=>t+=d);r.on('end',()=>done(JSON.parse(t)))}).on('error',fail).on('timeout',function(){this.destroy(Error('timeout'))}).end());
try{
 await p.until(/SO QUAN v/);
 // Selling works without signing in
 let r=await call();assert.equal(r.state.me.id,'counter');const line={itemId:'pho',qty:1,price:35000,note:'',toppings:[]};
 r=await call({type:'order',order:{id:'n1',type:'Tại quầy',tableId:'table-1',lines:[line]}});assert.equal(r.status,200,r.error);r=await call({type:'checkout',orderId:'n1',version:1,cash:35000,bank:0});assert.equal(r.status,200,r.error);
 // Only what selling needs is sent: no older sales, accounts, history, phones or stock
 const s=r.state;assert.deepEqual(s.orders.map(o=>o.id),['n1']);assert.deepEqual(s.payments.map(x=>x.orderId),['n1']);for(const k of ['users','audit','expenses','closings'])assert.deepEqual(s[k],[],k);assert.equal(s.inventory,undefined);assert(s.customers.every(c=>c.phone===''));assert(!/hash|"salt"/.test(JSON.stringify(s)));
 // Everything else needs the password
 await call({type:'order',order:{id:'n2',type:'Mang đi',lines:[line]}});
 const actions=[{type:'settings',settings:{}},{type:'salesLogin',required:false},{type:'item',item:{id:'pho',name:'X',price:1,category:'Món chính',active:true}},{type:'table',table:{name:'B',active:true}},{type:'customer',customer:{name:'K',phone:''}},{type:'price',customerId:'c1',itemId:'pho',price:1},{type:'expense',expense:{}},{type:'debt',customerId:'c1',amount:1,method:'cash'},{type:'cancel',orderId:'n2'},{type:'close'},{type:'user',user:{name:'H',username:'hacker',password:'Hacker-2026',role:'admin',active:true}},{type:'password',currentPassword:'',newPassword:'Hacker-2026',confirmPassword:'Hacker-2026'},{type:'stockPurchase'},{type:'stockCount'},{type:'stockReverse'},{type:'barcode',itemId:'pho',barcode:'auto'},{type:'product',product:{}},{type:'order',order:{id:'n3',type:'Mang đi',lines:[{...line,price:1}]}}];
 for(const a of actions){const x=await call(a);assert([400,401,403].includes(x.status),a.type+' -> '+x.status)}
 for(const path of ['/api/host','/api/update','/api/data?view=stock-report&from=2026-01-01&to=2026-12-31'])assert.equal((await call(null,'',path)).status,403,path);assert.equal((await call({action:'stop'},'','/api/host')).status,403);assert.equal((await call({action:'install'},'','/api/update')).status,403);
 // A web page whose own domain points here gets nothing without a password
 assert.equal((await asHost('evil.example:'+PORT)).login,true);assert.equal((await asHost('192.168.1.5:'+PORT)).state.me.id,'counter');assert.equal((await asHost('maytinh:'+PORT)).state.me.id,'counter');
 // Other devices on the network must sign in, whatever headers they send
 const own=Object.values(networkInterfaces()).flat().filter(n=>n.family==='IPv4'&&!n.internal&&!n.address.startsWith('169.254.')).map(n=>n.address);let remote='not tried (no network)';
 for(const address of own)for(const h of [{},{'X-Moc-Local':'1'},{'X-Forwarded-For':'127.0.0.1'},{Host:'localhost'}]){assert.equal((await fromAfar(address,undefined,h)).login,true,address+JSON.stringify(h));remote='refused'}
 // The owner signs in, sees everything, and can require a password again
 assert.equal((await call({type:'login',username:'admin',password:'wrong-password'})).status,401);const owner=(await call({type:'login',username:'admin',password:PASSWORD})).cookie;r=await call(null,owner);assert.equal(r.state.me.role,'admin');assert(r.state.orders.some(o=>o.id==='o1'));
 assert.equal((await call({type:'salesLogin',required:true},owner)).status,200);assert.equal((await call()).login,true);assert.equal((await call({type:'checkout',orderId:'n2',version:1,cash:35000,bank:0})).status,401);
 assert.equal((await call({type:'settings',settings:r.state.settings},owner)).state.settings.salesLogin,true,'Editing shop details keeps the choice');
 assert.equal((await call({type:'salesLogin',required:false},owner)).status,200);assert.equal((await call()).state.me.id,'counter');
 await call({type:'logout'},owner);assert.equal((await call(null,owner)).state.me.id,'counter');
 console.log('PASS: selling without a password, everything else locked, foreign hosts refused, owner can require sign-in; network address: '+remote);
}finally{await p.stop();rmSync(dir,{recursive:true,force:true,maxRetries:10,retryDelay:200})}
