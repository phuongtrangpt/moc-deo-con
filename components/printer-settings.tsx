'use client';
import {useState} from 'react';import {Check,Printer} from 'lucide-react';import {paperOf} from './print';
export default function PrinterSettings({settings,act,busy,notify}:any){
 const saved=settings.kitchen||{},[paper,setPaper]=useState(String(paperOf(settings))),[k,K]=useState({on:!!saved.on,host:saved.host||'',port:String(saved.port||9100),paper:String(saved.paper||80)}),changed=JSON.stringify([paper,k])!==JSON.stringify([String(paperOf(settings)),{on:!!saved.on,host:saved.host||'',port:String(saved.port||9100),paper:String(saved.paper||80)}]);
 const sizes=[['80','80 mm (K80)'],['58','58 mm']];
 return <form className="panel settings-form" onSubmit={async e=>{e.preventDefault();if(await act({type:'printers',paper:Number(paper),kitchen:{...k,port:Number(k.port),paper:Number(k.paper)}}))notify('Đã lưu cài đặt máy in')}}>
  <h2>Máy in tại quầy</h2><p className="muted">Dùng cho phiếu tạm tính, hóa đơn, tem mã vạch và tem QR bàn. In qua trình duyệt.</p><label>Khổ giấy<select value={paper} onChange={e=>setPaper(e.target.value)}>{sizes.map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label><div className="info-note">Chọn đúng khổ của máy in, nếu không chữ sẽ bị cắt hoặc bị thu nhỏ. Trong hộp thoại in: tỷ lệ 100%, tắt đầu trang và chân trang.</div>
  <h2 className="settings-next">Máy in bếp</h2><p className="muted">Máy in nhiệt có cổng mạng LAN. Món mới, món hủy và món sửa được in ngay khi lưu đơn.</p><label className="inline-check"><input type="checkbox" checked={k.on} onChange={e=>K({...k,on:e.target.checked})}/>Tự động in phiếu bếp</label>
  <div className="form-grid"><label>Địa chỉ IP máy in<input value={k.host} required={k.on} inputMode="decimal" placeholder="192.168.1.200" onChange={e=>K({...k,host:e.target.value})}/></label><label>Cổng<input value={k.port} inputMode="numeric" onChange={e=>K({...k,port:e.target.value.replace(/\D/g,'')})}/></label><label>Khổ giấy bếp<select value={k.paper} onChange={e=>K({...k,paper:e.target.value})}>{sizes.map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label></div>
  <div className="info-note">Đặt IP cố định cho máy in. Món chế biến mặc định có in bếp, hàng bán lẻ thì không; đổi từng món tại Thực đơn & topping.</div>
  <div className="modal-actions"><button type="button" className="secondary" disabled={busy||changed||!saved.on} title={changed?'Lưu trước khi in thử':''} onClick={async()=>{if(await act({type:'printTest'}))notify('Đã gửi phiếu in thử xuống bếp')}}><Printer size={17}/>In thử phiếu bếp</button><button className="primary" disabled={busy||!changed}>Lưu cài đặt<Check size={17}/></button></div>
 </form>;
}
/** Kitchen tickets that did not come out. */
export function KitchenTrouble({jobs,act,busy}:any){
 if(!jobs?.length)return null;const kind:any={ORDER:'Gọi món',CANCEL:'Hủy món',CHANGE:'Sửa món',TEST:'In thử'};
 return <div className="kitchen-trouble" role="alert"><b>{jobs.length} phiếu bếp chưa in được. Hãy báo bếp trực tiếp nếu gấp.</b>{jobs.slice(0,5).map((j:any)=><div key={j.id}><span><b>{j.table} · {kind[j.kind]}</b> {j.items}<small>{j.error}{j.status==='PENDING'?'. Đang tự thử lại.':'. Đã ngừng thử.'}</small></span><button type="button" disabled={busy} onClick={()=>act({type:'printRetry',jobId:j.id})}>In lại</button><button type="button" disabled={busy} onClick={()=>act({type:'printDismiss',jobId:j.id})}>Bỏ qua</button></div>)}</div>;
}
