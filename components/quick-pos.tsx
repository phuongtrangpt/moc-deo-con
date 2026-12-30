'use client';
import {useEffect,useRef,useState} from 'react';import {ScanLine,Minus,Plus,Trash2,Check,ArrowUpRight} from 'lucide-react';import type {Item,Line} from '../lib/domain';
const money=(n:number)=>new Intl.NumberFormat('vi-VN').format(n||0)+' ₫';
const plain=(s:string)=>s.toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d');
/** Selling with a USB scanner, which types the code and presses Enter. */
export default function QuickPos({draft,items,left,total,paused,busy,online,maySell,mayPay,onScan,onAdd,onLine,onRemove,onDiscard,onSave,onPay}:any){
 const input=useRef<HTMLInputElement>(null),[text,setText]=useState(''),[last,setLast]=useState<any>(null);
 const desktop=()=>window.matchMedia('(pointer:fine)').matches;
 useEffect(()=>{if(!paused&&desktop())input.current?.focus()},[paused]);
 // A scan must reach the box even after a click elsewhere, but never while another field is being typed in.
 useEffect(()=>{if(paused)return;const key=(e:KeyboardEvent)=>{const t=e.target as HTMLElement;if(e.ctrlKey||e.altKey||e.metaKey||e.key.length!==1||['INPUT','TEXTAREA','SELECT'].includes(t?.tagName))return;input.current?.focus()};document.addEventListener('keydown',key);return()=>document.removeEventListener('keydown',key)},[paused]);
 const refocus=()=>{if(desktop())setTimeout(()=>input.current?.focus(),0)};
 const query=plain(text.trim()),found=query&&!/^\d{6,}$/.test(query)?items.filter((i:Item)=>i.active&&i.category!=='Topping'&&plain(i.name).includes(query)).slice(0,12):[];
 function enter(value:string){const code=value.trim();if(!code)return;setText('');const name=onScan(code);if(name){setLast({ok:true,name});return}if(found.length===1){onAdd(found[0]);setLast({ok:true,name:found[0].name});return}if(found.length){setText(value);return}setLast({ok:false,name:code})}
 return <div className="quick">
  <section className="panel quick-main">
   <div className="quick-scan"><ScanLine size={24}/><input ref={input} data-scan="" aria-label="Quét mã vạch hoặc gõ tên hàng" placeholder="Quét mã vạch hoặc gõ tên hàng…" autoComplete="off" spellCheck={false} value={text} disabled={!maySell} onChange={e=>setText(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();enter(e.currentTarget.value)}if(e.key==='Escape')setText('')}}/></div>
   {last&&!text&&<div className={'quick-last '+(last.ok?'':'bad')} role="status">{last.ok?'Đã thêm: '+last.name:'Không tìm thấy: '+last.name}</div>}
   {found.length>0&&<div className="quick-found">{found.map((i:Item)=><button type="button" key={i.id} onClick={()=>{onAdd(i);setText('');setLast({ok:true,name:i.name});refocus()}}><b>{i.name}</b><span>{money(i.price)}</span></button>)}</div>}
   {!draft.lines.length?<div className="empty large"><ScanLine size={44} strokeWidth={1.3}/><h3>Sẵn sàng quét hàng</h3><p>Quét mã vạch để thêm vào đơn. Quét lại cùng món thì số lượng tự tăng.<br/>Món ăn không có mã: gõ tên để tìm.</p></div>:<div className="quick-lines">{draft.lines.map((l:Line,n:number)=><div className="quick-line" key={l.id}><i>{n+1}</i><div className="quick-name"><b>{l.name}</b><small>{money(l.price)}{l.toppings.length?' · '+l.toppings.map(t=>t.name).join(', '):''}{l.note?' · '+l.note:''}</small>{left(l.itemId)!==null&&<small className="stock-warning">Kho chỉ còn {left(l.itemId)}. Vẫn bán được.</small>}</div><div className="qty"><button aria-label={'Giảm '+l.name} onClick={()=>{onLine(l.id,Math.max(1,l.qty-1));refocus()}}><Minus size={16}/></button><b>{l.qty}</b><button aria-label={'Tăng '+l.name} onClick={()=>{onLine(l.id,l.qty+1);refocus()}}><Plus size={16}/></button></div><strong>{money((l.price+l.toppings.reduce((v,t)=>v+t.price,0))*l.qty)}</strong><button className="quick-remove" aria-label={'Xóa '+l.name} onClick={()=>{onRemove(l.id);refocus()}}><Trash2 size={18}/></button></div>)}</div>}
  </section>
  <aside className="panel quick-pay"><span>{draft.tableName||draft.type} · {draft.lines.reduce((n:number,l:Line)=>n+l.qty,0)} món</span><strong>{money(total)}</strong><button className="primary" disabled={busy||!online||!draft.lines.length||!maySell||!mayPay} onClick={onPay}>Thanh toán<ArrowUpRight size={20}/></button><button className="secondary" disabled={busy||!online||!draft.lines.length||!maySell} onClick={onSave}><Check size={18}/>Lưu đơn</button><button className="text-button" disabled={!draft.lines.length} onClick={onDiscard}>Bỏ đơn</button></aside>
 </div>;
}
