import {FONTS} from './kitchen-font';
import type {Ticket} from './kitchen';
/**
 * Tickets are sent as pictures: code pages for Vietnamese differ between printers, dots do not.
 * Only ESC @, GS v 0 and GS V 66 are used.
 */
type Size=keyof typeof FONTS;
const glyphs=new Map<string,{w:number;top:number;rows:Uint8Array}>();
function glyph(size:Size,char:string){
 const key=size+char;let g=glyphs.get(key);
 if(!g){const [w,top,data]=FONTS[size].glyphs[char]||FONTS[size].glyphs['?'];g={w,top,rows:Uint8Array.from(atob(data),c=>c.charCodeAt(0))};glyphs.set(key,g)}
 return g;
}
const widthOf=(size:Size,text:string)=>[...text].reduce((v,c)=>v+glyph(size,c).w,0);
export function wrap(size:Size,text:string,width:number){
 const out:string[]=[];let line='';
 for(let word of text.normalize('NFC').split(/\s+/).filter(Boolean)){
  if(line&&widthOf(size,line+' '+word)<=width){line+=' '+word;continue}
  if(line)out.push(line);
  while(widthOf(size,word)>width){let n=word.length;while(n>1&&widthOf(size,word.slice(0,n))>width)n--;out.push(word.slice(0,n));word=word.slice(n)}
  line=word;
 }
 if(line)out.push(line);return out;
}
/** A strip of paper; each block becomes one GS v 0 picture, so a pause between them falls on white. */
export class Paper{
 blocks:{h:number;bits:Uint8Array}[]=[];bytes:number;width:number;
 constructor(width:number){this.width=width;this.bytes=width/8}
 private block(h:number,fill=0){const b={h,bits:new Uint8Array(this.bytes*h).fill(fill)};this.blocks.push(b);return b}
 gap(h:number){this.block(h)}
 rule(thick=3){this.block(8);this.block(thick,255);this.block(8)}
 line(size:Size,text:string,{x=0,center=false,invert=false}={}){
  const b=this.block(FONTS[size].height+(invert?10:0));let at=center?Math.max(0,Math.floor((this.width-widthOf(size,text))/2)):x;
  for(const c of text){const g=glyph(size,c),stride=Math.ceil(g.w/8),top=g.top+(invert?5:0);
   for(let y=0;y*stride<g.rows.length;y++)for(let i=0;i<g.w;i++)if(g.rows[y*stride+(i>>3)]&128>>(i&7)&&at+i<this.width)b.bits[(top+y)*this.bytes+(at+i>>3)]|=128>>(at+i&7);
   at+=g.w}
  if(invert)for(let i=0;i<b.bits.length;i++)b.bits[i]^=255;
 }
 text(size:Size,text:string,o:{x?:number;center?:boolean;invert?:boolean}={}){for(const l of wrap(size,text,this.width-(o.x||0)))this.line(size,l,o)}
 commands(){
  const out:number[][]|Uint8Array[]=[Uint8Array.of(0x1b,0x40)];
  // Lines of one ticket are joined up to about 60 mm to keep the paper moving.
  let group:typeof this.blocks=[],height=0;const flush=()=>{if(!height)return;out.push(Uint8Array.of(0x1d,0x76,0x30,0,this.bytes&255,this.bytes>>8,height&255,height>>8),...group.map(b=>b.bits));group=[];height=0};
  for(const b of this.blocks){if(height+b.h>480)flush();group.push(b);height+=b.h}flush();
  out.push(Uint8Array.of(0x1d,0x56,66,0));return Buffer.concat(out);
 }
}
const TITLES={ORDER:'GỌI MÓN',CANCEL:'HỦY MÓN',CHANGE:'SỬA MÓN',TEST:'IN THỬ'};
export function drawTicket(t:Ticket,paper:58|80,doubt=false){
 const p=new Paper(paper===58?384:576),title=t.kind==='ORDER'&&t.more?'GỌI THÊM':TITLES[t.kind];
 p.line('L','['+title+']',{center:true,invert:t.kind!=='ORDER'||!!t.more});p.gap(8);
 if(doubt)p.text('M','IN LẠI, có thể đã ra phiếu trước đó',{center:true});
 p.text('L',t.table,{center:true});
 p.text('M',new Date(t.at).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit'})+' · '+t.by,{center:true});p.rule();
 for(const l of t.lines){
  const qty=l.qty+' × ',x=Math.min(widthOf('L',qty),p.width/3);const rows=wrap('L',l.name,p.width-x);
  rows.forEach((r,i)=>p.line('L',i?r:qty+r,{x:i?x:0}));
  for(const extra of l.toppings)p.text('M','+ '+extra,{x});if(l.note)p.text('M','» '+l.note,{x});if(l.table)p.text('M','('+l.table+')',{x});p.gap(10);
 }
 p.rule();p.text('M',t.code,{center:true});p.gap(12);return p;
}
