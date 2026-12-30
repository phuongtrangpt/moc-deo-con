import assert from 'node:assert/strict';import {existsSync,mkdtempSync,readdirSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';import {request} from 'node:https';import {createServer} from 'node:net';import {X509Certificate} from 'node:crypto';
import {isPrivate,serverCertificate} from '../local/certificates.ts';import {VERSION} from '../lib/version.ts';import {launch,legacyData,PASSWORD} from './helpers.mjs';
const dir=mkdtempSync(join(tmpdir(),'moc-https-')),pem=der=>'-----BEGIN CERTIFICATE-----\n'+Buffer.from(der).toString('base64')+'\n-----END CERTIFICATE-----';
assert(isPrivate('192.168.1.5')&&isPrivate('172.31.0.1')&&!isPrivate('172.32.0.1')&&!isPrivate('8.8.8.8')&&!isPrivate('fe80::1'));
const a=await serverCertificate(dir,['192.168.1.5','8.8.8.8']),again=await serverCertificate(dir,['192.168.1.5']),moved=await serverCertificate(dir,['10.0.0.7']),x=new X509Certificate(a.cert);
assert.equal(a.serial,again.serial,'Kept across restarts');assert.notEqual(a.serial,moved.serial);assert(a.root.equals(moved.root),'A new address must not need a new installation on phones');
assert(x.checkIP('192.168.1.5')&&!x.checkIP('8.8.8.8')&&x.checkIssued(new X509Certificate(a.root)));assert((Date.parse(x.validTo)-Date.parse(x.validFrom))/864e5<825,'Apple refuses longer ones');
const data=join(dir,'data'),port=18492,tls=port+344,env={PORT:String(port),MOC_DATA_DIR:data},server='outputs/Moc_Deo_Con_v'+VERSION+'/server.mjs';legacyData(data);
let p=launch(process.execPath,[server],env);
try{
 await p.until(/SO QUAN v/);const plain='http://127.0.0.1:'+port,crt=await fetch(plain+'/chung-chi.crt'),ca=pem(await crt.arrayBuffer());assert.equal(crt.headers.get('content-type'),'application/x-x509-ca-cert');
 const call=(path,{ca:trust=ca,body,headers={}}={})=>new Promise((done,fail)=>{const q=request({host:'127.0.0.1',port:tls,path,ca:trust,agent:false,method:body?'POST':'GET',headers:{...body?{'Content-Type':'application/json'}:{},...headers}},r=>{let t='';r.on('data',d=>t+=d);r.on('end',()=>done({status:r.statusCode,cookie:r.headers['set-cookie']?.[0].split(';')[0],text:t}))});q.on('error',fail);q.end(body&&JSON.stringify(body))});
 assert.equal((await call('/')).status,200);await assert.rejects(call('/',{ca:null}),/verify|self/i);
 const login=await call('/api/data',{body:{type:'login',username:'admin',password:PASSWORD},headers:{Origin:'https://127.0.0.1:'+tls}});assert.equal(login.status,200,login.text);
 assert.equal((await call('/api/data',{body:{type:'login',username:'admin',password:PASSWORD},headers:{Origin:'http://127.0.0.1:'+tls}})).status,403);
 assert((await(await fetch(plain+'/api/data',{headers:{Cookie:login.cookie}})).json()).state,'One sign-in serves both addresses');
 for(const path of ['/certs/goc.key','/data/certs/goc.key','/chung-chi.key'])assert.equal((await fetch(plain+path)).status,404);
 const host=(body,cookie=login.cookie)=>fetch(plain+'/api/host',{method:'POST',headers:{Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify(body)});assert.equal((await host({action:'https',on:false},'')).status,403);
 assert.equal((await(await host({action:'https',on:false})).json()).https.running,false);await new Promise(r=>setTimeout(r,900));await assert.rejects(call('/'));assert.equal((await(await fetch(plain+'/api/https')).json()).port,0);
 await p.stop();p=launch(process.execPath,[server],env);await p.until(/SO QUAN v/);assert.equal((await(await fetch(plain+'/api/https')).json()).port,0,'Stays off after a restart');
 // The other port is taken: selling over http goes on, and the owner is told.
 const other=createServer();await new Promise(r=>other.listen(tls,'0.0.0.0',r));let state=await(await host({action:'https',on:true})).json();assert.match(state.https.error,/phần mềm khác/);assert.equal((await fetch(plain+'/')).status,200);
 await new Promise(r=>other.close(r));state=await(await host({action:'https',on:true})).json();assert.equal(state.https.running,true);assert.equal(state.https.error,'');assert.equal((await call('/')).status,200,'Same root certificate as before');
 assert(existsSync(join(data,'certs','goc.key'))&&readdirSync(join(data,'certs')).every(n=>!n.endsWith('.tmp')));
 console.log('PASS: https beside http, one root per shop, sign-in shared, private key never served, port conflict harmless')
}finally{await p.stop();rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200})}
