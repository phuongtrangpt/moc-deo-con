'use client';
import {useEffect,useRef,useState} from 'react';import qrcode from 'qrcode-generator';
export const paperOf=(settings:any):58|80=>Number(settings?.paper)===58?58:80;
/** The page size comes from the printer driver; the bill fills it up to what the roll can print (72 mm on K80). */
export function PaperStyle({paper}:{paper:58|80}){
 return <style>{paper===58?'@media print{@page{margin:2mm}}':'.bill{max-width:330px}@media print{@page{margin:2mm 4mm}#print-bill{width:100%!important;max-width:72mm!important}#print-bill p,#print-bill small{font-size:12px}#print-bill .bill-row,#print-bill .bill-item{font-size:13.5px}#print-bill .total{font-size:17px}#print-bill h2{font-size:20px}#print-bill h3{font-size:17px}}'}</style>;
}
/** Whole printer dots per module (8 dots/mm on a 203 dpi printer), at most `max` mm wide. */
export function QrCode({text,max=44,label='Mã QR'}:{text:string;max?:number;label?:string}){
 const qr=qrcode(0,'M');qr.addData(text);qr.make();const n=qr.getModuleCount(),total=n+8;let path='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))path+='M'+(x+4)+' '+(y+4)+'h1v1h-1z';
 const mm=Math.floor(max*8/total)*total/8;return <svg className="table-qr" style={{width:mm+'mm',height:mm+'mm'}} viewBox={`0 0 ${total} ${total}`} shapeRendering="crispEdges" role="img" aria-label={label}><rect width={total} height={total} fill="#fff"/><path d={path} fill="#000"/></svg>;
}
/** Opens the print dialog once, as soon as the page to print is on screen. */
export function useAutoPrint(on:boolean,after?:()=>void){
 const done=useRef(false),then=useRef(after);then.current=after;
 useEffect(()=>{if(!on||done.current)return;const t=setTimeout(()=>{done.current=true;window.print();then.current?.()},120);return()=>clearTimeout(t)},[on]);
}
/** True on phones: serving only, no money. */
export function usePhone(){
 const query='(max-width:700px)',[phone,set]=useState(()=>window.matchMedia(query).matches);
 useEffect(()=>{const m=window.matchMedia(query),f=()=>set(m.matches);m.addEventListener('change',f);return()=>m.removeEventListener('change',f)},[]);return phone;
}
