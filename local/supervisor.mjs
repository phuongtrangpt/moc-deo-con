// Shared by bootstrap.mjs (Linux/Pi, .bat) and launcher.mjs (MocDeoCon.exe).
import {fork,spawn} from 'node:child_process';import {existsSync,readFileSync,renameSync,writeFileSync} from 'node:fs';import {join} from 'node:path';
const VERSION_DIR=/^\.versions\/\d+\.\d+\.\d+$/;
export function readPointer(root){try{const p=JSON.parse(readFileSync(join(root,'active.json'),'utf8'));if(!VERSION_DIR.test(p.directory))throw Error();return {directory:p.directory,previous:VERSION_DIR.test(p.previous)?p.previous:'.'}}catch{return {directory:'.',previous:'.'}}}
export function writePointer(root,p){const file=join(root,'active.json');writeFileSync(file+'.tmp',JSON.stringify(p));renameSync(file+'.tmp',file)}
const getJSON=async(url)=>(await fetch(url,{signal:AbortSignal.timeout(3000)})).json();
/** Who owns the port: free, this app (any version), or another program. */
export async function probe(port){
 const base='http://127.0.0.1:'+port;
 try{const h=await getJSON(base+'/api/health');if(h.app==='moc-deo-con')return {state:'ours',version:h.version}}catch(e){if(e.cause?.code==='ECONNREFUSED')return {state:'free'}}
 // Versions up to 0.2.2 have no health endpoint.
 try{const d=await getJSON(base+'/api/data');if(typeof d.version==='string'&&(d.setup||d.login||d.state))return {state:'ours',version:d.version}}catch{}
 return {state:'other'};
}
export async function openBrowser(port,enabled=true){
 const url='http://localhost:'+port;console.log('Mở trang bán hàng: '+url);if(!enabled||process.platform!=='win32')return;
 await new Promise(done=>{const p=spawn('rundll32.exe',['url.dll,FileProtocolHandler',url],{stdio:'ignore',detached:true});p.on('error',done);p.on('spawn',()=>{p.unref();done()})});
}
/** Runs the active version until it stops. Resolves with an exit code. */
export function supervise({root,data,port,browser,output='inherit',childEnv=()=>({}),onReady=()=>{}}){
 return new Promise(finish=>{
  let child,stopping=false,opened=false;
  for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{stopping=true;if(child&&!child.killed)child.kill(signal)});
  function start(){
   const p=readPointer(root),entry=join(root,p.directory,'server.mjs');let ready=false,restart=false,outcome='',watchdog;
   const watch=ms=>{clearTimeout(watchdog);watchdog=setTimeout(()=>{if(!ready){console.error('Máy chủ khởi động quá lâu.');child.kill()}},ms)};
   console.log('Khởi động Mốc Đèo Cón: '+p.directory);
   child=fork(entry,[],{cwd:root,env:{...process.env,...childEnv(entry),MOC_DATA_DIR:data,MOC_INSTALL_ROOT:root,NODE_ENV:'production'},stdio:[output==='inherit'?'inherit':'ignore',output,output,'ipc']});
   watch(20000);
   child.on('message',async m=>{
    if(m?.type==='migrating')watch(300000);
    if(m?.type==='already-running'||m?.type==='port-busy')outcome=m.type;
    if(m?.type==='ready'&&!outcome){ready=true;clearTimeout(watchdog);if(!opened){opened=true;if(browser)await openBrowser(port)}onReady(m)}
    if(m?.type==='restart'){restart=true;child.kill()}
   });
   child.on('error',e=>console.error('Không khởi động được:',e.message));
   child.on('exit',async code=>{
    clearTimeout(watchdog);if(stopping)return finish(0);
    // The port is taken: this version is not at fault, so never roll back.
    if(outcome==='already-running'){await openBrowser(port,browser);return finish(0)}
    if(outcome==='port-busy')return finish(2);
    if(ready)return restart?start():finish(code||0);
    if(p.directory!=='.'&&p.previous!==p.directory&&existsSync(join(root,p.previous,'server.mjs'))){console.error('Bản mới không khởi động được. Đang quay lại bản trước...');writePointer(root,{directory:p.previous,previous:'.'});return start()}
    console.error('Không thể khởi động. Dữ liệu trong thư mục data vẫn được giữ nguyên.');finish(code||1);
   });
  }
  start();
 });
}
