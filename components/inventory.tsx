'use client';
import {useEffect,useRef,useState} from 'react';
import {Package,AlertTriangle,TrendingDown,Search,Plus,Trash2,Download,Check,ChevronDown,ChevronRight} from 'lucide-react';
import {can} from '../lib/permissions';
import {canonicalBarcode} from '../lib/barcode';
import {ScanBox,useScanner} from './scanner';
import {UnitSelect,withDefaultUnits} from './stock-fields';

const money=(n:number)=>new Intl.NumberFormat('vi-VN').format(n||0)+'\u00a0₫';
const num=(n:number)=>new Intl.NumberFormat('vi-VN',{maximumFractionDigits:3}).format(n||0);
const signed=(n:number)=>(n>0?'+':'')+num(n);
const day=(d=new Date())=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);
const date=(s:string)=>new Date(s).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit'});
const showDay=(s:string)=>s.split('-').reverse().join('/');

let rowSeq=0;
const newRow=()=>({key:++rowSeq,productId:'',unit:'',qty:'',amount:''});

/** Số lượng gõ tay: '1,5' và '1.5' là số lẻ; '10.000' là mười nghìn theo cách viết Việt Nam. */
const qtyOf=(s:string)=>/^[1-9]\d{0,2}(\.\d{3})+$/.test(s.trim())?Number(s.replaceAll('.','')):/^(\d+([.,]\d*)?|[.,]\d+)$/.test(s.trim())?Number(s.trim().replace(',','.')):NaN;
const cleanQty=(s:string)=>s.replace(/[^\d.,]/g,'').slice(0,12);
const unitsOf=(p:any):{name:string;factor:number}[]=>[{name:p.baseUnit,factor:1},...(p.units||[])];
const factorOf=(p:any,unit:string)=>unitsOf(p).find(u=>u.name===unit)?.factor??1;
const toBase=(p:any,unit:string,qty:number)=>Math.round(qty*factorOf(p,unit)*1000)/1000;

/** '9.500 g (9,5 kg)' */
function amountText(n:number,p:any){
 const base=num(n)+' '+p.baseUnit;
 const big=(p.units||[]).filter((u:any)=>u.factor>1&&Math.abs(n)>=u.factor).sort((a:any,b:any)=>b.factor-a.factor)[0];
 if(!big)return base;
 const v=n/big.factor;if(Math.abs(v*1000-Math.round(v*1000))<1e-6)return base+' ('+num(v)+' '+big.name+')';
 // 46 lon = 1 thùng + 22 lon
 const whole=Math.trunc(v);return base+' ('+num(whole)+' '+big.name+' '+(n<0?'−':'+')+' '+num(Math.abs(n-whole*big.factor))+' '+p.baseUnit+')';
}

function status(p:any):[string,string,number]{
 if(p.onHand<0)return ['Âm kho','stock-bad',0];
 if(p.onHand===0)return ['Hết hàng','stock-bad',1];
 if(p.minStock>0&&p.onHand<=p.minStock)return ['Sắp hết','open',2];
 return ['Còn hàng','completed',3];
}
const kindName=(k:string)=>k==='RAW_MATERIAL'?'Nguyên liệu':'Hàng bán lẻ';
const byName=(a:any,b:any)=>a.name.localeCompare(b.name,'vi');
const plain=(s:string)=>s.toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d');
const match=(p:any,q:string)=>plain(p.name).includes(plain(q.trim()))||(/\d{4}/.test(q)&&!!p.barcode?.includes(q.trim()))||(!!p.barcode&&p.barcode===canonicalBarcode(q));
/** Nhấn Enter trong ô số không được lưu cả phiếu. */
const noEnter=(e:any)=>{if(e.key==='Enter'&&e.target.tagName==='INPUT')e.preventDefault()};
/** Tìm hàng theo mã vừa quét hoặc tên đã gõ. Trả về true khi đã xử lý xong ô nhập. */
function useFind(products:any[],enabled:boolean,onFound:(p:any)=>string,onUnknown:any){
 const [message,setMessage]=useState<any>(null);
 function done(p:any){setMessage({ok:true,text:onFound(p)})}
 function find(text:string){
  const code=canonicalBarcode(text),p=products.find(p=>p.barcode===code);
  if(p){done(p);return true}
  if(/^\d{6,}$/.test(code)){setMessage({ok:false,text:'Mã '+code+' chưa có trong danh sách hàng.'+(onUnknown?'':' Hãy báo chủ quán thêm hàng.')});onUnknown?.(code,done);return true}
  const named=products.filter(p=>match(p,text)),exact=named.filter(p=>plain(p.name)===plain(text.trim())),one=exact.length===1?exact:named;
  if(one.length===1){done(one[0]);return true}
  setMessage({ok:false,text:one.length?'Có '+one.length+' mặt hàng giống tên này: '+one.slice(0,4).map(p=>p.name).join(', ')+'. Hãy gõ rõ hơn.':'Không tìm thấy: '+text});return false;
 }
 useScanner(enabled,find);return {find,message};
}

