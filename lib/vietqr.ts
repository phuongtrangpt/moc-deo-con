/** Bank transfer QR (NAPAS VietQR, EMVCo format), made here so bills print without Internet. */
const MB='970422';
const field=(id:string,value:string)=>id+String(value.length).padStart(2,'0')+value;
function crc16(text:string){let crc=0xffff;for(let i=0;i<text.length;i++){crc^=text.charCodeAt(i)<<8;for(let b=0;b<8;b++)crc=crc&0x8000?(crc<<1^0x1021)&0xffff:crc<<1&0xffff}return crc.toString(16).toUpperCase().padStart(4,'0')}
export function vietQr(account:string,amount:number,message:string){
 const body=field('00','01')+field('01','12')+field('38',field('00','A000000727')+field('01',field('00',MB)+field('01',account))+field('02','QRIBFTTA'))+field('53','704')+field('54',String(amount))+field('58','VN')+field('62',field('08',message.replace(/[^A-Za-z0-9 ]/g,'').slice(0,25)))+'6304';
 return body+crc16(body);
}
