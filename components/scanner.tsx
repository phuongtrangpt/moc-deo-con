'use client';
import {useEffect,useRef,useState} from 'react';import {ScanLine} from 'lucide-react';
/**
 * A USB scanner types a code very fast and presses Enter. This catches a scan wherever the cursor is, and puts back
 * the field it landed in, so a code never ends up in a quantity or price. Inputs marked data-scan handle Enter themselves.
 */
export function useScanner(enabled:boolean,onScan:(code:string)=>void,only?:(code:string)=>boolean){
 const latest=useRef(onScan),filter=useRef(only);latest.current=onScan;filter.current=only;
 // With `only`, those codes are taken first on every screen, also from boxes that handle scans themselves.
 const target=only?window:document;
 useEffect(()=>{
  if(!enabled)return;let text='',last=0,field:HTMLInputElement|null=null,before='';
  const key=(e:KeyboardEvent)=>{
   const t=e.target as HTMLElement,quick=e.timeStamp-last<60;last=e.timeStamp;
   if(e.key==='Enter'){
    const code=quick?text:'';text='';if(code.length<6||(filter.current?!filter.current(code):t?.dataset?.scan!==undefined))return;
    e.preventDefault();e.stopImmediatePropagation();
    if(field){const proto=field.tagName==='TEXTAREA'?HTMLTextAreaElement:HTMLInputElement;Object.getOwnPropertyDescriptor(proto.prototype,'value')!.set!.call(field,before);field.dispatchEvent(new Event('input',{bubbles:true}))}
    latest.current(code);return;
   }
   if(e.key.length!==1||e.ctrlKey||e.altKey||e.metaKey)return;
   if(!quick||!text){text='';field=['INPUT','TEXTAREA'].includes(t?.tagName)?t as HTMLInputElement:null;before=field?.value||''}
   text+=e.key;
  };
  target.addEventListener('keydown',key as any,true);return()=>target.removeEventListener('keydown',key as any,true);
 },[enabled]);
}
/** onEnter returns what happened, shown under the box. */
export function ScanBox({onEnter,message,placeholder='Quét mã vạch hoặc gõ tên hàng rồi nhấn Enter'}:any){
 const [text,setText]=useState('');
 return <><div className="quick-scan stock-scan"><ScanLine size={22}/><input data-scan="" aria-label="Quét mã vạch" placeholder={placeholder} autoComplete="off" spellCheck={false} value={text} onChange={e=>setText(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();const v=e.currentTarget.value.trim();if(v&&onEnter(v))setText('')}}}/></div>{message&&<div className={'quick-last '+(message.ok?'':'bad')} role="status">{message.text}</div>}</>;
}
