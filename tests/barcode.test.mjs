import assert from 'node:assert/strict';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join,resolve} from 'node:path';
import {VERSION} from '../lib/version.ts';import {canonicalBarcode,ean13Bars,isEan13,nextInternalBarcode} from '../lib/barcode.ts';import {defaultPermissions} from '../lib/permissions.ts';import {launch,legacyData,PASSWORD} from './helpers.mjs';
assert(isEan13('4006381333931')&&!isEan13('4006381333932')&&!isEan13('400638133393'));assert.equal(canonicalBarcode(' 036000291452 '),'0036000291452');assert(isEan13(canonicalBarcode('036000291452')));
const first=nextInternalBarcode([null,'4006381333931']);assert.equal(first.slice(0,12),'200000000001');assert(isEan13(first));assert.equal(nextInternalBarcode([first]).slice(0,12),'200000000002');
const bars=ean13Bars('4006381333931');assert.equal(bars.length,95);assert(bars.startsWith('101')&&bars.endsWith('101')&&bars.slice(45,50)==='01010');assert.throws(()=>ean13Bars('123'));
const dir=mkdtempSync(join(tmpdir(),'moc-barcode-')),PORT='18261',root='http://127.0.0.1:'+PORT;legacyData(join(dir,'data'));
const p=launch(process.execPath,[resolve('outputs/Moc_Deo_Con_v'+VERSION+'/server.mjs')],{PORT,MOC_DATA_DIR:join(dir,'data')});
const post=async(path,cookie,body,headers={})=>{const r=await fetch(root+path,{method:'POST',headers:{Cookie:cookie||'','Content-Type':'application/json',...headers},body:JSON.stringify({id:crypto.randomUUID(),...body})});return {status:r.status,cookie:r.headers.get('set-cookie')?.split(';')[0],...await r.json()}};
try{
 await p.until(/SO QUAN v/);const owner=(await post('/api/data','',{type:'login',username:'admin',password:PASSWORD})).cookie;
 const ok=async(b,c=owner)=>{const r=await post('/api/data',c,b);assert.equal(r.status,200,JSON.stringify(b)+' -> '+r.error);return r.state},fail=async(b,re,c=owner)=>{const r=await post('/api/data',c,b);assert.equal(r.status,400,JSON.stringify(b));assert.match(r.error,re)};
 const retail=(id,barcode)=>({type:'item',item:{id,name:'Hàng '+id,price:12000,category:'Tạp hóa',active:true},stock:{kind:'RETAIL',baseUnit:'cái',...(barcode===undefined?{}:{barcode})}}),code=(s,id)=>s.inventory.products.find(x=>x.id===id).barcode;
 let s=await ok(retail('a','4006381333931'));assert.equal(s.barcodes['4006381333931'],'a');assert(s.retail.includes('a'));
 assert.equal(code(await ok(retail('a')),'a'),'4006381333931','Clients that do not send a barcode keep it');
 await fail(retail('b','4006381333931'),/đã gán/);await fail(retail('b','4006381333932'),/sai số kiểm tra/);await fail(retail('b','ab c!'),/chỉ gồm/);
 s=await ok(retail('b','036000291452'));assert.equal(s.barcodes['0036000291452'],'b');
 s=await ok(retail('c','auto'));assert.equal(code(s,'c').slice(0,12),'200000000001');s=await ok(retail('d'));assert.equal(code(s,'d'),null);s=await ok({type:'barcode',itemId:'d',barcode:'auto'});assert.equal(code(s,'d').slice(0,12),'200000000002');
 await fail({type:'barcode',itemId:'pho',barcode:'auto'},/hàng bán lẻ/);assert.equal(code(await ok(retail('b','')),'b'),null);
 await ok({type:'user',user:{name:'NV',username:'nhanvien',password:'StaffOnly-1',role:'staff',active:true,permissions:defaultPermissions()}});const staff=(await post('/api/data','',{type:'login',username:'nhanvien',password:'StaffOnly-1'})).cookie;
 s=(await(await fetch(root+'/api/data',{headers:{Cookie:staff}})).json()).state;assert.equal(s.barcodes['4006381333931'],'a','Staff can scan');assert(!s.inventory);await fail({type:'barcode',itemId:'a',barcode:''},/./,staff);
 // Renaming and repricing keep the stock and the barcode; stock is corrected by a count
 await ok({type:'stockCount',note:'Sửa tồn',lines:[{productId:'a',unit:'cái',qty:5,expected:0}]});const edit=retail('a','4006381333931');edit.item.name='Tên mới';edit.item.price=15000;s=await ok(edit);const a=s.inventory.products.find(x=>x.id==='a');assert.deepEqual([a.name,a.onHand,a.barcode,s.items.find(i=>i.id==='a').price],['Tên mới',5,'4006381333931',15000]);
 s=await ok({type:'stockCount',note:'Sửa tồn',lines:[{productId:'a',unit:'cái',qty:3,expected:5}]});assert.equal(s.inventory.products.find(x=>x.id==='a').onHand,3);await fail({type:'stockCount',note:'x',lines:[{productId:'a',unit:'cái',qty:9,expected:5}]},/./);await fail({type:'stockCount',note:'x',lines:[{productId:'a',unit:'cái',qty:9,expected:3}]},/./,staff);
 // Only the owner, from the app's own page, may see addresses or stop the server
 for(const c of ['',staff]){assert.equal((await fetch(root+'/api/host',{headers:{Cookie:c}})).status,403);assert.equal((await post('/api/host',c,{action:'stop'})).status,403)}
 assert.equal((await post('/api/host',owner,{action:'stop'},{Origin:'http://evil.example'})).status,403);assert(Array.isArray((await(await fetch(root+'/api/host',{headers:{Cookie:owner}})).json()).urls));
 assert.equal((await post('/api/host',owner,{action:'stop'})).status,200);assert.equal(await p.done,0);
 console.log('PASS: EAN-13, UPC-A, in-store codes, duplicates, staff scanning, owner-only shutdown');
}finally{await p.stop();rmSync(dir,{recursive:true,force:true,maxRetries:10,retryDelay:200})}
