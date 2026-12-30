'use client';
import {useRef,useState} from 'react';import {Camera,Printer,Minus,Plus,RefreshCw} from 'lucide-react';import jsQR from 'jsqr';import qrcode from 'qrcode-generator';
import {orderAt,sum,tableIds,type Line,type Order} from '../lib/domain';
const money=(n:number)=>new Intl.NumberFormat('vi-VN').format(n||0)+' ₫';
/** Stickers hold a link; only the code in it matters, so they keep working in the app after the address changes. */
export const tokenOf=(text:string)=>text.match(/[?&]table=([a-z0-9]{16,40})\b/i)?.[1]||'';
async function readPhoto(file:File){
 const image=await createImageBitmap(file);
 for(const size of [900,1600,500]){
  const scale=Math.min(1,size/Math.max(image.width,image.height)),canvas=document.createElement('canvas');canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale);
  const c=canvas.getContext('2d',{willReadFrequently:true})!;c.drawImage(image,0,0,canvas.width,canvas.height);const pixels=c.getImageData(0,0,canvas.width,canvas.height),found=jsQR(pixels.data,canvas.width,canvas.height);if(found?.data)return found.data;
 }
 return '';
}
/** Browsers give live camera access only to https pages, so on the shop's network this takes a photo instead. */
export function ScanTable({joining,busy,onToken}:any){
 const file=useRef<HTMLInputElement>(null),[error,setError]=useState(''),[reading,setReading]=useState(false);
 async function read(f?:File){
  if(!f)return;setError('');setReading(true);
  try{const text=await readPhoto(f),token=tokenOf(text);if(token)onToken(token);else setError(text?'Đây không phải mã QR bàn của quán.':'Chưa đọc được mã. Hãy chụp gần hơn, đủ sáng và thẳng mã QR.')}catch{setError('Không đọc được ảnh. Hãy chụp lại.')}finally{setReading(false);if(file.current)file.current.value=''}
 }
 return <><h2>{joining?'Gộp thêm bàn vào '+joining:'Quét QR bàn'}</h2><p>{joining?'Quét mã trên bàn muốn gộp. Các bàn sẽ dùng chung một bill.':'Bàn trống sẽ được mở. Bàn đang có khách sẽ mở lại đơn của bàn đó.'}</p>
  <input ref={file} type="file" accept="image/*" capture="environment" hidden onChange={e=>read(e.target.files?.[0])}/>
  <button type="button" className="primary wide scan-photo" disabled={busy||reading} onClick={()=>file.current?.click()}><Camera size={22}/>{reading?'Đang đọc mã…':'Chụp mã QR'}</button>
  {error&&<div className="error">{error}</div>}
  <p className="muted">Có thể dùng luôn ứng dụng Camera của điện thoại để quét{joining?' trong 3 phút tới':''}, hoặc máy quét USB loại đọc được QR.</p></>;
}
export function QrCode({text}:{text:string}){
 const qr=qrcode(0,'M');qr.addData(text);qr.make();const n=qr.getModuleCount(),total=n+8;let path='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))path+='M'+(x+4)+' '+(y+4)+'h1v1h-1z';
 // Whole printer dots per module (8 dots/mm on a 203 dpi printer), at most 44 mm wide.
 const mm=Math.floor(352/total)*total/8;return <svg className="table-qr" style={{width:mm+'mm',height:mm+'mm'}} viewBox={`0 0 ${total} ${total}`} shapeRendering="crispEdges" role="img" aria-label="Mã QR bàn"><rect width={total} height={total} fill="#fff"/><path d={path} fill="#000"/></svg>;
}
export function TableQrLabels({tables,tokens,first,urls,busy,onReset}:any){
 const ready=tables.filter((t:any)=>t.active&&tokens?.[t.id]),[pick,setPick]=useState(first||''),[base,setBase]=useState(urls[0]||''),[ask,setAsk]=useState(false);const list=pick?ready.filter((t:any)=>t.id===pick):ready,address=base.trim().replace(/\/+$/,'');
 return <><h2 className="no-print">In tem QR bàn</h2><div className="no-print"><label>Bàn<select value={pick} onChange={e=>{setPick(e.target.value);setAsk(false)}}><option value="">Tất cả {ready.length} bàn</option>{ready.map((t:any)=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
   <label>Địa chỉ máy chủ của quán<input list="qr-urls" value={base} placeholder="http://192.168.1.10:8099" onChange={e=>setBase(e.target.value)}/><datalist id="qr-urls">{urls.map((u:string)=><option key={u} value={u}/>)}</datalist></label>
   <p className="muted">Nên đặt IP cố định cho máy tính trong cài đặt modem Wi-Fi. Nếu địa chỉ đổi, camera điện thoại không mở được tem cũ, nhưng nút Quét QR bàn trong phần mềm vẫn đọc được.</p></div>
  {/^https?:\/\/[^\s/]+$/.test(address)?<div id="print-bill" className="bill labels">{list.map((t:any,i:number)=><div className={'label qr-label'+(i?' label-more':'')} key={t.id}><strong>{t.name}</strong><QrCode text={address+'/scan?table='+tokens[t.id]}/><span>Mã dành cho nhân viên</span></div>)}</div>:<div className="error no-print">Hãy nhập địa chỉ dạng http://192.168.1.10:8099</div>}
  <button type="button" className="primary wide no-print" disabled={!list.length} onClick={()=>window.print()}><Printer size={18}/>In {list.length} tem</button>
  {pick&&<div className="no-print">{ask?<div className="info-note">Tem đang dán ở bàn này sẽ không dùng được nữa.<div className="modal-actions"><button type="button" className="secondary" onClick={()=>setAsk(false)}>Không</button><button type="button" className="primary" disabled={busy} onClick={async()=>{await onReset(pick);setAsk(false)}}>Đồng ý đổi mã</button></div></div>:<button type="button" className="text-button" onClick={()=>setAsk(true)}><RefreshCw size={14}/> Đổi mã mới cho bàn này</button>}</div>}</>;
}
export function SplitOrder({order,tables,orders,busy,onSplit}:{order:Order;tables:any[];orders:Order[];busy:boolean;onSplit:(tableId:string,lines:{id:string;qty:number}[])=>void}){
 const joined=order.tables||[],free=tables.filter(t=>t.active&&!orderAt(orders,t.id));
 const preset=(id:string)=>Object.fromEntries(order.lines.map(l=>[l.id,joined.some(t=>t.id===id)&&l.tableId===id?l.qty:0]));
 const [to,setTo]=useState(joined[0]?.id||''),[qty,setQty]=useState<Record<string,number>>(()=>preset(joined[0]?.id||''));
 const isJoined=joined.some(t=>t.id===to),moved=order.lines.filter(l=>qty[l.id]>0).map(l=>({...l,qty:qty[l.id]})),leftAny=order.lines.some(l=>l.qty>(qty[l.id]||0)),part=sum(moved);
 const nameOf=(l:Line)=>tableIds(order).length>1?tables.find(t=>t.id===(l.tableId||order.tableId))?.name:'',set=(l:Line,n:number)=>setQty(q=>({...q,[l.id]:Math.max(0,Math.min(l.qty,n))}));
 return <><h2>Tách bàn / tách món</h2><p>{order.tableName||order.code} · {money(order.total)}</p><label>Tách sang<select value={to} onChange={e=>{setTo(e.target.value);if(joined.some(t=>t.id===e.target.value))setQty(preset(e.target.value))}}>{joined.map(t=><option key={t.id} value={t.id}>{t.name} (đang gộp, tách ra)</option>)}<option value="">Bill riêng, không gắn bàn</option>{free.map(t=><option key={t.id} value={t.id}>{t.name} (trống)</option>)}</select></label>
  <b className="split-title">Chọn món mang theo</b>{order.lines.map(l=><div className="split-line" key={l.id}><div><b>{l.name}</b><small>{[nameOf(l),l.toppings.map(t=>t.name).join(', '),l.note].filter(Boolean).join(' · ')}</small></div><div className="qty"><button type="button" aria-label={'Bớt '+l.name} onClick={()=>set(l,(qty[l.id]||0)-1)}><Minus size={16}/></button><b>{qty[l.id]||0}/{l.qty}</b><button type="button" aria-label={'Thêm '+l.name} onClick={()=>set(l,(qty[l.id]||0)+1)}><Plus size={16}/></button></div></div>)}
  <div className="record"><span>Bill tách ra</span><b>{money(part)}</b></div><div className="record"><span>Bill còn lại</span><b>{money(order.total-part)}</b></div>
  {isJoined&&!moved.length&&<div className="info-note">Không chọn món nào: bàn này trở về trống, các món vẫn ở bill cũ.</div>}{!isJoined&&!leftAny&&order.lines.length>0&&<div className="info-note">Cần để lại ít nhất một món. Muốn chuyển cả đơn thì dùng Chuyển bàn.</div>}
  <button type="button" className="primary wide" disabled={busy||(!isJoined&&(!moved.length||!leftAny))} onClick={()=>onSplit(to,moved.map(l=>({id:l.id,qty:l.qty})))}>Xác nhận tách</button></>;
}
