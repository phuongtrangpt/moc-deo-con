'use client';
import {useState} from 'react';import {Printer} from 'lucide-react';import {ean13Bars,isEan13} from '../lib/barcode';
const money=(n:number)=>new Intl.NumberFormat('vi-VN').format(n||0)+'\u00a0₫';
/** 113 modules wide with quiet zones; at 42,375 mm each module is exactly 3 dots on a 203 dpi printer. */
export function Barcode({code}:{code:string}){
 const bars=ean13Bars(code);return <svg className="barcode" viewBox="0 0 113 34" preserveAspectRatio="none" shapeRendering="crispEdges" role="img" aria-label={'Mã vạch '+code}><rect width="113" height="34" fill="#fff"/>{[...bars.matchAll(/1+/g)].map(m=><rect key={m.index} x={11+m.index!} y="0" width={m[0].length} height="34" fill="#000"/>)}</svg>;
}
export default function BarcodeLabel({product,price,busy,onCreate,onAssign,paper=80}:any){
 const [code,setCode]=useState('');
 const [copies,setCopies]=useState('1'),n=Math.min(100,Math.max(1,Number(copies)||1));
 if(!product.barcode)return <><h2>Tem mã vạch · {product.name}</h2><p>Mặt hàng chưa có mã vạch. Nếu bao bì đã in sẵn mã, hãy quét mã đó vào ô dưới. Chỉ tạo mã nội bộ khi hàng không có mã.</p><form onSubmit={e=>{e.preventDefault();if(code.trim())onAssign(code.trim())}}><label>Mã trên bao bì<input autoFocus autoComplete="off" maxLength={32} value={code} onChange={e=>setCode(e.target.value)}/></label><button className="primary wide" disabled={busy||!code.trim()}>Lưu mã này</button></form><button className="secondary wide" disabled={busy} onClick={onCreate}>Tạo mã nội bộ</button></>;
 if(!isEan13(product.barcode))return <><h2>Tem mã vạch · {product.name}</h2><div className="info-note">Mã {product.barcode} không phải loại 13 số nên chưa in tem được. Quét mã trên bao bì vẫn bán bình thường.</div></>;
 return <><h2 className="no-print">Tem mã vạch</h2><label className="no-print">Số tem cần in (tối đa 100)<input inputMode="numeric" value={copies} onChange={e=>setCopies(e.target.value.replace(/\D/g,'').slice(0,3))}/></label>
  <div id="print-bill" className="bill labels">{Array.from({length:n},(_,i)=><div className={'label'+(i?' label-more':'')} key={i}><b>{product.name}</b><Barcode code={product.barcode}/><span>{product.barcode}</span><strong>{money(price)}</strong></div>)}</div>
  <button className="primary wide no-print" onClick={()=>window.print()}><Printer size={18}/>In {n} tem (giấy {paper} mm)</button></>;
}