export default function Inventory({inventory,me,act,busy,notify,paused,prices,onUnknown,onLabel,onEdit,onAdjust}:any){
 const may=(key:string)=>can(me,key as any);
 const tabs=([['stock','Tồn kho',may('viewStock')],['materials','Nguyên liệu',may('viewStock')||may('receiveStock')||may('manageMenu')],['purchase','Nhập hàng',may('receiveStock')],['count','Kiểm kho',may('adjustStock')],['waste','Xuất hủy',may('adjustStock')],['documents','Phiếu kho',may('viewStock')],['report','Báo cáo',may('viewStock')]] as [string,string,boolean][]).filter(t=>t[2]);
 const [picked,setPicked]=useState('');
 const [visited,setVisited]=useState<string[]>([]);
 const tab=tabs.some(t=>t[0]===picked)?picked:tabs[0]?.[0]||'';
 // Các phiếu đang nhập dở được giữ lại khi chuyển qua tab khác.
 function choose(id:string){setVisited(v=>[...v,tab,id]);setPicked(id)}
 const keep=(id:string)=>tab===id||(visited.includes(id)&&tabs.some(t=>t[0]===id));
 const products:any[]=(inventory?.products||[]).filter((p:any)=>p.kind!=='DISH').slice().sort(byName);
 const props={products,may,act,busy,notify,prices,onLabel,onEdit,onAdjust,onUnknown:may('manageMenu')?onUnknown:undefined},active=(id:string)=>tab===id&&!paused;
 if(!tabs.length)return <div className="info-note">Bạn chưa được cấp quyền xem hoặc làm việc với kho.</div>;
 return <div className="stock-screen">
  <div className="chips stock-tabs">{tabs.map(([id,label])=><button type="button" key={id} className={tab===id?'active':''} onClick={()=>choose(id)}>{label}</button>)}</div>
  {tab==='stock'&&<Stock {...props} active={active('stock')}/>}
  {keep('materials')&&<div hidden={tab!=='materials'}><Materials {...props}/></div>}
  {keep('purchase')&&<div hidden={tab!=='purchase'}><Purchase {...props} active={active('purchase')}/></div>}
  {keep('count')&&<div hidden={tab!=='count'}><Count {...props} active={active('count')}/></div>}
  {keep('waste')&&<div hidden={tab!=='waste'}><Waste {...props} active={active('waste')}/></div>}
  {tab==='documents'&&<Documents {...props}/>}
  {tab==='report'&&<Report/>}
 </div>;
}

function Empty({text}:{text:string}){return <div className="empty"><Package size={30} strokeWidth={1.3}/><p>{text}</p></div>}

function SearchBox({value,onChange}:any){return <div className="search small stock-search"><Search size={17}/><input aria-label="Tìm mặt hàng" data-scan="" placeholder="Tên hàng hoặc quét mã vạch" value={value} onKeyDown={e=>{if(e.key==='Enter')e.preventDefault()}} onFocus={e=>e.currentTarget.select()} onChange={e=>onChange(e.target.value)}/></div>}

function Stock({products,active,may,prices,onLabel,onEdit,onAdjust}:any){
 const [q,setQ]=useState('');useScanner(active,setQ);
 const list=products.filter((p:any)=>p.active||p.onHand!==0);
 const rows=list.filter((p:any)=>match(p,q)).sort((a:any,b:any)=>status(a)[2]-status(b)[2]||byName(a,b));
 return <>
  <div className="stats three">
   <div className="stat"><div><span>SỐ MẶT HÀNG</span><strong>{list.length}</strong></div><i><Package/></i></div>
   <div className="stat peach"><div><span>SẮP HẾT / HẾT</span><strong>{list.filter((p:any)=>[1,2].includes(status(p)[2])).length}</strong></div><i><TrendingDown/></i></div>
   <div className="stat peach"><div><span>ĐANG ÂM</span><strong>{list.filter((p:any)=>p.onHand<0).length}</strong></div><i><AlertTriangle/></i></div>
  </div>
  <div className="toolbar"><SearchBox value={q} onChange={setQ}/></div>
  <div className="table-wrap stock-table"><table><thead><tr><th>Tên hàng</th><th>Loại</th><th>Mã vạch</th><th>Giá bán</th><th>Đang tồn</th><th>Mức tối thiểu</th><th>Trạng thái</th><th/></tr></thead><tbody>
   {rows.map((p:any)=>{const [label,tone]=status(p);return <tr key={p.id}><td className="stock-name"><b>{p.name}</b>{!p.active&&<small>Tạm ngừng dùng</small>}</td><td data-label="Loại">{kindName(p.kind)}</td><td data-label="Mã vạch">{p.kind==='RETAIL'?<span className="stock-code">{p.barcode||'Chưa có'}{may('manageMenu')&&<button type="button" className="text-button" onClick={()=>onLabel(p.id)}>{p.barcode?'In tem':'Thêm mã'}</button>}</span>:'—'}</td><td data-label="Giá bán">{prices?.[p.id]!==undefined?money(prices[p.id]):'—'}</td><td data-label="Đang tồn" className={p.onHand<0?'red':''}><b>{amountText(p.onHand,p)}</b></td><td data-label="Mức tối thiểu">{p.minStock>0?amountText(p.minStock,p):'—'}</td><td data-label="Trạng thái"><span className={'badge '+tone}>{label}</span></td><td><div className="stock-row-actions">{(may('manageMenu')||(p.kind==='RAW_MATERIAL'&&may('receiveStock')))&&<button type="button" className="text-button" onClick={()=>onEdit(p)}>Sửa</button>}{may('adjustStock')&&<button type="button" className="text-button" onClick={()=>onAdjust(p)}>Sửa tồn</button>}</div></td></tr>})}
  </tbody></table>{!rows.length&&<Empty text={list.length?'Không tìm thấy mặt hàng.':'Chưa có hàng trong kho. Thêm nguyên liệu ở tab Nguyên liệu, hàng bán lẻ ở Quản trị → Thực đơn.'}/>}</div>
 </>;
}

