import assert from 'node:assert/strict';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
import {cleanSizes,priceOf} from '../lib/sizes.ts';import {isGoodsCode} from '../lib/barcode.ts';import {orderUsage} from '../lib/inventory.ts';import {VERSION} from '../lib/version.ts';import {launch,legacyData,PASSWORD} from './helpers.mjs';
for(const good of ['8934563138165','012345678905','96385074'])assert(isGoodsCode(good),good);for(const bad of ['8934563138164','8934563138156','96385075','123456','89345631381'])assert(!isGoodsCode(bad),bad);
const S=[{id:'s',name:'Đĩa nhỏ',price:150000,portion:100},{id:'l',name:'Đĩa to',price:250000,portion:150}],vit={id:'vit',price:150000};
assert.equal(priceOf(vit,S,'l',{vit:120000}),250000);assert.equal(priceOf(vit,S,'s',{vit:120000}),120000);assert.equal(priceOf(vit,[],undefined,{}),150000);
assert.throws(()=>cleanSizes([S[0],{...S[1],name:'đĩa NHỎ'}]),/trùng/);assert.throws(()=>cleanSizes([{...S[0],price:0}]),/giá/);assert.throws(()=>cleanSizes([{...S[0],name:' '}]),/tên/);
const inv={products:new Map([['vit',{id:'vit',kind:'DISH',recipe:[{ingredientId:'thit',qty:300}]}]])};assert.equal(orderUsage(inv,{lines:[{itemId:'vit',qty:2,portion:150,toppings:[]},{itemId:'vit',qty:1,toppings:[]}]}).get('thit'),1200);
const dir=mkdtempSync(join(tmpdir(),'moc-sizes-')),data=join(dir,'data'),port=18493;legacyData(data);const p=launch(process.execPath,['outputs/Moc_Deo_Con_v'+VERSION+'/server.mjs'],{PORT:String(port),MOC_DATA_DIR:data});
try{
 await p.until(/SO QUAN v/);let cookie='';const call=async(body,want=200)=>{const r=await fetch('http://127.0.0.1:'+port+'/api/data',{method:body?'POST':'GET',headers:{Cookie:cookie,'Content-Type':'application/json'},...(body?{body:JSON.stringify({id:crypto.randomUUID(),...body})}:{})}),j=await r.json();if(r.headers.get('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];assert.equal(r.status,want,JSON.stringify(j).slice(0,200));return j.state||j};
 await call({type:'login',username:'admin',password:PASSWORD});const item={id:'vit',name:'Vịt quay',price:1,category:'Món chính',active:true};
 let s=await call({type:'item',item,sizes:S,stock:{kind:'DISH',recipe:[]}});assert.deepEqual(s.sizes.vit,S);assert.equal(s.items.find(i=>i.id==='vit').price,150000,'The first size gives the item its price');
 const L=(id,x={})=>({id,itemId:'vit',name:'bịa',price:250000,qty:1,note:'',toppings:[],sizeId:'l',...x}),order=(lines,x={})=>({type:'order',order:{id:'o9',type:'Mang đi',tableId:'',customerId:'',note:'',lines,...x}});
 await call(order([L('a',{sizeId:undefined,price:150000})]),400);await call(order([L('a',{sizeId:'khac'})]),400);
 s=await call(order([L('a'),L('b',{sizeId:'s',price:150000,qty:2})]));let o=s.orders.find(o=>o.type==='Mang đi'&&o.status==='open');assert.equal(o.total,550000);assert.deepEqual(o.lines.map(l=>[l.name,l.sizeId,l.portion]),[['Vịt quay (Đĩa to)','l',150],['Vịt quay (Đĩa nhỏ)','s',undefined]]);
 const again=(lines,want)=>call({type:'order',order:{...o,lines}},want);
 s=await again([L('a',{sizeId:'s',price:150000}),o.lines[1]]);o=s.orders.find(x=>x.id===o.id);assert.notEqual(o.lines[0].id,'a','Another size is another line, so the kitchen hears about it');
 // The size is removed from the menu while the order is open: what was ordered stays, nothing new can use it.
 await call({type:'item',item,sizes:[S[1]]});s=await again(o.lines);o=s.orders.find(x=>x.id===o.id);assert.equal(o.lines[1].name,'Vịt quay (Đĩa nhỏ)');assert.equal(o.total,450000);await again([...o.lines,L('z',{sizeId:'s',price:150000})],400);
 s=await call({type:'item',item:{...item,price:99000},sizes:[]});assert.equal(s.sizes.vit,undefined);await call(order([L('q',{sizeId:undefined,price:99000})],{id:'o10'}));
 // Staff without the right to change prices pay the size's own price.
 await call({type:'item',item,sizes:S});const staff='NhanVien-2026';await call({type:'user',user:{name:'Lan',username:'lan',password:staff,role:'staff',active:true,permissions:{sell:true}}});await call({type:'login',username:'lan',password:staff});assert.deepEqual((await call()).sizes.vit,S);
 await call(order([L('m',{price:150000})],{id:'o11'}),400);await call(order([L('m')],{id:'o11'}));
 console.log('PASS: sizes with their own price and stock share, kept on open orders, enforced for staff');
}finally{await p.stop();rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200})}
