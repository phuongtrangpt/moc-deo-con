import {mkdir,readFile,rename,rm,writeFile} from 'node:fs/promises';import {join} from 'node:path';
export const IMAGE_LIMIT=250_000;
const NAME=/^[a-f0-9]{32}\.(jpg|webp)$/;
const folder=(data:string)=>join(data,'uploads','items');
/** Trusts the bytes, not the name or type the browser sent. */
export function imageType(b:Uint8Array){
 if(b[0]===0xff&&b[1]===0xd8&&b[2]===0xff)return 'jpg';
 const text=(from:number)=>String.fromCharCode(...b.subarray(from,from+4));return b.length>16&&text(0)==='RIFF'&&text(8)==='WEBP'?'webp':null;
}
export async function storeImage(data:string,bytes:Uint8Array){
 if(bytes.length>IMAGE_LIMIT)throw Error('Ảnh quá lớn');const type=imageType(bytes);if(!type)throw Error('Tệp không phải ảnh JPG hoặc WebP');
 const name=crypto.randomUUID().replaceAll('-','')+'.'+type,dir=folder(data);await mkdir(dir,{recursive:true});await writeFile(join(dir,name+'.tmp'),bytes);await rename(join(dir,name+'.tmp'),join(dir,name));return name;
}
export const dropImage=async(data:string,name?:string|null)=>{if(name&&NAME.test(name))await rm(join(folder(data),name),{force:true})};
export async function serveImage(data:string,name:string){
 if(!NAME.test(name))return null;
 try{return {bytes:await readFile(join(folder(data),name)),type:name.endsWith('webp')?'image/webp':'image/jpeg'}}catch{return null}
}
