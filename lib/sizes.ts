/** Sizes of a dish (small plate, large plate). The first one's price is also the item's own price. */
export type Size={id:string;name:string;price:number;/** Share of the recipe it takes from stock, in percent. */portion:number};
export type Sizes=Record<string,Size[]>;
export function cleanSizes(input:any):Size[]{
 if(!Array.isArray(input)||input.length>10)throw Error('Mỗi món có tối đa 10 cỡ');const ids=new Set<string>(),names=new Set<string>();
 return input.map(x=>{
  const name=String(x?.name??'').normalize('NFC').trim().slice(0,40),id=String(x?.id??''),price=Number(x?.price),portion=x?.portion===undefined?100:Number(x.portion);
  if(!name)throw Error('Nhập tên cho từng cỡ, ví dụ Đĩa to');if(names.has(name.toLowerCase()))throw Error('Cỡ "'+name+'" bị trùng');
  if(!/^[\w-]{1,64}$/.test(id)||ids.has(id))throw Error('Cỡ món không hợp lệ');
  if(!Number.isSafeInteger(price)||price<=0)throw Error('Nhập giá cho cỡ "'+name+'"');if(!Number.isInteger(portion)||portion<1||portion>1000)throw Error('Mức trừ kho từ 1% đến 1000%');
  ids.add(id);names.add(name.toLowerCase());return {id,name,price,portion};
 });
}
export const sizedName=(name:string,size?:Size)=>size?name+' ('+size.name+')':name;
/** A price agreed with a customer belongs to the item, so it covers the first size only. */
export const priceOf=(item:{id:string;price:number},sizes:Size[]|undefined,sizeId:string|undefined,agreed?:Record<string,number>)=>{const at=sizeId?sizes?.findIndex(x=>x.id===sizeId)??-1:-1;return at>0?sizes![at].price:agreed?.[item.id]??(at===0?sizes![0].price:item.price)};
