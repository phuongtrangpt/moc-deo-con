'use client';
import {useState} from 'react';import {Package,QrCode} from 'lucide-react';import {orderAt,type DiningTable,type Order} from '../lib/domain';import {STATES,minutes,nameOf,stateOf} from './cashier';
const money=(n:number)=>new Intl.NumberFormat('vi-VN').format(n||0)+'\u00a0₫';
/** Waiter's phone: scan a table, or go back to one that is open. */
export default function TableBoard({tables,orders,drafts,qrOnly,onSelect,onOrder,onTakeaway,onScan}:any){
 const [empties,setEmpties]=useState(false),open:Order[]=orders.filter((o:Order)=>o.status==='open').sort((a:Order,b:Order)=>nameOf(a).localeCompare(nameOf(b),'vi',{numeric:true})),free:DiningTable[]=tables.filter((t:DiningTable)=>t.active&&!orderAt(open,t.id));
 return <section className="table-board">{onScan&&<button type="button" className="primary scan-open" onClick={onScan}><QrCode size={34}/>Quét QR mở bàn</button>}
  <h2 className="desk-title">Bàn đang mở <i>{open.length}</i></h2>{open.length?<div className="desk-grid">{open.map(o=>{const k=stateOf(o);return <button type="button" key={o.id} className={'desk-card '+k} onClick={()=>onOrder(o)}><b>{nameOf(o)}</b><strong>{o.lines.length?o.lines.reduce((v,l)=>v+l.qty,0)+' món · '+money(o.total):'Chưa gọi món'}</strong><span>{STATES[k]} · {minutes(k==='serving'?o.created:o.billing!.at)}</span>{drafts.has(o.id)&&<small>Có món chưa gửi</small>}</button>})}</div>:<p className="muted">Chưa có bàn nào. Quét mã QR dán trên bàn để bắt đầu.</p>}
  <div className="desk-tools"><button type="button" className="secondary" onClick={onTakeaway}><Package size={17}/>Đơn mang đi</button><button type="button" className="secondary" aria-expanded={empties} onClick={()=>setEmpties(!empties)}>{empties?'Ẩn bàn trống':'Hiện bàn trống ('+free.length+')'}</button></div>
  {empties&&<div className="desk-grid small">{free.map(t=><button type="button" key={t.id} className="desk-card free" disabled={qrOnly} onClick={()=>onSelect(t.id)}><b>{t.name}</b><span>{qrOnly?'Quét QR để mở':'Trống'}</span></button>)}</div>}
 </section>;
}
