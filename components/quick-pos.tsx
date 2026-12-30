'use client';
import {useEffect,useRef,useState} from 'react';import {ScanLine,Minus,Plus,Trash2,Check} from 'lucide-react';import type {Item,Line} from '../lib/domain';
const money=(n:number)=>new Intl.NumberFormat('vi-VN').format(n||0)+'\u00a0₫';
const plain=(s:string)=>s.toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d');
/** Selling with a USB scanner, which types the code and presses Enter. */
export default function QuickPos({draft,items,left,total,paused,busy,online,maySell,mayPay,onScan,onAdd,onLine,onRemove,onDiscard,onSave,onPay,onOther}:any){
 const input=useRef<HTMLInputElement>(null),[text,setText]=useState(''),[last,setLast]=useState<any>(null),[received,setReceived]=useState('');
 const desktop=()=>window.matchMedia('(pointer:fine)').matches;
 useEffect(()=>{if(!paused&&desktop())input.current?.focus()},[paused]);
 // A scan must reach the box even after a click elsewhere, but never while another field is being typed in.
 useEffect(()=>{if(paused)return;const key=(e:KeyboardEvent)=>{const t=e.target as HTMLElement;if(e.ctrlKey||e.altKey||e.metaKey||e.key.length!==1||['INPUT','TEXTAREA','SELECT'].includes(t?.tagName))return;input.current?.focus()};document.addEventListener('keydown',key);return()=>document.removeEventListener('keydown',key)},[paused]);
 const refocus=()=>{if(desktop())setTimeout(()=>input.current?.focus(),0)};
 const query=plain(text.trim()),found=query&&!/^\d{6,}$/.test(query)?items.filter((i:Item)=>i.active&&i.category!=='Topping'&&plain(i.name).includes(query)).slice(0,12):[];
 function enter(value:string){const code=value.trim();if(!code)return;setText('');const name=onScan(code);if(name==='')return setLast(null);if(name){setLast({ok:true,name});return}if(found.length===1){if(onAdd(found[0]))setLast({ok:true,name:found[0].name});return}if(found.length){setText(value);return}setLast({ok:false,name:code})}
 const count=draft.lines.reduce((n:number,l:Line)=>n+l.qty,0),given=Number(received||0),short=!!received&&given<total,change=received?Math.max(0,given-total):0,ready=!busy&&online&&!!draft.lines.length&&maySell&&mayPay&&!short;
 useEffect(()=>{if(!draft.lines.length)setReceived('')},[draft.lines.length]);
 const pay=useRef<any>(null);pay.current=()=>{if(ready)onPay(change)};
 useEffect(()=>{if(paused)return;const key=(e:KeyboardEvent)=>{if(e.key==='F9'){e.preventDefault();pay.current()}};document.addEventListener('keydown',key);return()=>document.removeEventListener('keydown',key)},[paused]);
 return <div className="mart">
  <section className="panel mart-main">
   <div className="quick-scan"><ScanLine size={26}/><input ref={input} data-scan="" aria-label="Quét mã vạch hoặc gõ tên hàng" placeholder="Quét mã hàng, mã phiếu tạm tính hoặc gõ tên…" autoComplete="off" spellCheck={false} value={text} disabled={!maySell} onChange={e=>setText(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();enter(e.currentTarget.value)}if(e.key==='Escape')setText('')}}/></div>
   {last&&!text&&<div className={'quick-last '+(last.ok?'':'bad')} role="status">{last.ok?'Đã thêm: '+last.name:'Không tìm thấy: '+last.name}</div>}
   {found.length>0&&<div className="quick-found">{found.map((i:Item)=><button type="button" key={i.id} onClick={()=>{if(onAdd(i))setLast({ok:true,name:i.name});setText('');refocus()}}><b>{i.name}</b><span>{money(i.price)}</span></button>)}</div>}
   {!draft.lines.length?<div className="empty large"><ScanLine size={48} strokeWidth={1.3}/><h3>Sẵn sàng quét hàng</h3><p>Quét lại cùng món thì số lượng tự tăng. Món không có mã: gõ tên để tìm.</p></div>:
   <table className="mart-table"><thead><tr><th>STT</th><th>Tên hàng</th><th>Đơn giá</th><th>Số lượng</th><th>Thành tiền</th><th><span className="sr-only">Xóa</span></th></tr></thead><tbody>{draft.lines.map((l:Line,n:number)=>{const price=l.price+l.toppings.reduce((v,t)=>v+t.price,0);return <tr key={l.id}><td>{n+1}</td><td><b>{l.name}</b>{(l.toppings.length>0||l.note)&&<small>{[l.toppings.map(t=>t.name).join(', '),l.note].filter(Boolean).join(' · ')}</small>}{left(l.itemId)!==null&&<small className="stock-warning">Kho chỉ còn {left(l.itemId)}. Vẫn bán được.</small>}</td><td>{money(price)}</td><td><div className="qty"><button type="button" aria-label={'Giảm '+l.name} disabled={l.qty<2} onClick={()=>{onLine(l.id,l.qty-1);refocus()}}><Minus size={20}/></button><b>{l.qty}</b><button type="button" aria-label={'Tăng '+l.name} onClick={()=>{onLine(l.id,l.qty+1);refocus()}}><Plus size={20}/></button></div></td><td><strong>{money(price*l.qty)}</strong></td><td><button type="button" className="quick-remove" aria-label={'Xóa '+l.name} onClick={()=>{onRemove(l.id);refocus()}}><Trash2 size={20}/></button></td></tr>})}</tbody></table>}
  </section>
  <aside className="panel mart-pay"><div className="mart-row"><span>Tổng số lượng</span><b>{count}</b></div><div className="mart-total"><span>Tổng tiền</span><strong>{money(total)}</strong></div>
   {mayPay&&<><label>Khách đưa<input inputMode="numeric" aria-label="Khách đưa" placeholder="Đưa đủ" value={received?new Intl.NumberFormat('vi-VN').format(given):''} onChange={e=>setReceived(e.target.value.replace(/\D/g,'').slice(0,10))} onKeyDown={e=>{if(e.key==='Enter')refocus()}}/></label><div className="quick-money">{[50000,100000,200000,500000].map(n=><button type="button" key={n} onClick={()=>{setReceived(String(n));refocus()}}>{new Intl.NumberFormat('vi-VN').format(n)}</button>)}</div>
   <div className={'mart-row change '+(short?'short':'')}><span>{short?'Còn thiếu':'Tiền thừa'}</span><b>{money(short?total-given:change)}</b></div></>}
   <div className="mart-actions"><button type="button" className="secondary" disabled={busy||!online||!draft.lines.length||!maySell} onClick={onSave}><Check size={18}/>Lưu đơn chờ</button><button type="button" className="secondary" disabled={!draft.lines.length} onClick={onDiscard}>Bỏ đơn</button></div>
   {mayPay&&<><button type="button" className="secondary" disabled={busy||!online||!draft.lines.length||!maySell} onClick={onOther}>Chuyển khoản, kết hợp, ghi nợ</button><button type="button" className="primary mart-go" disabled={!ready} onClick={()=>pay.current()}>THANH TOÁN & IN BILL<kbd>F9</kbd></button></>}</aside>
 </div>;
}
