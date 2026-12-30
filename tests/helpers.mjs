import {spawn} from 'node:child_process';import {DatabaseSync} from 'node:sqlite';import {mkdirSync} from 'node:fs';import {pbkdf2Sync} from 'node:crypto';import {join} from 'node:path';
export const wait=ms=>new Promise(r=>setTimeout(r,ms));
export function launch(command,args,env){const p=spawn(command,args,{env:{...process.env,MOC_OPEN_BROWSER:'0',MOC_CONSOLE:'1',...env},stdio:['ignore','pipe','pipe']});p.log='';for(const s of [p.stdout,p.stderr])s.on('data',d=>p.log+=d);p.done=new Promise(r=>p.on('exit',r));
 p.until=async(re,ms=25000)=>{const end=Date.now()+ms;while(!re.test(p.log)){if(p.exitCode!==null||Date.now()>end){await wait(200);if(re.test(p.log))break;throw Error('Not seen '+re+' (exit '+p.exitCode+'):\n'+p.log)}await wait(40)}};
 p.stop=async()=>{if(p.exitCode===null&&p.signalCode===null)p.kill();await p.done;await wait(300)};return p}
export const PASSWORD='OwnerOnly-2026';
/** A database exactly as 0.2.2 leaves it: store and sessions, no migration records. */
export function legacyData(dir){
 mkdirSync(dir,{recursive:true});const db=new DatabaseSync(join(dir,'moc-deo-con.sqlite'));db.exec('PRAGMA journal_mode=WAL');
 db.exec('CREATE TABLE `sessions` (`token` text PRIMARY KEY NOT NULL,`user_id` text NOT NULL,`expires` integer NOT NULL);CREATE TABLE `store` (`id` text PRIMARY KEY NOT NULL,`revision` integer DEFAULT 0 NOT NULL,`data` text NOT NULL);');
 const put=(id,data,rev=0)=>db.prepare('INSERT INTO store VALUES(?,?,?)').run(id,rev,JSON.stringify(data)),salt='salt-1';
 put('shop',{settings:{name:'Mốc Đèo Cón',account:'0366839996',accountName:'TEST'},sequence:7,tablesInitialized:true},41);
 put('tables:table-1',{id:'table-1',name:'Bàn 1',active:true});put('items:pho',{id:'pho',name:'Phở bò',price:35000,category:'Món chính',active:true});put('customers:c1',{id:'c1',name:'Khách quen',phone:'',prices:{pho:30000}});
 put('orders:o1',{id:'o1',code:'HD000007',customerId:'c1',customerName:'Khách quen',type:'Mang đi',lines:[{id:'l1',itemId:'pho',name:'Phở bò',qty:2,price:30000,note:'',toppings:[]}],status:'completed',created:'2026-11-16T08:00:00.000Z',updated:'2026-11-16T08:00:00.000Z',by:'Chủ quán',total:60000,version:2,shop:{}});
 put('payments:p1',{id:'p1',orderId:'o1',amount:20000,method:'cash',at:'2026-11-16T08:00:00.000Z',by:'Chủ quán',kind:'sale'});
 put('users:u1',{id:'u1',name:'Chủ quán',username:'admin',role:'admin',hash:pbkdf2Sync(PASSWORD,salt,100000,32,'sha256').toString('hex'),salt,active:true});db.close();
}
export function rows(dir){const db=new DatabaseSync(join(dir,'moc-deo-con.sqlite'));try{return db.prepare('SELECT * FROM store ORDER BY id').all().map(r=>({...r}))}finally{db.close()}}
export async function login(port){const base='http://127.0.0.1:'+port+'/api/data',r=await fetch(base,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'login',username:'admin',password:PASSWORD})});if(r.status!==200)throw Error('Login '+r.status);return (await(await fetch(base,{headers:{Cookie:r.headers.get('set-cookie').split(';')[0]}})).json()).state}
