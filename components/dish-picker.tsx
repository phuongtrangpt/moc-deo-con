'use client';
import {useEffect,useState} from 'react';import {Check,Minus,Plus,ScanLine} from 'lucide-react';import type {Item} from '../lib/domain';import type {Size} from '../lib/sizes';
const money=(n:number)=>new Intl.NumberFormat('vi-VN').format(n||0)+'\u00a0₫';
/** Size and quantity before a dish goes into the order. With several sizes none is chosen in advance: a forgotten choice is a wrong plate. */
export default function DishPicker({item,sizes,photo,code,priceFor,onAdd,onCancel}:{item:Item;sizes:Size[];photo?:string;code?:string;priceFor:(id?:string)=>number;onAdd:(qty:number,size?:Size)=>void;onCancel:()=>void}){
 const [size,setSize]=useState<Size|undefined>(sizes.length===1?sizes[0]:undefined),[qty,setQty]=useState(1),[armed,setArmed]=useState(false);
 // The second half of a double tap must not land on the button that has just appeared under the finger.
 useEffect(()=>{const t=setTimeout(()=>setArmed(true),350);return()=>clearTimeout(t)},[]);
 const waiting=sizes.length>0&&!size,price=priceFor(size?.id);
 return <div className="dish-pick"><header>{photo&&<img src={photo} alt=""/>}<div><h2>{item.name}</h2>{!sizes.length&&<p>{money(price)}</p>}{code&&<small><ScanLine size={14}/>{code}</small>}</div></header>
  {sizes.length>0&&<div className="dish-sizes" role="radiogroup" aria-label="Chọn cỡ">{sizes.map(x=><button type="button" role="radio" aria-checked={size?.id===x.id} className={size?.id===x.id?'active':''} key={x.id} onClick={()=>setSize(x)}><b>{x.name}</b><span>{money(priceFor(x.id))}</span></button>)}</div>}
  <div className="dish-qty"><b>Số lượng</b><button type="button" aria-label="Bớt" disabled={qty<2} onClick={()=>setQty(qty-1)}><Minus size={22}/></button><strong aria-live="polite">{qty}</strong><button type="button" aria-label="Thêm" disabled={qty>=999} onClick={()=>setQty(qty+1)}><Plus size={22}/></button></div>
  <div className="dish-actions"><button type="button" className="secondary" onClick={onCancel}>Bỏ qua</button><button type="button" className="primary" disabled={waiting||!armed} onClick={()=>onAdd(qty,size)}>{waiting?'Chọn cỡ trước':<><Check size={20}/>OK · {money(price*qty)}</>}</button></div></div>;
}
