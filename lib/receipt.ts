import {vietQr} from './vietqr.ts';
export function receiptPayment(order:any,payments:any[],settings:any={},requestedAmount?:number){
 const shop=order.shop||{},bankSource=order.status==='open'&&settings.account?settings:shop.account?shop:settings,account=String(bankSource.account||'').trim(),accountName=String(bankSource.accountName||'');
 const total=Number(order.total)||0,received=payments.filter(p=>p.orderId===order.id).reduce((v,p)=>v+(Number(p.amount)||0),0),remaining=Math.max(0,total-received);
 const settled=order.status==='completed'&&remaining===0,allowed=!['cancelled','merged'].includes(order.status);
 const amount=typeof requestedAmount==='number'&&Number.isSafeInteger(requestedAmount)&&requestedAmount>0?requestedAmount:remaining>0?remaining:total;
 const qr=allowed&&/^\d{6,30}$/.test(account)&&amount>0?vietQr(account,amount,order.code):'';
 return {total,received,remaining,settled,amount,account,accountName,qr};
}
