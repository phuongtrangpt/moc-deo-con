'use client';
import {useEffect,useRef,useState} from 'react';import {createPortal} from 'react-dom';import {Check,Search,X} from 'lucide-react';import {findIcons,ICON,ICON_GROUPS,iconUrl} from '../lib/food-icons';
/** A dialog of its own above the item form, so choosing a picture never touches what was typed there. */
export default function IconPicker({chosen,onPick,onClose}:{chosen?:string;onPick:(name:string)=>void;onClose:()=>void}){
 const box=useRef<HTMLDialogElement>(null),list=useRef<HTMLDivElement>(null),[group,setGroup]=useState(()=>Math.max(0,ICON_GROUPS.findIndex(g=>g.icons.some(i=>ICON+i.key===chosen)))),[text,setText]=useState('');
 useEffect(()=>{box.current?.showModal();box.current?.focus()},[]);useEffect(()=>{list.current?.scrollTo(0,0);box.current?.querySelector('.icon-tabs .active')?.scrollIntoView({block:'nearest',inline:'center'})},[group,text]);
 const searching=!!text.trim(),icons=searching?findIcons(text):ICON_GROUPS[group].icons,stop=(e:React.SyntheticEvent)=>e.stopPropagation();
 return createPortal(<dialog ref={box} tabIndex={-1} className="icon-picker" aria-label="Thư viện hình có sẵn" onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{e.stopPropagation();if(e.target===box.current)onClose()}} onInput={stop} onChange={stop} onSubmit={stop} onKeyDown={stop}><div>
  <header><h2>Thư viện hình có sẵn</h2><button type="button" aria-label="Đóng thư viện" onClick={onClose}><X size={21}/></button></header>
  <label className="icon-search"><Search size={18}/><input type="search" aria-label="Tìm hình" placeholder="Tìm: bò, cá, bia, rau…" autoComplete="off" value={text} onChange={e=>setText(e.target.value)}/></label>
  <div className="icon-tabs" role="tablist">{ICON_GROUPS.map((g,n)=><button type="button" role="tab" aria-selected={!searching&&n===group} className={!searching&&n===group?'active':''} key={g.name} onClick={()=>{setText('');setGroup(n)}}>{g.name}</button>)}</div>
  <div className="icon-list" ref={list}>{icons.map(i=>{const name=ICON+i.key;return <button type="button" key={i.key} className={name===chosen?'active':''} aria-pressed={name===chosen} onClick={()=>onPick(name)}><img src={iconUrl(name)} alt=""/>{name===chosen&&<i><Check size={14}/></i>}<span>{i.name}</span></button>})}{!icons.length&&<p>Không có hình nào hợp với “{text.trim()}”. Thử từ ngắn hơn, hoặc chọn theo nhóm.</p>}</div>
 </div></dialog>,document.body);
}
