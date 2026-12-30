'use client';
import {Plus,Trash2} from 'lucide-react';
/** Sizes of a dish in its form. The recipe share is asked only when there is a recipe to share. */
export default function SizeFields({value,price,recipe,onChange}:any){
 const row=(name:string,cost:any='')=>({id:crypto.randomUUID?.()??Math.random().toString(36).slice(2)+Date.now(),name,price:cost,portion:100}),set=(id:string,patch:any)=>onChange(value.map((x:any)=>x.id===id?{...x,...patch}:x));
 if(!value.length)return <button type="button" className="secondary size-start" onClick={()=>onChange([row('Đĩa nhỏ',price||''),row('Đĩa to')])}><Plus size={17}/>Món có nhiều cỡ (đĩa to, đĩa nhỏ…)</button>;
 return <fieldset className="size-fields"><legend>Các cỡ và giá</legend>{value.map((x:any)=><div key={x.id}><label>Tên cỡ<input required maxLength={40} value={x.name} onChange={e=>set(x.id,{name:e.target.value})}/></label><label>Giá (đồng)<input type="number" inputMode="numeric" min="1" step="1" required value={x.price} onChange={e=>set(x.id,{price:e.target.value})}/></label>{recipe&&<label>Trừ kho (%)<input type="number" inputMode="numeric" min="1" max="1000" step="1" required value={x.portion??100} onChange={e=>set(x.id,{portion:e.target.value})}/></label>}<button type="button" aria-label={'Xóa cỡ '+x.name} onClick={()=>onChange(value.filter((y:any)=>y.id!==x.id))}><Trash2 size={18}/></button></div>)}
  {value.length<10&&<button type="button" className="secondary" onClick={()=>onChange([...value,row('')])}><Plus size={17}/>Thêm cỡ</button>}{recipe&&<p className="muted">Trừ kho 100% là đúng công thức. Đĩa to dùng gấp rưỡi nguyên liệu thì ghi 150.</p>}</fieldset>;
}
