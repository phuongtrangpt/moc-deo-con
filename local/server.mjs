import {createServer} from 'node:http';import {createServer as createSecureServer} from 'node:https';
import {readFile,writeFile,stat,mkdir,readdir,copyFile} from 'node:fs/promises';
import {resolve,join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {networkInterfaces} from 'node:os';
import {backup,DatabaseSync} from 'node:sqlite';
process.env.NODE_ENV='production';
const here=dirname(fileURLToPath(import.meta.url));process.chdir(here);
const data=resolve(process.env.MOC_DATA_DIR||'data');await mkdir(join(data,'backups'),{recursive:true});
/** Pictures never change under one name, so copying the new ones is enough. Deleted ones stay in the backup. */
async function backupImages(){const from=join(data,'uploads','items'),to=join(data,'backups','uploads','items');let names=[];try{names=(await readdir(from)).filter(n=>!n.endsWith('.tmp'))}catch{return}await mkdir(to,{recursive:true});const have=new Set(await readdir(to));for(const n of names)if(!have.has(n))await copyFile(join(from,n),join(to,n)).catch(()=>{})}
async function snapshot(force=false){await backupImages().catch(e=>console.error('Khong sao luu duoc anh:',e.message));const date=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());const dest=join(data,'backups','moc-deo-con-'+date+(force?'-before-update-'+Date.now():'')+'.sqlite');try{await stat(dest);return}catch{}const db=new DatabaseSync(join(data,'moc-deo-con.sqlite'));try{await backup(db,dest)}finally{db.close()}}
// Hold the port before touching the database: a second copy must neither migrate it nor look like a failed release.
const currentVersion=JSON.parse(await readFile(join(here,'version.json'),'utf8')).version,port=Number(process.env.PORT||8099);let app=null;
const tell=m=>new Promise(done=>process.send?process.send(m,()=>done()):done());
async function portTaken(){
 let ours=false;try{const h=await(await fetch('http://127.0.0.1:'+port+'/api/health',{signal:AbortSignal.timeout(3000)})).json();ours=h.app==='moc-deo-con'}catch{}
 if(!ours)try{const d=await(await fetch('http://127.0.0.1:'+port+'/api/data',{signal:AbortSignal.timeout(3000)})).json();ours=typeof d.version==='string'&&!!(d.setup||d.login||d.state)}catch{}
 console.error(ours?'Mốc Đèo Cón đang chạy sẵn, không mở thêm máy chủ.':'Cổng '+port+' đang được phần mềm khác sử dụng.');
 // Supervisors up to 0.2.2 know only "ready"; without it they would roll back a healthy version.
 await tell({type:ours?'already-running':'port-busy'});await tell({type:'ready',version:currentVersion});
 // The parent can see the exit before it reads the messages; give it time.
 setTimeout(()=>process.exit(ours?0:2),400);
}
const server=createServer(handle);
// When the port is taken this never resolves; portTaken() ends the process.
await new Promise((done,fail)=>{server.once('error',e=>e.code==='EADDRINUSE'?portTaken():fail(e));server.listen(port,'0.0.0.0',done)});
const {GET,POST,authorizeAdmin,hasOpenOrders,isThisMachine,itemImage,serveImage,startKitchen,serverCertificate,IMAGE_LIMIT}=await import('./api.mjs');
await snapshot();setInterval(()=>snapshot().catch(e=>console.error('Khong sao luu duoc:',e.message)),3600000).unref();
const {createUpdater}=await import('./updater.mjs');const update=createUpdater({root:resolve(process.env.MOC_INSTALL_ROOT||here),currentVersion,authorizeAdmin,hasOpenOrders,backup:()=>snapshot(true),onRestart:()=>process.send?.({type:'restart'})});
// Phones cannot reach virtual adapters (WSL, Hyper-V, VPN tools...) or self-assigned 169.254.x.x addresses; show those only if nothing else exists.
const VIRTUAL=/vEthernet|WSL|Hyper-V|VirtualBox|VMware|docker|^br-|^veth|^virbr/i;
const addresses=()=>{try{const all=Object.entries(networkInterfaces()).flatMap(([name,list])=>(list||[]).filter(n=>n.family==='IPv4'&&!n.internal).map(n=>({name,address:n.address}))),real=all.filter(n=>!VIRTUAL.test(n.name)&&!n.address.startsWith('169.254.'));return (real.length?real:all).map(n=>n.address)}catch{return []}};
const urls=()=>[...(secure.running?addresses().map(a=>'https://'+a+':'+secure.port):[]),...addresses().map(a=>'http://'+a+':'+port)];
// https runs beside http because phones open the camera only on secure pages. If it cannot start, the shop still sells over http.
// 8099 pairs with 8443; another PORT keeps the same distance so that two copies do not collide.
const secure={port:Number(process.env.MOC_HTTPS_PORT||port+344),on:true,running:false,error:'',root:null,name:'',serial:'',server:null},secureFile=join(data,'certs','https.json');
try{secure.on=JSON.parse(await readFile(secureFile,'utf8')).on!==false}catch{}
let securing=Promise.resolve();
/** Starts, stops or renews https. Runs one at a time; also called every minute because the address of the computer may change. */
const syncSecure=()=>securing=securing.then(async()=>{try{
 if(!secure.on){if(secure.server){const old=secure.server;secure.server=null;secure.running=false;await new Promise(done=>{old.close(done);old.closeAllConnections()})}secure.error='';return}
 const c=await serverCertificate(data,addresses());secure.root=c.root;secure.name=c.name;
 if(secure.server){if(secure.serial!==c.serial){secure.server.setSecureContext({key:c.key,cert:c.cert});secure.serial=c.serial}return}
 const next=createSecureServer({key:c.key,cert:c.cert},handle);await new Promise((done,fail)=>{next.once('error',fail);next.listen(secure.port,'0.0.0.0',()=>{next.off('error',fail);done()})});
 next.on('error',e=>console.error('HTTPS:',e.message));secure.server=next;secure.serial=c.serial;secure.running=true;secure.error='';
}catch(e){const text=e.code==='EADDRINUSE'?'Cổng '+secure.port+' đang được phần mềm khác sử dụng.':'Không bật được HTTPS: '+e.message;if(text!==secure.error)console.error(text);secure.error=text}});
async function host(request){
 const json=(x,status=200)=>Response.json(x,{status,headers:{'Cache-Control':'no-store'}});
 if(!await authorizeAdmin(request))return json({error:'Chỉ chủ quán được dùng chức năng này'},403);
 const state=()=>({urls:urls(),https:{on:secure.on,running:secure.running,error:secure.error,port:secure.port,name:secure.name}});if(request.method==='GET')return json(state());
 const origin=request.headers.get('origin');if(origin&&origin!==new URL(request.url).origin)return json({error:'Nguồn yêu cầu không hợp lệ'},403);
 const body=await request.json().catch(()=>({}));
 if(body.action==='https'){secure.on=body.on===true;await mkdir(join(data,'certs'),{recursive:true});await writeFile(secureFile,JSON.stringify({on:secure.on}));if(secure.on)await syncSecure();else{secure.running=false;setTimeout(syncSecure,400)}return json(state())}
 if(body.action!=='stop')return json({error:'Thao tác không hỗ trợ'},400);
 console.log('Chủ quán đã tắt phần mềm.');setTimeout(()=>process.exit(0),500);return json({ok:true});
}
app={GET,POST,update,host};startKitchen();await syncSecure();setInterval(syncSecure,60000).unref();
async function handle(req,res){try{
 if(req.url?.split('?')[0]==='/api/health'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});return res.end(JSON.stringify({app:'moc-deo-con',version:currentVersion,ready:!!app}))}
 if(!app){res.writeHead(503,{'Content-Type':'application/json; charset=utf-8','Retry-After':'2'});return res.end(JSON.stringify({error:'Phần mềm đang khởi động. Hãy thử lại sau giây lát.'}))}
 // Asked before signing in: is https on, and (over https) does this phone trust it?
 if(req.url?.split('?')[0]==='/api/https'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});return res.end(JSON.stringify({port:secure.running?secure.port:0,http:port,name:secure.name}))}
 // The public half of the shop's root certificate. The type makes iPhone offer to install it; Android saves the file.
 if(req.url?.split('?')[0]==='/chung-chi.crt'&&secure.root){res.writeHead(200,{'Content-Type':'application/x-x509-ca-cert','Cache-Control':'no-store',...(/iPhone|iPad|Macintosh/.test(req.headers['user-agent']||'')?{}:{'Content-Disposition':'attachment; filename="Moc-Deo-Con.crt"'})});return res.end(secure.root)}
 if(req.url?.split('?')[0]==='/api/data'||['/api/update','/api/host','/api/image'].includes(req.url?.split('?')[0])){
 if(!['GET','POST'].includes(req.method)){res.writeHead(405);return res.end()}
 const image=req.url?.split('?')[0]==='/api/image',chunks=[];let size=0;for await(const chunk of req){chunks.push(chunk);size+=chunk.length;if(size>(image?IMAGE_LIMIT:200000)){res.writeHead(413);res.end('Yeu cau qua lon');return}}
 const body=Buffer.concat(chunks);if(image&&req.method!=='POST'){res.writeHead(405);return res.end()}
 const host=req.headers.host||'localhost:'+port;if(!/^[a-zA-Z0-9.\-\[\]:]+$/.test(host))throw Error('Host invalid');
 const request=new Request((req.socket.encrypted?'https://':'http://')+host+req.url,{method:req.method,headers:{...req.headers,'x-moc-local':isThisMachine(req.socket.remoteAddress)?'1':'0'},...req.method==='POST'?{body}:{}});
 const response=await (image?r=>itemImage(r,data):req.url?.split('?')[0]==='/api/update'?app.update:req.url?.split('?')[0]==='/api/host'?app.host:(req.method==='GET'?app.GET:app.POST))(request);res.writeHead(response.status,Object.fromEntries(response.headers));return res.end(Buffer.from(await response.arrayBuffer()));
 }
 if(req.method==='GET'&&req.url?.startsWith('/uploads/items/')){const found=await serveImage(data,req.url.slice(15).split('?')[0]);if(!found){res.writeHead(404);return res.end('Not found')}res.writeHead(200,{'Content-Type':found.type,'X-Content-Type-Options':'nosniff','Cache-Control':'private, max-age=31536000, immutable'});return res.end(found.bytes)}
 const path=req.url?.split('?')[0],files={'/':'index.html','/scan':'index.html','/chung-chi':'index.html','/app.js':'app.js','/app.css':'app.css'};const file=files[path];if(!file){res.writeHead(404);return res.end('Not found')}
 res.setHeader('Content-Type',file.endsWith('.css')?'text/css; charset=utf-8':file.endsWith('.js')?'text/javascript; charset=utf-8':'text/html; charset=utf-8');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Cache-Control','no-cache');res.end(await readFile(join(here,'public',file)));
 }catch(e){console.error(e);res.writeHead(500,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'Khong the xu ly yeu cau'}))}
}
process.send?.({type:'ready',version:currentVersion});console.log('\nMOC DEO CON - SO QUAN v'+currentVersion+'\n');console.log('Tren may nay: http://localhost:'+port);for(const url of urls())console.log('Dien thoai / tablet cung Wi-Fi: '+url);if(secure.error)console.log(secure.error);console.log('\nGiu cua so nay mo de su dung. Ctrl+C de dung.\nDu lieu: '+data+'\n');