/** Thêm hoặc sửa một nguyên liệu; dùng trong tab Nguyên liệu và trong popup ở Tồn kho. */
export function MaterialForm({product:p,act,busy,notify,onClose,popup}:any){
 const [form,setForm]=useState<any>(()=>({id:p?.id,open:++rowSeq,name:p?.name||'',baseUnit:p?.baseUnit||'g',locked:!!p?.locked,active:p?p.active:true,minStock:p?.minStock?String(p.minStock):'',units:(p?p.units||[]:withDefaultUnits('g',[])).map((u:any)=>({key:++rowSeq,name:u.name,factor:String(u.factor)}))})),[error,setError]=useState('');
 const formRef=useRef<HTMLFormElement>(null);useEffect(()=>{if(!popup)formRef.current?.scrollIntoView({block:'nearest',behavior:'smooth'})},[]);
 const set=(patch:any)=>setForm((f:any)=>({...f,...patch}));
 const setUnit=(key:number,patch:any)=>set({units:form.units.map((u:any)=>u.key===key?{...u,...patch}:u)});
 async function save(e:any){
  e.preventDefault();setError('');
  const name=form.name.trim(),baseUnit=form.baseUnit.trim();
  if(!name||!baseUnit){setError('Hãy nhập tên nguyên liệu và đơn vị tính.');return}
  const units=form.units.filter((u:any)=>u.name.trim()||u.factor).map((u:any)=>({name:u.name.trim(),factor:Number(u.factor)}));
  if(units.some((u:any)=>!u.name||!Number.isInteger(u.factor)||u.factor<2)){setError('Mỗi đơn vị thêm cần có tên và số quy đổi từ 2 trở lên.');return}
  const names=[baseUnit,...units.map((u:any)=>u.name)].map(n=>n.toLowerCase());
  if(new Set(names).size!==names.length){setError('Tên các đơn vị không được trùng nhau.');return}
  const product={...(form.id?{id:form.id}:{}),name,baseUnit,minStock:Number(form.minStock||0),active:form.active,units};
  if(await act({type:'product',product})){notify('Đã lưu nguyên liệu');onClose()}
 }
 return <form className={popup?'stock-form':'panel stock-form'} ref={formRef} onSubmit={save} onKeyDown={noEnter}>
   <h2>{form.id?'Sửa nguyên liệu':'Nguyên liệu mới'}</h2>
   <div className="stock-pair">
    <label className="stock-field">Tên nguyên liệu<input required maxLength={100} value={form.name} onChange={e=>set({name:e.target.value})}/></label>
    <div className="stock-field"><span>Đơn vị gốc (nhỏ nhất)</span><UnitSelect key={form.open} value={form.baseUnit} disabled={form.locked} onChange={(baseUnit:string)=>set({baseUnit,units:withDefaultUnits(baseUnit,form.units).map((u:any)=>u.key?u:{key:++rowSeq,name:u.name,factor:String(u.factor)})})}/></div>
    <label className="stock-field">Mức tồn tối thiểu ({form.baseUnit||'đơn vị'})<input inputMode="numeric" placeholder="0 = không cảnh báo" value={form.minStock} onChange={e=>set({minStock:e.target.value.replace(/\D/g,'').slice(0,9)})}/></label>
   </div>
   {form.locked&&<small className="stock-hint">Đã có phát sinh kho nên không đổi được đơn vị gốc.</small>}
   <b className="stock-title">Đơn vị nhập thêm</b>
   {form.units.map((u:any)=><div className="stock-extra-row" key={u.key}>
    <input aria-label="Tên đơn vị" placeholder="thùng" maxLength={20} value={u.name} onChange={e=>setUnit(u.key,{name:e.target.value})}/><span>=</span>
    <input aria-label="Quy đổi ra đơn vị gốc" inputMode="numeric" placeholder="24" value={u.factor} onChange={e=>setUnit(u.key,{factor:e.target.value.replace(/\D/g,'').slice(0,9)})}/>
    <span className="stock-unit-label">{form.baseUnit}</span>
    <button type="button" className="stock-remove" aria-label="Xóa đơn vị" onClick={()=>set({units:form.units.filter((x:any)=>x.key!==u.key)})}><Trash2 size={17}/></button>
   </div>)}
   <button type="button" className="secondary stock-add" onClick={()=>set({units:[...form.units,{key:++rowSeq,name:'',factor:''}]})}><Plus size={16}/>Thêm đơn vị</button>
   <label className="inline-check"><input type="checkbox" checked={form.active} onChange={e=>set({active:e.target.checked})}/>Đang sử dụng</label>
   {error&&<div className="error">{error}</div>}
   <div className="stock-actions">{!popup&&<button type="button" className="secondary" onClick={onClose}>Hủy</button>}<button className="primary" disabled={busy}>Lưu nguyên liệu<Check size={16}/></button></div>
 </form>;
}

