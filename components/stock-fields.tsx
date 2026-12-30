'use client';
import {useState} from 'react';
import {Plus,Trash2} from 'lucide-react';

const BASE_UNITS=['g','ml','quả','cái','gói','lon','chai','hộp'];
const RETAIL_UNITS=['cái','lon','gói','chai','hộp','quả','g','ml'];
const BIG:Record<string,string>={g:'kg',ml:'lít'};

/** Đổi đơn vị gốc: bỏ đơn vị mặc định cũ (kg, lít) và thêm đơn vị mặc định mới. */
export function withDefaultUnits(baseUnit:string,units:any[]){
 const rest=(units||[]).filter(u=>!(Number(u.factor)===1000&&(u.name==='kg'||u.name==='lít')));
 return BIG[baseUnit]?[{name:BIG[baseUnit],factor:1000},...rest.filter(u=>u.name!==BIG[baseUnit])]:rest;
}

export function UnitSelect({value,onChange,disabled,options=BASE_UNITS}:any){
 const [other,setOther]=useState(false);
 const custom=!disabled&&(other||!options.includes(value));
 const list=!custom&&value&&!options.includes(value)?[...options,value]:options;
 return <div className="stock-unit-select">
  <select aria-label="Đơn vị tính gốc" value={custom?'__other':value} disabled={disabled} onChange={e=>{const v=e.target.value;setOther(v==='__other');onChange(v==='__other'?'':v)}}>
   {list.map((u:string)=><option key={u} value={u}>{u}</option>)}
   {!disabled&&<option value="__other">Khác (tự nhập)…</option>}
  </select>
  {custom&&<input aria-label="Tên đơn vị tự nhập" placeholder="Ví dụ: bó, con, khay" required maxLength={20} value={value} onChange={e=>onChange(e.target.value)}/>}
 </div>;
}

