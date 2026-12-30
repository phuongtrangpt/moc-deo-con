'use client';
import {useEffect,useRef,useState} from 'react';import {Camera,Images,Trash2} from 'lucide-react';import IconPicker from './icon-picker';import {ICON,iconUrl} from '../lib/food-icons';
const blobOf=(c:HTMLCanvasElement,type:string,q:number)=>new Promise<Blob|null>(r=>c.toBlob(r,type,q));
/** Shrinks a photo in the browser to at most 600 px and about 60 KB. Browsers without WebP (iPhone) get JPEG. */
export async function shrinkPhoto(file:Blob){
 const image=await createImageBitmap(file,{imageOrientation:'from-image'});let best:Blob|null=null;
 for(const size of [600,480,400]){
  const scale=Math.min(1,size/Math.max(image.width,image.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(image.width*scale));c.height=Math.max(1,Math.round(image.height*scale));const x=c.getContext('2d')!;x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(image,0,0,c.width,c.height);
  for(const q of [.82,.7,.55]){let b=await blobOf(c,'image/webp',q);if(b?.type!=='image/webp')b=await blobOf(c,'image/jpeg',q);if(b&&(!best||b.size<best.size))best=b;if(best&&best.size<=60_000)return best}
 }
 if(!best)throw Error('Không nén được ảnh');return best;
}
export async function sendPhoto(itemId:string,photo:Blob|string|null){const icon=typeof photo==='string',r=await fetch('/api/image?item='+encodeURIComponent(itemId)+(icon?'&icon='+encodeURIComponent(photo.slice(ICON.length)):''),{method:'POST',body:icon||!photo?new Blob([]):photo});if(!r.ok)throw Error((await r.json().catch(()=>({}))).error||'Không lưu được ảnh')}
export const photoUrl=(name?:string)=>!name?'':name.startsWith(ICON)?iconUrl(name):'/uploads/items/'+name;
/** value: undefined keeps the saved picture, null removes it, a Blob or the name of a library icon replaces it. */
export default function ItemPhoto({saved,value,onChange}:{saved?:string;value?:Blob|string|null;onChange:(b:Blob|string|null)=>void}){
 const input=useRef<HTMLInputElement>(null),[error,E]=useState(''),[busy,B]=useState(false),[url,U]=useState(''),[library,LIB]=useState(false);
 useEffect(()=>{if(!value||typeof value==='string'){U('');return}const u=URL.createObjectURL(value);U(u);return()=>URL.revokeObjectURL(u)},[value]);const shown=value===null?'':typeof value==='string'?photoUrl(value):url||photoUrl(saved);
 return <div className="item-photo">{shown?<img src={shown} alt="Ảnh món"/>:<div><Camera size={26}/></div>}<div><button type="button" className="secondary" disabled={busy} onClick={()=>input.current?.click()}><Camera size={17}/>{busy?'Đang nén ảnh…':'Chụp / tải ảnh'}</button><button type="button" className="secondary" onClick={()=>LIB(true)}><Images size={17}/>Chọn từ thư viện có sẵn</button>{shown&&<button type="button" className="text-button" onClick={()=>onChange(null)}><Trash2 size={15}/>Bỏ ảnh</button>}{error&&<div className="error">{error}</div>}</div>{library&&<IconPicker chosen={typeof value==='string'?value:value===undefined?saved:undefined} onPick={name=>{E('');LIB(false);onChange(name)}} onClose={()=>LIB(false)}/>}<input ref={input} type="file" accept="image/*" hidden onChange={async e=>{const f=e.target.files?.[0];e.target.value='';if(!f)return;E('');B(true);try{onChange(await shrinkPhoto(f))}catch{E('Không đọc được ảnh này. Hãy chọn ảnh khác.')}finally{B(false)}}}/></div>;
}