/** Sửa tồn của một mặt hàng: ghi thành phiếu kiểm kho nên luôn xem lại được ai sửa, sửa bao nhiêu. */
export function AdjustStock({product:p,live,act,busy,notify,onClose}:any){
 const [qty,setQty]=useState(''),[unit,setUnit]=useState(p.baseUnit),[note,setNote]=useState(''),[error,setError]=useState('');
 const n=qtyOf(qty),diff=toBase(p,unit,n)-p.onHand,changed=live&&live.onHand!==p.onHand;
 async function save(e:any){
  e.preventDefault();setError('');
  if(!(n>=0)){setError('Hãy nhập số lượng thực tế.');return}
  if(!Number.isInteger(toBase(p,unit,n))){setError('Số lượng quy ra '+p.baseUnit+' phải là số nguyên.');return}
  if(await act({type:'stockCount',note:note.trim()||'Sửa tồn',lines:[{productId:p.id,unit,qty:n,expected:p.onHand}]})){notify('Đã sửa tồn '+p.name);onClose()}
 }
 return <form className="stock-form" onSubmit={save}>
  <h2>Sửa tồn · {p.name}</h2><p>Trên máy đang còn <b>{amountText(p.onHand,p)}</b></p>
  <div className="stock-pair">
   <label className="stock-field">Số lượng thực tế<input autoFocus required inputMode="decimal" value={qty} onChange={e=>setQty(cleanQty(e.target.value))}/></label>
   <label className="stock-field">Đơn vị<select value={unit} onChange={e=>setUnit(e.target.value)}>{unitsOf(p).map(u=><option key={u.name} value={u.name}>{u.name}</option>)}</select></label>
  </div>
  {n>=0&&<p className={diff<0?'red':diff>0?'green':'muted'}><b>{diff===0?'Không thay đổi':(diff<0?'Giảm ':'Tăng ')+num(Math.abs(diff))+' '+p.baseUnit+' → còn '+amountText(toBase(p,unit,n),p)}</b></p>}
  <label className="stock-field">Lý do<input maxLength={200} placeholder="Ví dụ: đếm lại, nhập nhầm" value={note} onChange={e=>setNote(e.target.value)}/></label>
  <small className="stock-hint">Hàng mới mua về thì dùng Nhập hàng để có tiền nhập trong sổ.</small>
  {changed&&<div className="error">Tồn vừa thay đổi vì có đơn bán hoặc phiếu mới. Hãy đóng popup này và mở lại.</div>}
  {error&&<div className="error">{error}</div>}
  <button className="primary wide" disabled={busy||changed||!qty||diff===0}>Lưu tồn mới</button>
 </form>;
}

function Materials({products,may,act,busy,notify}:any){
 const [form,setForm]=useState<any>(null),[q,setQ]=useState('');
 const edit=may('receiveStock')||may('manageMenu');
 const list=products.filter((p:any)=>p.kind==='RAW_MATERIAL');
 const open=(product?:any)=>setForm({open:++rowSeq,product});
 return <>
  <div className="info-note">Đây là nguyên liệu để nấu (thịt, rau, gia vị…). Hàng bán lẻ thì thêm ở Quản trị → Thực đơn.</div>
  <div className="toolbar"><SearchBox value={q} onChange={setQ}/>{edit&&<button type="button" className="primary" onClick={()=>open()}><Plus size={17}/>Thêm nguyên liệu</button>}</div>
  {form&&<MaterialForm key={form.open} product={form.product} act={act} busy={busy} notify={notify} onClose={()=>setForm(null)}/>}
  <div className="table-wrap stock-table"><table><thead><tr><th>Nguyên liệu</th><th>Đơn vị</th><th>Đang tồn</th><th>Mức tối thiểu</th><th>Trạng thái</th><th/></tr></thead><tbody>
   {list.filter((p:any)=>match(p,q)).map((p:any)=><tr key={p.id}><td className="stock-name"><b>{p.name}</b></td><td data-label="Đơn vị"><span>{p.baseUnit}{(p.units||[]).map((u:any)=><small key={u.name}>1 {u.name} = {num(u.factor)} {p.baseUnit}</small>)}</span></td><td data-label="Đang tồn">{amountText(p.onHand,p)}</td><td data-label="Mức tối thiểu">{p.minStock>0?amountText(p.minStock,p):'—'}</td><td data-label="Trạng thái"><span className={'badge '+(p.active?'completed':'cancelled')}>{p.active?'Đang dùng':'Tạm ngừng'}</span></td><td>{edit&&<button type="button" className="text-button" onClick={()=>open(p)}>Chỉnh sửa</button>}</td></tr>)}
  </tbody></table>{!list.length&&<Empty text="Chưa có nguyên liệu nào."/>}</div>
 </>;
}