export default function StockFields({value,onChange,products,itemId}:any){
 const recipe:any[]=value.recipe||[],units:any[]=value.units||[];
 const set=(patch:any)=>onChange({...value,...patch});
 const all:any[]=products||[];
 const ingredients=all.filter(p=>p.kind!=='DISH'&&p.id!==itemId&&(p.active||p.locked));
 const setRecipe=(i:number,patch:any)=>set({recipe:recipe.map((r,n)=>n===i?{...r,...patch}:r)});
 const setUnit=(i:number,patch:any)=>set({units:units.map((u,n)=>n===i?{...u,...patch}:u)});
 const digits=(v:string)=>Number(v.replace(/\D/g,'').slice(0,9));
 function kind(next:'DISH'|'RETAIL'){
  if(next===value.kind)return;
  if(next==='DISH'){set({kind:next});return}
  const baseUnit=!value.baseUnit||value.baseUnit==='phần'?'cái':value.baseUnit;
  set({kind:next,baseUnit,units:withDefaultUnits(baseUnit,units)});
 }
 return <div className="stock-fields">
  <div className="stock-kind" role="group" aria-label="Cách quản lý kho">
   {([['DISH','Món chế biến'],['RETAIL','Hàng bán lẻ']] as const).map(([k,label])=><button type="button" key={k} className={value.kind===k?'active':''} aria-pressed={value.kind===k} disabled={value.locked} onClick={()=>kind(k)}>{label}</button>)}
  </div>
  {value.locked&&<small className="stock-hint">Mặt hàng đã có phát sinh kho nên không đổi được loại và đơn vị gốc.</small>}
  {value.kind==='DISH'?<>
   <b className="stock-title">Công thức cho 1 phần</b>
   <small className="stock-hint">Chưa có công thức thì món vẫn bán bình thường, chỉ không trừ kho.</small>
   {recipe.map((r,i)=>{const chosen=all.find(p=>p.id===r.ingredientId);const options=chosen&&!ingredients.includes(chosen)?[...ingredients,chosen]:ingredients;return <div className="stock-recipe-row" key={i}>
    <select aria-label="Nguyên liệu" required value={r.ingredientId} onChange={e=>setRecipe(i,{ingredientId:e.target.value})}>
     <option value="">Chọn nguyên liệu</option>
     {options.map(p=><option key={p.id} value={p.id} disabled={recipe.some((x,n)=>n!==i&&x.ingredientId===p.id)}>{p.name}</option>)}
    </select>
    <input aria-label="Số lượng cho 1 phần" inputMode="numeric" placeholder="Số lượng" required pattern="[1-9][0-9]*" title="Nhập số nguyên lớn hơn 0" value={r.qty||''} onChange={e=>setRecipe(i,{qty:digits(e.target.value)})}/>
    <span className="stock-unit-label">{chosen?.baseUnit||''}</span>
    <button type="button" className="stock-remove" aria-label="Xóa nguyên liệu" onClick={()=>set({recipe:recipe.filter((_,n)=>n!==i)})}><Trash2 size={17}/></button>
   </div>})}
   {ingredients.length?<button type="button" className="secondary stock-add" onClick={()=>set({recipe:[...recipe,{ingredientId:'',qty:0}]})}><Plus size={16}/>Thêm nguyên liệu</button>:<div className="info-note">Chưa có nguyên liệu nào. Hãy thêm trong Kho hàng → Nguyên liệu.</div>}
  </>:<>
   <div className="stock-pair">
    <div className="stock-field"><span>Đơn vị bán (đơn vị gốc)</span><UnitSelect options={RETAIL_UNITS} value={value.baseUnit} disabled={value.locked} onChange={(baseUnit:string)=>set({baseUnit,units:withDefaultUnits(baseUnit,units)})}/></div>
    <label className="stock-field">Mức tồn tối thiểu ({value.baseUnit||'đơn vị'})<input inputMode="numeric" placeholder="0 = không cảnh báo" value={value.minStock||''} onChange={e=>set({minStock:digits(e.target.value)})}/></label>
   </div>
   <label className="stock-field">Mã vạch{value.barcode==='auto'?<small className="stock-hint">Mã nội bộ sẽ được tạo khi lưu. <button type="button" className="text-button" onClick={()=>set({barcode:''})}>Bỏ</button></small>:<><input aria-label="Mã vạch" autoComplete="off" placeholder="Bấm vào đây rồi quét mã trên bao bì" value={value.barcode||''} onKeyDown={e=>{if(e.key==='Enter')e.preventDefault()}} onChange={e=>set({barcode:e.target.value.trim().slice(0,32)})}/>{!value.barcode&&<button type="button" className="secondary stock-add" onClick={()=>set({barcode:'auto'})}>Hàng không có mã: tạo mã nội bộ</button>}</>}</label>
   <b className="stock-title">Đơn vị nhập thêm</b>
   <small className="stock-hint">Ví dụ: thùng = 24 {value.baseUnit||'đơn vị'}.</small>
   {units.map((u,i)=><div className="stock-extra-row" key={i}>
    <input aria-label="Tên đơn vị" placeholder="thùng" required maxLength={20} value={u.name} onChange={e=>setUnit(i,{name:e.target.value})}/>
    <span>=</span>
    <input aria-label="Quy đổi ra đơn vị gốc" inputMode="numeric" placeholder="24" required pattern="[2-9]|[1-9][0-9]+" title="Nhập số nguyên từ 2 trở lên" value={u.factor||''} onChange={e=>setUnit(i,{factor:digits(e.target.value)})}/>
    <span className="stock-unit-label">{value.baseUnit}</span>
    <button type="button" className="stock-remove" aria-label="Xóa đơn vị" onClick={()=>set({units:units.filter((_,n)=>n!==i)})}><Trash2 size={17}/></button>
   </div>)}
   <button type="button" className="secondary stock-add" onClick={()=>set({units:[...units,{name:'',factor:0}]})}><Plus size={16}/>Thêm đơn vị</button>
  </>}
 </div>;
}
