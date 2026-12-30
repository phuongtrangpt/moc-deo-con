// Builds MocDeoCon.exe (Node single executable). Run on Windows, after `npm run build`.
import {build} from 'esbuild';import {inject} from 'postject';import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs';import {join,resolve} from 'node:path';
import {VERSION} from '../lib/version.ts';import {FILES} from './updater.mjs';
if(process.platform!=='win32')throw Error('Chỉ đóng gói MocDeoCon.exe được trên Windows');
const node=process.env.MOC_NODE_EXE||process.execPath,app=resolve('outputs/Moc_Deo_Con_v'+VERSION),work=resolve('outputs/.exe-build'),out=resolve('outputs/MocDeoCon.exe');
const nodeVersion=execFileSync(node,['--version'],{encoding:'utf8'}).trim();if(!nodeVersion.startsWith('v24.'))throw Error('Cần Node.js 24 để đóng gói, đang là '+nodeVersion+'. Đặt MOC_NODE_EXE trỏ tới node.exe bản 24.');
/** Node's signature stops matching once the file changes; drop it instead of shipping a broken one. */
function stripSignature(file){
 const pe=file.readUInt32LE(0x3c);if(file.toString('latin1',pe,pe+4)!=='PE\0\0'||file.readUInt16LE(pe+24)!==0x20b)throw Error('node.exe không đúng định dạng 64-bit');
 const entry=pe+24+112+4*8,offset=file.readUInt32LE(entry),size=file.readUInt32LE(entry+4);if(!offset)return file;
 if(offset+size!==file.length)throw Error('Chữ ký số không nằm ở cuối node.exe');
 file.writeBigUInt64LE(0n,entry);return file.subarray(0,offset);
}
rmSync(work,{recursive:true,force:true});mkdirSync(work,{recursive:true});
await build({entryPoints:['local/launcher.mjs'],bundle:true,format:'cjs',platform:'node',target:'node24',outfile:join(work,'launcher.cjs')});
const config=join(work,'sea.json'),blob=join(work,'app.blob');
writeFileSync(config,JSON.stringify({main:join(work,'launcher.cjs'),output:blob,disableExperimentalSEAWarning:true,assets:Object.fromEntries(FILES.map(f=>[f,join(app,f)]))}));
execFileSync(node,['--experimental-sea-config',config],{stdio:'inherit'});
/** Marks the exe as a windowed program, so double-clicking opens no console. */
function hideConsole(file){const at=file.readUInt32LE(0x3c)+24+68;if(file.readUInt16LE(at)!==3)throw Error('node.exe không phải chương trình console');file.writeUInt16LE(2,at);return file}
writeFileSync(out,hideConsole(stripSignature(readFileSync(node))));
await inject(out,'NODE_SEA_BLOB',readFileSync(blob),{sentinelFuse:'NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2'});
rmSync(work,{recursive:true,force:true});console.log(out);
