'use client';
import {useEffect,useRef,useState} from 'react';import {ArrowRightLeft,Bell,Package,Pencil,Plus,Printer,QrCode,Scissors,UtensilsCrossed,Wallet,X} from 'lucide-react';import {orderAt,sum,type DiningTable,type Order} from '../lib/domain';
const money=(n:number)=>new Intl.NumberFormat('vi-VN').format(n||0)+'\u00a0₫';
export const stateOf=(o:Order)=>o.billing?.state==='CHO_THANH_TOAN'?'wait':o.billing?.state==='DA_IN_TAM_TINH'?'printed':'serving';
export const STATES={wait:'Chờ thanh toán',printed:'Đã in tạm tính',serving:'Đang phục vụ'} as const;
export const minutes=(at:string)=>{const m=Math.max(0,Math.floor((Date.now()-Date.parse(at))/60000));return m<1?'vừa xong':m<60?m+' phút':Math.floor(m/60)+' giờ '+m%60+' phút'};
export const nameOf=(o:Order)=>o.tableName||o.type;
/** Cashier's screen: every open table on the left, the chosen bill and what to do with it on the right. */
export default function Cashier({orders,tables,selected,onSelect,drafts,busy,online,may,admin,qrOnly,onOpen,onTakeaway,onScan,onManage,onEdit,onPrint,onPay,onRequest,onMove,onSplit,onClose,onCancel}:any){
 const [empties,setEmpties]=useState(false),open:Order[]=orders.filter((o:Order)=>o.status==='open'),free:DiningTable[]=tables.filter((t:DiningTable)=>t.active&&!orderAt(open,t.id)),order=open.find(o=>o.id===selected);
 const group=(k:string)=>open.filter(o=>stateOf(o)===k).sort((a,b)=>k==='serving'?a.created.localeCompare(b.created):a.billing!.at.localeCompare(b.billing!.at));
 const card=(o:Order)=>{const k=stateOf(o);return <button type="button" key={o.id} className={'desk-card '+k+(o.id===selected?' chosen':'')} aria-pressed={o.id===selected} onClick={()=>onSelect(o.id)}><b>{nameOf(o)}</b><strong>{money(o.total)}</strong><span>{STATES[k]} · {minutes(k==='serving'?o.created:o.billing!.at)}</span><small>{o.code}{drafts.has(o.id)?' · Có món chưa lưu':''}</small></button>};
 return <div className="desk">
  <section className="desk-list"><div className="desk-tools">{onScan&&<button type="button" className="secondary" onClick={onScan}><QrCode size={18}/>Quét QR bàn</button>}<button type="button" className="secondary" onClick={onTakeaway}><Package size={18}/>Đơn mang đi</button><button type="button" className="secondary" aria-expanded={empties} onClick={()=>setEmpties(!empties)}>{empties?'Ẩn bàn trống':'Hiện bàn trống ('+free.length+')'}</button></div>
   {(['wait','printed','serving'] as const).map(k=>{const list=group(k);return list.length>0&&<div key={k}><h2 className={'desk-title '+k}>{STATES[k]} <i>{list.length}</i></h2><div className="desk-grid">{list.map(card)}</div></div>})}
   {!open.length&&<div className="empty large"><UtensilsCrossed size={42} strokeWidth={1.3}/><h3>Chưa có bàn nào đang mở</h3><p>Nhân viên quét QR tại bàn để mở bàn. Bàn đang phục vụ sẽ hiện ở đây.</p></div>}
   {empties&&<><h2 className="desk-title">Bàn trống <i>{free.length}</i></h2>{qrOnly&&<p className="muted">Bàn trống mở bằng mã QR dán tại bàn.{!admin&&' Cần mở tay thì chủ quán đăng nhập.'}</p>}<div className="desk-grid">{free.map(t=><button type="button" key={t.id} className="desk-card free" disabled={qrOnly&&!admin} onClick={()=>onOpen(t.id)}><b>{t.name}</b><span>{qrOnly&&!admin?'Trống':'Trống · mở bàn'}</span></button>)}</div>{!tables.length&&<button type="button" className="primary" onClick={onManage}><Plus size={17}/>Thêm bàn</button>}</>}
  </section>
  <section className="panel desk-bill">{!order?<div className="empty large"><Wallet size={42} strokeWidth={1.3}/><h3>Chọn một bàn để thanh toán</h3><p>Hoặc quét mã vạch trên phiếu tạm tính để chốt đơn ngay.</p></div>:<>
   <header><div><h2>{nameOf(order)}</h2><p>{order.code} · {order.customerName}<br/>Mở {minutes(order.created)}{order.openedBy?' · '+order.openedBy:''}</p></div><span className={'desk-state '+stateOf(order)}>{STATES[stateOf(order)]}</span></header>
   {order.billing&&<p className="muted desk-note">{stateOf(order)==='wait'?'Báo bởi ':'In bởi '}{order.billing.by} · {minutes(order.billing.at)}</p>}
   {drafts.has(order.id)&&<div className="info-note">Bàn này có món đang soạn chưa lưu trên máy này. Bấm Sửa / thêm món để lưu trước khi in hoặc thu tiền.</div>}
   <div className="desk-lines">{order.lines.map(l=><div key={l.id}><b>{l.qty} ×</b><span>{l.name}{(l.toppings.length>0||l.note)&&<small>{[l.toppings.map(t=>t.name).join(', '),l.note].filter(Boolean).join(' · ')}</small>}</span><strong>{money(sum([l]))}</strong></div>)}{!order.lines.length&&<p className="muted">Bàn đã mở, chưa gọi món.</p>}</div>
   <div className="desk-total"><span>{order.lines.reduce((v,l)=>v+l.qty,0)} món · Tổng cộng</span><strong>{money(order.total)}</strong></div>
   {order.lines.length>0&&(may.pay?stateOf(order)==='printed'?<div className="desk-main"><button type="button" className="primary" disabled={busy||!online||drafts.has(order.id)} onClick={()=>onPay(order)}><Wallet size={20}/>Chốt đơn & In hóa đơn</button><button type="button" className="secondary" disabled={busy||!online||drafts.has(order.id)} onClick={()=>onPrint(order)}><Printer size={19}/>In lại tạm tính</button></div>:<div className="desk-main"><button type="button" className="primary" disabled={busy||!online||drafts.has(order.id)} onClick={()=>onPrint(order)}><Printer size={20}/>In tạm tính</button><button type="button" className="secondary strong" disabled={busy||!online||drafts.has(order.id)} onClick={()=>onPay(order)}><Wallet size={19}/>Thanh toán luôn & In bill</button></div>:<div className="desk-main"><button type="button" className="primary" disabled={busy||!online||stateOf(order)!=='serving'} onClick={()=>onRequest(order)}><Bell size={20}/>{stateOf(order)==='serving'?'Báo thanh toán':'Đã báo quầy'}</button></div>)}
   <div className="desk-more"><button type="button" disabled={!may.sell} onClick={()=>onEdit(order)}><Pencil size={16}/>Sửa / thêm món</button>{may.move&&<button type="button" onClick={()=>onMove(order)}><ArrowRightLeft size={16}/>Chuyển / gộp</button>}{may.move&&(order.lines.length>0||!!order.tables?.length)&&<button type="button" onClick={()=>onSplit(order)}><Scissors size={16}/>Tách bàn / món</button>}{!order.lines.length?<button type="button" disabled={busy} onClick={()=>onClose(order)}><X size={16}/>Trả bàn trống</button>:may.cancel&&<button type="button" className="danger" onClick={()=>onCancel(order)}><X size={16}/>Hủy đơn</button>}</div>
  </>}</section>
 </div>;
}
/** Tells the cashier, on any screen, that a table asked for the bill. Browsers allow sound only after a first click. */
export function BillCalls({orders,onOpen}:{orders:Order[];onOpen:(o:Order)=>void}){
 const seen=useRef<Map<string,string>|null>(null),audio=useRef<AudioContext|null>(null),[calls,setCalls]=useState<string[]>([]);
 const waiting=orders.filter(o=>o.status==='open'&&o.billing?.state==='CHO_THANH_TOAN'),key=waiting.map(o=>o.id+o.billing!.at).join();
 useEffect(()=>{const wake=()=>{try{audio.current??=new AudioContext();audio.current.resume()}catch{}};document.addEventListener('pointerdown',wake);document.addEventListener('keydown',wake);return()=>{document.removeEventListener('pointerdown',wake);document.removeEventListener('keydown',wake);audio.current?.close()}},[]);
 useEffect(()=>{
  const fresh=seen.current?waiting.filter(o=>seen.current!.get(o.id)!==o.billing!.at):[];seen.current=new Map(waiting.map(o=>[o.id,o.billing!.at]));
  setCalls(c=>[...new Set([...c.filter(id=>seen.current!.has(id)),...fresh.map(o=>o.id)])]);
  const a=audio.current;if(fresh.length&&a?.state==='running')for(const [i,hz] of [880,1175].entries()){const o=a.createOscillator(),g=a.createGain(),t=a.currentTime+i*.2;o.frequency.value=hz;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.18,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+.45);o.connect(g).connect(a.destination);o.start(t);o.stop(t+.5)}
 },[key]);
 useEffect(()=>{const plain=document.title.replace(/^\(\d+\) /,'');document.title=(waiting.length?'('+waiting.length+') ':'')+plain;return()=>{document.title=plain}},[waiting.length]);
 const drop=(id:string)=>setCalls(c=>c.filter(x=>x!==id)),shown=waiting.filter(o=>calls.includes(o.id));
 return shown.length?<div className="bill-calls" role="status">{shown.map(o=><div key={o.id}><Bell size={22}/><button type="button" onClick={()=>{drop(o.id);onOpen(o)}}><b>{nameOf(o)} báo thanh toán</b><span>{money(o.total)} · {o.billing!.by}</span></button><button type="button" aria-label="Đóng thông báo" onClick={()=>drop(o.id)}><X size={18}/></button></div>)}</div>:null;
}
