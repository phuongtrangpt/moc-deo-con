import {mkdir} from 'node:fs/promises';import {dirname,join,resolve} from 'node:path';import {fileURLToPath} from 'node:url';
import {supervise} from './supervisor.mjs';
const root=resolve(process.env.MOC_INSTALL_ROOT||dirname(fileURLToPath(import.meta.url))),data=resolve(process.env.MOC_DATA_DIR||join(root,'data'));await mkdir(data,{recursive:true});
process.exitCode=await supervise({root,data,port:Number(process.env.PORT||8099),browser:process.env.MOC_OPEN_BROWSER==='1',onReady:m=>process.send?.(m)});
if(process.send)process.disconnect?.();