/** Dòng hàng dùng chung cho phiếu nhập và phiếu xuất hủy. */
function LineRow({row,products,onChange,onRemove,money:withMoney}:any){
 const p=products.find((p:any)=>p.id===row.productId),q=qtyOf(row.qty);
 return <div className={'stock-line'+(withMoney?' stock-line-money':'')}>
  <label className="stock-field stock-line-product">Mặt hàng<select value={row.productId} onChange={e=>{const next=products.find((p:any)=>p.id===e.target.value);onChange({productId:e.target.value,unit:next?.baseUnit||''})}}><option value="">Chọn mặt hàng</option>{products.map((p:any)=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
  <label className="stock-field">Số lượng<input inputMode="decimal" value={row.qty} onChange={e=>onChange({qty:cleanQty(e.target.value)})}/>{p&&row.qty&&<small className="stock-convert">{q>=0?'= '+num(toBase(p,row.unit,q))+' '+p.baseUnit:'Số chưa đúng'}</small>}</label>
  <label className="stock-field">Đơn vị<select value={row.unit} disabled={!p} onChange={e=>onChange({unit:e.target.value})}>{p?unitsOf(p).map(u=><option key={u.name} value={u.name}>{u.name}</option>):<option value="">—</option>}</select></label>
  {withMoney&&<label className="stock-field">Thành tiền (đồng)<input inputMode="numeric" value={row.amount} onChange={e=>onChange({amount:e.target.value.replace(/\D/g,'').slice(0,12)})}/>{row.amount&&<small className="stock-convert">{money(Number(row.amount))}</small>}</label>}
  <button type="button" className="stock-remove" aria-label="Xóa dòng" onClick={onRemove}><Trash2 size={17}/></button>
 </div>;
}

function useRows(){
 const [rows,setRows]=useState(()=>[newRow()]);
 return {rows,
  change:(key:number,patch:any)=>setRows(r=>r.map(x=>x.key===key?{...x,...patch}:x)),
  remove:(key:number)=>setRows(r=>r.length>1?r.filter(x=>x.key!==key):[newRow()]),
  add:()=>setRows(r=>[...r,newRow()]),
  // Quét lại cùng mặt hàng thì cộng thêm 1 theo đơn vị đang chọn ở dòng đó.
  scan:(p:any)=>setRows(r=>{const old=r.find(x=>x.productId===p.id);if(old){const n=qtyOf(old.qty);return r.map(x=>x===old?{...x,qty:String(Math.round(((n>0?n:0)+1)*1000)/1000).replace('.',',')}:x)}const row={...newRow(),productId:p.id,unit:p.baseUnit,qty:'1'},empty=r.find(x=>!x.productId&&!x.qty&&!x.amount);return empty?r.map(x=>x===empty?row:x):[...r,row]}),
  reset:()=>setRows([newRow()])};
}

/** Kiểm tra các dòng đã nhập; trả về chuỗi lỗi hoặc danh sách dòng gửi đi. */
function readLines(rows:any[],products:any[],withMoney:boolean):string|any[]{
 const used=rows.filter(r=>r.productId||r.qty||r.amount);
 if(!used.length)return 'Hãy nhập ít nhất một mặt hàng.';
 const lines:any[]=[];
 for(const r of used){
  const p=products.find(p=>p.id===r.productId),q=qtyOf(r.qty);
  if(!p)return 'Có dòng chưa chọn mặt hàng.';
  if(!(q>0))return p.name+': số lượng phải lớn hơn 0.';
  if(!Number.isInteger(toBase(p,r.unit,q)))return p.name+': số lượng quy ra '+p.baseUnit+' phải là số nguyên.';
  lines.push({productId:r.productId,unit:r.unit,qty:q,...(withMoney?{amount:Number(r.amount||0)}:{})});
 }
 return lines;
}

function Purchase({products,may,act,busy,notify,active:open,onUnknown}:any){
 const lines=useRows();const scan=useFind(products,open,p=>{if(!p.active)return p.name+' đang tạm ngừng, chưa nhập được.';lines.scan(p);return 'Đã thêm: '+p.name+'. Kiểm tra số lượng, đơn vị và nhập thành tiền.'},onUnknown);
 const [date_,setDate]=useState(day),[method,setMethod]=useState('cash'),[record,setRecord]=useState(true),[note,setNote]=useState(''),[error,setError]=useState('');
 const active=products.filter((p:any)=>p.active);
 const total=lines.rows.reduce((v,r)=>v+Number(r.amount||0),0);
 const canRecord=may('recordExpense');
 async function save(e:any){
  e.preventDefault();setError('');
  const list=readLines(lines.rows,active,true);
  if(typeof list==='string'){setError(list);return}
  if(await act({type:'stockPurchase',day:date_,note:note.trim(),method,recordExpense:canRecord&&record&&total>0,lines:list})){notify('Đã lưu phiếu nhập hàng');lines.reset();setNote('');setDate(day())}
 }
 return <form className="panel stock-form" onSubmit={save} onKeyDown={noEnter}>
  <h2>Nhập hàng</h2>
  <ScanBox onEnter={scan.find} message={scan.message}/>
  <label className="stock-field stock-short">Ngày nhập<input type="date" required max={day()} value={date_} onChange={e=>setDate(e.target.value)}/></label>
  {lines.rows.map(r=><LineRow key={r.key} money row={r} products={active} onChange={(patch:any)=>lines.change(r.key,patch)} onRemove={()=>lines.remove(r.key)}/>)}
  <button type="button" className="secondary stock-add" onClick={lines.add}><Plus size={16}/>Thêm dòng</button>
  <div className="checkout-total"><span>Tổng tiền nhập</span><strong>{money(total)}</strong></div>
  <div className="stock-pair">
   <label className="stock-field">Trả tiền bằng<select value={method} onChange={e=>setMethod(e.target.value)}><option value="cash">Tiền mặt</option><option value="bank">Chuyển khoản</option></select></label>
   <label className="stock-field">Ghi chú<input maxLength={200} placeholder="Ví dụ: đi chợ sáng" value={note} onChange={e=>setNote(e.target.value)}/></label>
  </div>
  {canRecord&&<label className="inline-check"><input type="checkbox" checked={record} onChange={e=>setRecord(e.target.checked)}/>Ghi vào sổ Thu Chi</label>}
  {!active.length&&<div className="info-note">Chưa có mặt hàng nào để nhập.</div>}
  {error&&<div className="error">{error}</div>}
  <button className="primary wide stock-submit" disabled={busy||!active.length}>{busy?'Đang lưu…':'Lưu phiếu nhập'}<Check size={16}/></button>
 </form>;
}

function Count({products,act,busy,notify,active:open,onUnknown}:any){
 const [target,setTarget]=useState<any>(null);
 const scan=useFind(products,open,p=>{setQ('');setTarget({id:p.id});return 'Đang đếm: '+p.name+'. Gõ số đếm được.'},onUnknown);
 // Quét xong, con trỏ nhảy vào ô số của mặt hàng đó.
 useEffect(()=>{if(!target)return;const el=document.getElementById('count-'+target.id) as HTMLInputElement|null;el?.scrollIntoView({block:'center'});el?.focus();el?.select()},[target]);
 const [rows,setRows]=useState<Record<string,{qty:string;unit:string;expected:number|null}>>({});
 const [q,setQ]=useState(''),[note,setNote]=useState(''),[error,setError]=useState('');
 const list=products.filter((p:any)=>p.active||p.onHand!==0);
 const filled=list.filter((p:any)=>rows[p.id]?.qty);
 // Chốt tồn trên máy tại lúc bắt đầu gõ; dữ liệu tự làm mới không xóa số đã nhập.
 function change(p:any,patch:{qty?:string;unit?:string}){
  setRows(all=>{const old=all[p.id]||{qty:'',unit:p.baseUnit,expected:null};const next={...old,...patch};next.expected=next.qty?old.expected??p.onHand:null;return {...all,[p.id]:next}});
 }
 async function save(e:any){
  e.preventDefault();setError('');
  if(!filled.length){setError('Hãy nhập số đếm được của ít nhất một mặt hàng.');return}
  const lines:any[]=[];
  for(const p of filled){
   const r=rows[p.id],n=qtyOf(r.qty);
   if(!(n>=0)){setError(p.name+': số đếm chưa đúng.');return}
   if(!Number.isInteger(toBase(p,r.unit,n))){setError(p.name+': số lượng quy ra '+p.baseUnit+' phải là số nguyên.');return}
   lines.push({productId:p.id,unit:r.unit,qty:n,expected:r.expected});
  }
  if(await act({type:'stockCount',note:note.trim(),lines})){notify('Đã lưu phiếu kiểm kho');setRows({});setNote('')}
 }
 return <form className="panel stock-form" onSubmit={save} onKeyDown={noEnter}>
  <h2>Kiểm kho</h2>
  <p className="muted">Đếm thực tế rồi nhập số vào ô. Chỉ những mặt hàng có nhập số mới được ghi.</p>
  <ScanBox onEnter={scan.find} message={scan.message}/>
  <SearchBox value={q} onChange={setQ}/>
  {list.filter((p:any)=>match(p,q)).map((p:any)=>{
   const r=rows[p.id],unit=r?.unit||p.baseUnit,n=r?.qty?qtyOf(r.qty):NaN,expected=r?.expected??p.onHand,diff=toBase(p,unit,n)-expected;
   return <div className="stock-count-row" key={p.id}>
    <div className="stock-count-name"><b>{p.name}</b><small>Trên máy: {amountText(p.onHand,p)}</small></div>
    <input id={'count-'+p.id} aria-label={'Số đếm được của '+p.name} inputMode="decimal" placeholder="Đếm được" value={r?.qty||''} onChange={e=>change(p,{qty:cleanQty(e.target.value)})}/>
    <select aria-label={'Đơn vị đếm của '+p.name} value={unit} onChange={e=>change(p,{unit:e.target.value})}>{unitsOf(p).map(u=><option key={u.name} value={u.name}>{u.name}</option>)}</select>
    <div className="stock-diff">{r?.qty&&(n>=0?<b className={diff<0?'red':diff>0?'green':'muted'}>{diff===0?'Khớp':(diff<0?'Thiếu ':'Thừa ')+num(Math.abs(diff))+' '+p.baseUnit}</b>:<b className="red">Số chưa đúng</b>)}{r?.qty&&r.expected!==p.onHand&&<small className="red">Tồn trên máy vừa thay đổi. Hãy xóa ô và đếm lại.</small>}</div>
   </div>})}
  {!list.length&&<Empty text="Chưa có mặt hàng để kiểm."/>}
  <label className="stock-field">Ghi chú<input maxLength={200} value={note} onChange={e=>setNote(e.target.value)} placeholder="Ví dụ: kiểm cuối ngày"/></label>
  {error&&<div className="error">{error}</div>}
  <button className="primary wide stock-submit" disabled={busy||!filled.length}>{busy?'Đang lưu…':'Lưu kiểm kho ('+filled.length+' mặt hàng)'}<Check size={16}/></button>
 </form>;
}

function Waste({products,act,busy,notify,active:open}:any){
 const lines=useRows();const scan=useFind(products,open,p=>{lines.scan(p);return 'Đã thêm: '+p.name},undefined);
 const [date_,setDate]=useState(day),[note,setNote]=useState(''),[error,setError]=useState('');
 const list=products.filter((p:any)=>p.active||p.onHand!==0);
 async function save(e:any){
  e.preventDefault();setError('');
  const out=readLines(lines.rows,list,false);
  if(typeof out==='string'){setError(out);return}
  if(!note.trim()){setError('Hãy ghi lý do xuất hủy.');return}
  if(await act({type:'stockWaste',day:date_,note:note.trim(),lines:out})){notify('Đã lưu phiếu xuất hủy');lines.reset();setNote('');setDate(day())}
 }
 return <form className="panel stock-form" onSubmit={save} onKeyDown={noEnter}>
  <h2>Xuất hủy</h2>
  <ScanBox onEnter={scan.find} message={scan.message}/>
  <label className="stock-field stock-short">Ngày xuất<input type="date" required max={day()} value={date_} onChange={e=>setDate(e.target.value)}/></label>
  {lines.rows.map(r=><LineRow key={r.key} row={r} products={list} onChange={(patch:any)=>lines.change(r.key,patch)} onRemove={()=>lines.remove(r.key)}/>)}
  <button type="button" className="secondary stock-add" onClick={lines.add}><Plus size={16}/>Thêm dòng</button>
  <div className="chips stock-reasons">{['Hỏng / ôi thiu','Đổ vỡ','Dùng nội bộ','Hết hạn'].map(x=><button type="button" key={x} className={note===x?'active':''} onClick={()=>setNote(x)}>{x}</button>)}</div>
  <label className="stock-field">Lý do (bắt buộc)<input required maxLength={200} value={note} onChange={e=>setNote(e.target.value)}/></label>
  {error&&<div className="error">{error}</div>}
  <button className="primary wide stock-submit" disabled={busy||!list.length}>{busy?'Đang lưu…':'Lưu phiếu xuất hủy'}<Check size={16}/></button>
 </form>;
}

/** Tải dữ liệu kho theo khoảng ngày, bỏ qua kết quả của lần tải cũ. */
function useStockView(view:string,from:string,to:string){
 const [state,setState]=useState<any>({key:'',data:null,error:''}),[turn,setTurn]=useState(0);
 const valid=!!from&&!!to&&from<=to,key=view+from+to;
 useEffect(()=>{
  if(!valid)return;let live=true;
  (async()=>{
   try{const r=await fetch('/api/data?view='+view+'&from='+from+'&to='+to,{cache:'no-store'}),j:any=await r.json();if(!r.ok||j.error)throw Error(j.error||'Không tải được dữ liệu kho.');if(live)setState({key,data:j,error:''})}
   catch(e:any){if(live)setState({key,data:null,error:e instanceof TypeError?'Mất kết nối máy chủ. Hãy thử lại.':e.message||'Không tải được dữ liệu kho.'})}
  })();
  return()=>{live=false};
 },[view,from,to,turn]);
 const current=valid&&state.key===key;
 return {data:current?state.data:null,error:valid?current?state.error:'':'Hãy chọn từ ngày trước hoặc bằng đến ngày.',loading:valid&&!current,reload:()=>setTurn(t=>t+1)};
}

function DateRange({from,to,setFrom,setTo}:any){return <div className="date-range stock-dates"><input aria-label="Từ ngày" type="date" value={from} max={to} onChange={e=>setFrom(e.target.value)}/><span>đến</span><input aria-label="Đến ngày" type="date" value={to} min={from} onChange={e=>setTo(e.target.value)}/></div>}

function LoadState({view}:any){return <>{view.error&&<div className="error">{view.error}<button type="button" onClick={view.reload}>Thử lại</button></div>}{view.loading&&<p className="muted">Đang tải…</p>}</>}

const DOC_NAMES:any={PURCHASE:'Nhập hàng',WASTE:'Xuất hủy',COUNT:'Kiểm kho',REVERSAL:'Đảo phiếu'};

function Documents({may,act,busy,notify}:any){
 const [from,setFrom]=useState(()=>day().slice(0,7)+'-01'),[to,setTo]=useState(day);
 const [open,setOpen]=useState<string>(''),[confirm,setConfirm]=useState('');
 const view=useStockView('stock-documents',from,to);
 const docs:any[]=view.data?.documents||[];
 async function reverse(id:string){if(await act({type:'stockReverse',documentId:id})){notify('Đã đảo phiếu');setConfirm('');view.reload()}}
 return <>
  <div className="toolbar"><DateRange from={from} to={to} setFrom={setFrom} setTo={setTo}/></div>
  <LoadState view={view}/>
  {view.data&&<div className="panel stock-docs">
   {docs.map(d=>{const allowed=d.type!=='REVERSAL'&&!d.reversed&&may(d.type==='PURCHASE'?'receiveStock':'adjustStock');return <div className="stock-doc" key={d.id}>
    <button type="button" className="stock-doc-head" aria-expanded={open===d.id} onClick={()=>{setOpen(open===d.id?'':d.id);setConfirm('')}}>
     {open===d.id?<ChevronDown size={17}/>:<ChevronRight size={17}/>}
     <div><b>{DOC_NAMES[d.type]||d.type} · {d.code}</b><small>{showDay(d.day)} · ghi lúc {date(d.at)} · {d.by} · {d.lines.length} mặt hàng</small>{d.reversesCode&&<small>Đảo cho phiếu {d.reversesCode}</small>}{d.note&&<small>{d.note}</small>}</div>
     <span>{!!d.total&&<strong>{money(d.total)}</strong>}{d.reversed&&<i className="badge cancelled">Đã đảo</i>}</span>
    </button>
    {open===d.id&&<div className="stock-doc-body">
     {d.lines.map((l:any,i:number)=><div className="record" key={i}><div><b>{l.name}</b><small>{l.entered}</small></div><div className="stock-doc-qty"><b className={l.qty<0?'red':'green'}>{signed(l.qty)} {l.baseUnit}</b>{l.amount!=null&&<small>{money(l.amount)}</small>}</div></div>)}
     {allowed&&(confirm===d.id?<div className="stock-confirm"><span>Đảo phiếu {d.code}? Số kho của phiếu này sẽ được trả lại như trước.</span><div className="stock-actions"><button type="button" className="secondary" onClick={()=>setConfirm('')}>Không</button><button type="button" className="primary" disabled={busy} onClick={()=>reverse(d.id)}>Đồng ý đảo</button></div></div>:<button type="button" className="secondary stock-add" onClick={()=>setConfirm(d.id)}>Đảo phiếu</button>)}
    </div>}
   </div>})}
   {!docs.length&&<Empty text="Chưa có phiếu kho trong khoảng ngày này."/>}
  </div>}
 </>;
}

function Report(){
 const [range,setRange]=useState('today'),[from,setFrom]=useState(day),[to,setTo]=useState(day);
 const today=day(),monday=new Date(today+'T00:00:00Z');monday.setUTCDate(monday.getUTCDate()-((monday.getUTCDay()+6)%7));
 const start=range==='today'?today:range==='week'?monday.toISOString().slice(0,10):range==='month'?today.slice(0,7)+'-01':from;
 const end=range==='custom'?to:today;
 const view=useStockView('stock-report',start,end);
 const rows:any[]=view.data?.rows||[];
 function exportCsv(){
  const data=[['Mặt hàng','Đơn vị','Tồn đầu','Nhập','Đã bán','Hao hụt','Lệch kiểm kho','Tồn cuối','Tiền nhập'],...rows.map(r=>[r.name,r.baseUnit,r.opening,r.purchased,r.sold,r.wasted,r.counted,r.closing,r.purchaseAmount])];
  // Chặn công thức với ô chữ; ô số (kể cả số âm) giữ nguyên để Excel cộng được.
  const content='\uFEFF'+data.map(r=>r.map(v=>'"'+(typeof v==='number'?String(v):String(v??'').replace(/^[=+@-]/,"'$&").replaceAll('"','""'))+'"').join(',')).join('\r\n');
  const u=URL.createObjectURL(new Blob([content],{type:'text/csv'}));const a=document.createElement('a');a.href=u;a.download='Bao_cao_kho_'+start+'_'+end+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
 }
 return <>
  <div className="toolbar">
   <div className="chips">{[['today','Hôm nay'],['week','Tuần này'],['month','Tháng này'],['custom','Tùy chọn']].map(([k,v])=><button type="button" key={k} className={range===k?'active':''} onClick={()=>setRange(k)}>{v}</button>)}</div>
   {range==='custom'&&<DateRange from={from} to={to} setFrom={setFrom} setTo={setTo}/>}
   <button type="button" className="secondary" disabled={!rows.length} onClick={exportCsv}><Download size={17}/>Xuất CSV</button>
  </div>
  <LoadState view={view}/>
  {view.data&&<div className="table-wrap stock-table"><table><thead><tr><th>Mặt hàng</th><th>Tồn đầu</th><th>Nhập</th><th>Đã bán</th><th>Hao hụt</th><th>Lệch kiểm kho</th><th>Tồn cuối</th><th>Tiền nhập</th></tr></thead><tbody>
   {rows.map(r=><tr key={r.productId}><td className="stock-name"><b>{r.name}</b><small>Tính theo {r.baseUnit}</small></td><td data-label="Tồn đầu">{num(r.opening)}</td><td data-label="Nhập">{num(r.purchased)}</td><td data-label="Đã bán">{num(r.sold)}</td><td data-label="Hao hụt">{num(r.wasted)}</td><td data-label="Lệch kiểm kho" className={r.counted<0?'red':r.counted>0?'green':''}>{signed(r.counted)}</td><td data-label="Tồn cuối" className={r.closing<0?'red':''}><b>{num(r.closing)}</b></td><td data-label="Tiền nhập">{money(r.purchaseAmount)}</td></tr>)}
  </tbody></table>{!rows.length&&<Empty text="Chưa có số liệu kho trong khoảng ngày này."/>}</div>}
 </>;
}
