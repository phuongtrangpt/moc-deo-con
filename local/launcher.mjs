// Entry point of MocDeoCon.exe. build-exe.mjs bundles it to CommonJS, so no top-level await here.
import sea from 'node:sea';import net from 'node:net';import vm from 'node:vm';
import {createHash} from 'node:crypto';import {spawnSync} from 'node:child_process';import {Console} from 'node:console';import {Writable} from 'node:stream';import {appendFileSync,existsSync,mkdirSync,openSync,readFileSync,realpathSync,renameSync,rmSync,statSync,writeFileSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';import {pathToFileURL} from 'node:url';
import {openBrowser,probe,readPointer,supervise,writePointer} from './supervisor.mjs';import {FILES,newer} from './updater.mjs';
const port=Number(process.env.PORT||8099),browser=process.env.MOC_OPEN_BROWSER!=='0';
// The exe has no console window: messages go to dialogs and data/nhat-ky.txt. MOC_CONSOLE=1 prints them instead (tests, troubleshooting).
const plain=process.env.MOC_CONSOLE==='1';
/** Returns true for "Yes". The text travels in the environment, so it needs no escaping. */
function dialog(message,question=false){
 const script="Add-Type -AssemblyName System.Windows.Forms;$f=New-Object System.Windows.Forms.Form;$f.TopMost=$true;[int][System.Windows.Forms.MessageBox]::Show($f,$env:MOC_MESSAGE,'Mốc Đèo Cón',"+(question?"'YesNo','Question','Button2'":"'OK','Information'")+")";
 const r=spawnSync('powershell.exe',['-NoProfile','-STA','-EncodedCommand',Buffer.from(script,'utf16le').toString('base64')],{env:{...process.env,MOC_MESSAGE:message},windowsHide:true,encoding:'utf8'});return r.stdout?.trim()==='6';
}
function stop(code,message){if(message){console.error('\n'+message);if(!plain)dialog(message)}process.exit(code)}
/** From here on, output goes to the log file. Returns where the server process should write. */
function openLog(data){
 if(plain)return 'inherit';const file=join(data,'nhat-ky.txt');try{if(statSync(file).size>2_000_000)renameSync(file,join(data,'nhat-ky-cu.txt'))}catch{}
 const stream=new Writable({write(chunk,_,done){try{appendFileSync(file,chunk)}catch{}done()}});globalThis.console=new Console({stdout:stream,stderr:stream});console.log('\n=== '+new Date().toLocaleString('vi-VN')+' ===');return openSync(file,'a');
}
/** Windows frees a named pipe when its process ends, so a crash never leaves a stale lock. */
async function acquireLock(root){
 const pipe='\\\\.\\pipe\\moc-deo-con-'+createHash('sha256').update(realpathSync.native(root).toLowerCase()).digest('hex').slice(0,24);
 let ready=false;const waiting=[];const server=net.createServer(s=>{s.on('error',()=>{});if(ready)s.end('ready');else waiting.push(s)});
 const owned=await new Promise(done=>{server.once('error',()=>done(false));server.listen(pipe,()=>done(true))});
 if(owned)return {owned,ready(){ready=true;for(const s of waiting.splice(0))s.end('started')}};
 console.log('Mốc Đèo Cón đang được mở ở cửa sổ khác. Vui lòng chờ...');
 const answer=await new Promise(done=>{let text='';const c=net.connect(pipe);c.on('data',d=>text+=d);c.on('error',()=>{});c.on('close',()=>done(text))});
 return {owned,running:answer==='ready',justStarted:answer==='started'};
}
/** Unpacks the embedded version, unless the installed one is newer (online updates win). */
function install(root){
 const embedded=JSON.parse(sea.getAsset('version.json','utf8')).version,directory='.versions/'+embedded,dest=join(root,directory),current=readPointer(root);
 let installed='';try{installed=JSON.parse(readFileSync(join(root,current.directory,'version.json'),'utf8')).version}catch{}
 if(installed&&newer(installed,embedded))return;
 const intact=FILES.every(f=>{try{return readFileSync(join(dest,f)).equals(Buffer.from(sea.getRawAsset(f)))}catch{return false}});
 if(!intact){
  const staging=join(root,'.versions/.staging-'+process.pid);rmSync(staging,{recursive:true,force:true});
  for(const f of FILES){const target=join(staging,f);mkdirSync(dirname(target),{recursive:true});writeFileSync(target,Buffer.from(sea.getRawAsset(f)))}
  rmSync(dest,{recursive:true,force:true});renameSync(staging,dest);
 }
 if(current.directory!==directory)writePointer(root,{directory,previous:current.directory});
}
async function main(){
 const root=dirname(process.execPath),data=resolve(process.env.MOC_DATA_DIR||join(root,'data')),embedded=JSON.parse(sea.getAsset('version.json','utf8')).version;
 console.log('MỐC ĐÈO CÓN - SỔ QUÁN');
 const lock=await acquireLock(root);
 if(!lock.owned){if(lock.justStarted)return stop(0);if(!lock.running)return stop(1,'Phần mềm chưa khởi động được. Hãy mở lại MocDeoCon.exe.');await openBrowser(port,browser);return stop(0)}
 const owner=await probe(port);
 if(owner.state==='ours'){await openBrowser(port,browser);return stop(0,'Trang vừa mở là của một bản Mốc Đèo Cón khác (phiên bản '+owner.version+') đang chạy từ thư mục khác, với dữ liệu và mật khẩu riêng.\n\nĐể mở quán ở thư mục này:\n'+root+'\nhãy tắt bản đang chạy (Quản trị → Tắt phần mềm, hoặc đóng cửa sổ đen) rồi mở lại MocDeoCon.exe.')}
 if(owner.state==='other')return stop(2,'Cổng '+port+' đang được phần mềm khác sử dụng. Hãy đóng phần mềm đó rồi mở lại.');
 if(!existsSync(join(data,'moc-deo-con.sqlite'))&&process.env.MOC_NEW_SHOP!=='1'){
  if(plain)return stop(3,'Chưa tạo quán mới vì không có người xác nhận.');
  if(!dialog('Chưa có dữ liệu quán tại:\n'+data+'\n\nNếu quán ĐÃ dùng phần mềm, hãy chọn No, rồi chép MocDeoCon.exe vào thư mục đang có thư mục data.\n\nTạo quán MỚI tại đây?',true))return stop(0);
 }
 mkdirSync(data,{recursive:true});const output=openLog(data);install(root);
 // The exe is also the Node runtime of its child process.
 const code=await supervise({root,data,port,browser,output,childEnv:entry=>({MOC_CHILD_ENTRY:entry}),onReady:()=>lock.ready()});
 return stop(code,code?'Phần mềm đã dừng do lỗi (mã '+code+'). Dữ liệu vẫn được giữ nguyên.\nChi tiết: '+join(data,'nhat-ky.txt'):'');
}
if(process.env.MOC_CHILD_ENTRY){
 const load=new vm.Script('u=>import(u)',{importModuleDynamically:vm.constants.USE_MAIN_CONTEXT_DEFAULT_LOADER}).runInThisContext();
 load(pathToFileURL(process.env.MOC_CHILD_ENTRY).href).catch(e=>{console.error(e);process.exit(1)});
}else main().catch(e=>stop(1,['EACCES','EPERM','EROFS'].includes(e.code)?'Không ghi được vào thư mục này. Hãy đặt MocDeoCon.exe ở thư mục khác, ví dụ D:\\MocDeoCon.\n'+e.message:'Lỗi: '+e.message));
