'use client';
import {useEffect,useRef,useState} from 'react';import {Check,Delete,Printer} from 'lucide-react';import {pressPayment,updatePayment,type PaymentFields} from '../lib/payment';import {vietQr} from '../lib/vietqr';import {QrCode} from './print';
const money=(n:number)=>new Intl.NumberFormat('vi-VN').format(n||0)+'\u00a0₫';
export default function Checkout({order,settings,busy,online,error,allowDebt=true,start='cash',onConfirm,onScan,onCustomer}:any){
 const total=order.total,preset=(kind:string):PaymentFields=>({cash:kind==='cash'?String(total):'0',bank:kind==='bank'?String(total):'0',received:kind==='cash'?String(total):'0',field:kind==='bank'?'bank':'received',replace:true});
 const [p,P]=useState<PaymentFields>(()=>preset(start)),[approval,A]=useState({username:'',password:''});
 const cash=Number(p.cash),bank=Number(p.bank),debt=total-cash-bank,needsApproval=debt>0&&!allowDebt;const invalid=cash<0||bank<0||debt<0||(debt>0&&!order.customerId)||(needsApproval&&(!approval.username||!approval.password));
 const change=Math.max(0,Number(p.received)-cash),confirm=(print:boolean)=>{if(!busy&&online&&!invalid)onConfirm(cash,bank,{print,change:cash?change:0,...(needsApproval?{approval}:{})})};
 // Typing on the keyboard works like the keypad. A scanner types much faster: undo what it did to the amounts and pass the code on.
 const now=useRef<any>(null);now.current={p,confirm,onScan};
 useEffect(()=>{let text='',last=0,before:PaymentFields|null=null;const key=(e:KeyboardEvent)=>{
  const t=e.target as HTMLInputElement;if(e.key==='F9'){e.preventDefault();now.current.confirm(true);return}
  if(e.ctrlKey||e.altKey||e.metaKey||(t?.tagName==='INPUT'&&!t.readOnly)||t?.tagName==='SELECT')return;
  const quick=e.timeStamp-last<60;last=e.timeStamp;
  if(e.key==='Enter'){if(quick&&text.length>=6){e.preventDefault();e.stopPropagation();if(before)P(before);const code=text;text='';now.current.onScan?.(code)}return}
  if(e.key.length===1){if(!quick||!text){text='';before=now.current.p}text+=e.key}
  if(/^\d$/.test(e.key))P(v=>pressPayment(v,e.key,total));else if(e.key==='Backspace')P(v=>pressPayment(v,'back',total));
 };document.addEventListener('keydown',key,true);return()=>document.removeEventListener('keydown',key,true)},[total]);
 // Keys must not go on landing in the box behind this window.
 const root=useRef<HTMLDivElement>(null);useEffect(()=>root.current?.focus(),[]);
 return <div className="checkout-screen" ref={root} tabIndex={-1}><div><span className="eyebrow">{order.code} · {order.tableName||order.type}</span><h2>Chốt thanh toán</h2><p className="checkout-customer">{order.customerName}</p><div className="checkout-total"><span>Cần thanh toán</span><strong>{money(total)}</strong></div>
 <div className="payment-modes"><button className={bank===0&&cash>0?'active':''} onClick={()=>P(preset('cash'))}>Tiền mặt</button><button className={bank===total&&cash===0?'active':''} onClick={()=>P(preset('bank'))}>Chuyển khoản</button><button className={bank>0&&cash>0?'active':''} onClick={()=>P({...preset('cash'),field:'bank'})}>Kết hợp</button><button className={debt===total?'active':''} onClick={()=>P(preset('debt'))}>Ghi nợ</button></div>
 <div className="payment-fields">{[['received','Tiền khách đưa'],['cash','Trả tiền mặt'],['bank','Chuyển khoản']].map(([field,label])=><label className={p.field===field?'active':''} key={field}>{label}<input aria-label={label} inputMode="none" readOnly value={money(Number(p[field as keyof PaymentFields]))} onFocus={()=>P({...p,field:field as PaymentFields['field'],replace:true})} onClick={()=>P({...p,field:field as PaymentFields['field'],replace:true})}/></label>)}</div>
 <div className="quick-money"><button onClick={()=>P(preset(bank>0&&!cash?'bank':'cash'))}>Trả đủ</button>{[50000,100000,200000,500000].map(n=><button key={n} onClick={()=>P({...updatePayment(p,'received',String(n),total),replace:true})}>{new Intl.NumberFormat('vi-VN').format(n)}</button>)}</div>
 {debt>0&&!order.customerId&&<div className="error">Ghi nợ cần biết khách nào.<button type="button" onClick={onCustomer}>Chọn khách cho đơn</button></div>}
 {needsApproval&&!!order.customerId&&<fieldset className="approval"><legend>Người duyệt cho nợ</legend><label>Tên đăng nhập<input autoComplete="off" autoCapitalize="none" value={approval.username} onChange={e=>A({...approval,username:e.target.value})}/></label><label>Mật khẩu<input type="password" autoComplete="off" value={approval.password} onChange={e=>A({...approval,password:e.target.value})}/></label></fieldset>}
 {bank>0&&(/^\d{6,30}$/.test(settings.account||'')?<details className="payment-qr" open={bank===total}><summary>QR chuyển khoản · {money(bank)}</summary><QrCode text={vietQr(settings.account,bank,order.code)} label="QR chuyển khoản MB"/><p className="center muted">Kiểm tra tiền đã vào tài khoản trước khi xác nhận.</p></details>:<div className="info-note">Chưa có số tài khoản MB. Thêm tại Quản trị.</div>)}
 </div><div><div className="payment-keypad" aria-label="Bàn phím số thanh toán">{['1','2','3','4','5','6','7','8','9','000','0','back'].map(k=><button key={k} aria-label={k==='back'?'Xóa một số':k} onClick={()=>P(pressPayment(p,k,total))}>{k==='back'?<Delete size={21}/>:k}</button>)}<button className="clear" onClick={()=>P(pressPayment(p,'clear',total))}>Xóa hết</button><span>Đang nhập: {p.field==='cash'?'tiền mặt':p.field==='bank'?'chuyển khoản':'tiền khách đưa'}</span></div>
 <div className="payment-results"><div><span>Tiền thừa</span><b>{money(change)}</b></div><div><span>Ghi nợ</span><b className={debt?'red':''}>{money(debt)}</b></div></div>
 {error&&<div className="error" role="alert">{error}</div>}
 <button className="primary wide confirm-pay" disabled={busy||!online||invalid} onClick={()=>confirm(true)}><Printer size={20}/>{busy?'Đang lưu…':debt>0?'Xác nhận ghi nợ & In hóa đơn':'Xác nhận thanh toán & In hóa đơn'}<kbd>F9</kbd></button><button className="secondary wide" disabled={busy||!online||invalid} onClick={()=>confirm(false)}><Check size={18}/>Xác nhận, không in</button></div></div>;
}
