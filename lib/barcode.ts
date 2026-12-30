/** Shop-made labels use GS1's in-store range 20–29; goods from a manufacturer keep their own code. */
const INTERNAL='20';
export const eanCheck=(digits:string)=>String((10-[...digits].reduce((v,d,i)=>v+Number(d)*(i%2?3:1),0)%10)%10);
export const isEan13=(code:string)=>/^\d{13}$/.test(code)&&eanCheck(code.slice(0,12))===code[12];
/** EAN-13, UPC-A and EAN-8 end in a check digit, which exposes most misread codes. */
export const isGoodsCode=(code:string)=>/^(\d{8}|\d{12,13})$/.test(code)&&eanCheck(code.slice(0,-1).padStart(12,'0'))===code.at(-1);
/** One product, one spelling: scanners report UPC-A with or without its leading zero. */
export const canonicalBarcode=(code:string)=>{const c=code.trim();return /^\d{12}$/.test(c)?'0'+c:c};
export function nextInternalBarcode(existing:Iterable<string|null>){
 let last=0;for(const code of existing)if(code&&code.startsWith(INTERNAL)&&isEan13(code))last=Math.max(last,Number(code.slice(2,12)));
 const body=INTERNAL+String(last+1).padStart(10,'0');return body+eanCheck(body);
}
const L=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
const PARITY=['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
const invert=(s:string)=>[...s].map(b=>b==='1'?'0':'1').join('');
/** 95 modules, 1 = black bar. */
export function ean13Bars(code:string){
 if(!isEan13(code))throw Error('Mã vạch EAN-13 không hợp lệ');
 const left=[...code.slice(1,7)].map((d,i)=>PARITY[Number(code[0])][i]==='L'?L[Number(d)]:[...invert(L[Number(d)])].reverse().join('')).join('');
 return '101'+left+'01010'+[...code.slice(7)].map(d=>invert(L[Number(d)])).join('')+'101';
}
/**
 * Barcode of a provisional bill: digits only, because a Vietnamese keyboard (Telex) rewrites letters that a scanner types.
 * 29 + order number + how many times the bill changed, so an outdated sheet is recognised.
 */
const BILL='29';
export function billBarcode(o:{code:string;prints?:number}){const body=BILL+o.code.replace(/\D/g,'').slice(-7).padStart(7,'0')+String((o.prints||0)%1000).padStart(3,'0');return body+eanCheck(body)}
export function readBill(text:string){const c=text.trim();return c.startsWith(BILL)&&isEan13(c)?{code:'HD'+String(Number(c.slice(2,9))).padStart(6,'0'),prints:Number(c.slice(9,12))}:null}
