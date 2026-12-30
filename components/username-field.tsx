'use client';
import {useState} from 'react';import {loginName} from '../lib/username';
/** Shows the name that will be saved. The text itself changes only on leaving the box, so it never fights the keyboard. */
export default function UsernameField({value}:{value?:string}){
 const [text,set]=useState(value||''),name=loginName(text),short=name.length<3;
 return <label>Tên đăng nhập<input name="username" required maxLength={60} autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="off" placeholder="Ví dụ: hoa hoặc nhanvien1" value={text} ref={e=>e?.setCustomValidity(text&&short?'Tên đăng nhập cần ít nhất 3 chữ hoặc số':'')} onChange={e=>set(e.target.value)} onBlur={()=>set(name)}/>
  <small className="field-hint">{text&&short?'Cần ít nhất 3 chữ hoặc số.':text&&name!==text?<>Sẽ lưu là: <b>{name}</b></>:'Chữ thường không dấu, viết liền. Gõ có dấu hoặc viết hoa cũng được, phần mềm tự chuyển.'}</small></label>;
}
