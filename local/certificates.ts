import {createHash,createPrivateKey,createPublicKey,generateKeyPairSync,randomBytes,sign,X509Certificate,type KeyObject} from 'node:crypto';
import {chmod,mkdir,readFile,rename,writeFile} from 'node:fs/promises';import {join} from 'node:path';
/**
 * Browsers open the camera only on https pages, and no public authority issues certificates for 192.168.x.x. So the shop
 * has its own root certificate, installed once on each phone, which signs a short-lived one for the current addresses.
 * Node can sign but not write X.509, hence the small DER encoder below.
 */
const tlv=(tag:number,...parts:Uint8Array[])=>{const body=Buffer.concat(parts),n=body.length;return Buffer.concat([Buffer.from(n<128?[tag,n]:n<256?[tag,0x81,n]:[tag,0x82,n>>8,n&255]),body])};
const seq=(...p:Uint8Array[])=>tlv(0x30,...p),octets=(b:Uint8Array)=>tlv(4,b),bits=(b:Uint8Array,unused=0)=>tlv(3,Buffer.from([unused]),b),TRUE=Buffer.from([1,1,255]);
const oid=(text:string)=>{const [a,b,...rest]=text.split('.').map(Number),out=[a*40+b];for(const n of rest){const part=[n&127];for(let v=n>>7;v;v>>=7)part.unshift(v&127|128);out.push(...part)}return tlv(6,Buffer.from(out))};
const ext=(id:string,critical:boolean,value:Uint8Array)=>seq(oid(id),...(critical?[TRUE]:[]),octets(value));
const time=(d:Date)=>tlv(0x17,Buffer.from(d.toISOString().replace(/[-:T]/g,'').slice(2,14)+'Z'));
const name=(common:string)=>seq(tlv(0x31,seq(oid('2.5.4.10'),tlv(12,Buffer.from('Moc Deo Con')))),tlv(0x31,seq(oid('2.5.4.3'),tlv(12,Buffer.from(common)))));
const ipBytes=(ip:string)=>Buffer.from(ip.split('.').map(Number)),ECDSA=seq(oid('1.2.840.10045.4.3.2')),DAY=864e5;
/** Addresses of a home or shop network: the root may vouch for nothing else. */
const RANGES=[['10.0.0.0','255.0.0.0'],['172.16.0.0','255.240.0.0'],['192.168.0.0','255.255.0.0'],['127.0.0.0','255.0.0.0']];
export const isPrivate=(ip:string)=>/^\d+(\.\d+){3}$/.test(ip)&&RANGES.some(([net,mask])=>{const a=ipBytes(ip),n=ipBytes(net),m=ipBytes(mask);return a.every((x,i)=>(x&m[i])===n[i])});
const spki=(key:KeyObject)=>key.export({type:'spki',format:'der'}) as Buffer,keyId=(key:KeyObject)=>createHash('sha1').update(spki(key).subarray(-65)).digest();
function certificate(subject:string,subjectKey:KeyObject,issuer:string,issuerKey:KeyObject,days:number,extensions:Buffer[]){
 const now=Date.now(),serial=randomBytes(16);serial[0]=serial[0]&0x7f|0x40;
 const body=seq(tlv(0xa0,tlv(2,Buffer.from([2]))),tlv(2,serial),ECDSA,name(issuer),seq(time(new Date(now-2*DAY)),time(new Date(now+days*DAY))),name(subject),spki(subjectKey),tlv(0xa3,seq(...extensions,ext('2.5.29.14',false,octets(keyId(subjectKey))),ext('2.5.29.35',false,seq(tlv(0x80,keyId(createPublicKey(issuerKey))))))));
 return seq(body,ECDSA,bits(sign('sha256',body,issuerKey)));
}
const pem=(der:Uint8Array)=>'-----BEGIN CERTIFICATE-----\n'+Buffer.from(der).toString('base64').match(/.{1,64}/g)!.join('\n')+'\n-----END CERTIFICATE-----\n';
const newKey=()=>generateKeyPairSync('ec',{namedCurve:'P-256'});
const keyText=(key:KeyObject)=>key.export({type:'pkcs8',format:'pem'}) as string;
async function store(path:string,text:string){await writeFile(path+'.tmp',text,{mode:0o600});await chmod(path+'.tmp',0o600).catch(()=>{});await rename(path+'.tmp',path)}
async function pair(dir:string,file:string){try{const cert=new X509Certificate(await readFile(join(dir,file+'.crt'))),key=createPrivateKey(await readFile(join(dir,file+'.key')));return cert.checkPrivateKey(key)?{cert,key}:null}catch{return null}}
const common=(cert:X509Certificate)=>cert.subject.match(/^CN=(.*)$/m)?.[1]||'';
/** The root is created once and kept. Losing it means installing a new one on every phone. */
async function root(dir:string){
 const old=await pair(dir,'goc');if(old&&Date.parse(old.cert.validTo)>Date.now()+400*DAY)return old;
 const k=newKey(),title='Moc Deo Con '+randomBytes(2).toString('hex').toUpperCase();
 const der=certificate(title,k.publicKey,title,k.privateKey,3650,[
  ext('2.5.29.19',true,seq(TRUE,tlv(2,Buffer.from([0])))),ext('2.5.29.15',true,bits(Buffer.from([0x06]),1)),
  ext('2.5.29.30',true,seq(tlv(0xa0,...RANGES.map(([net,mask])=>seq(tlv(0x87,ipBytes(net),ipBytes(mask)))),seq(tlv(0x82,Buffer.from('localhost'))))))]);
 await store(join(dir,'goc.key'),keyText(k.privateKey));await store(join(dir,'goc.crt'),pem(der));return {cert:new X509Certificate(der),key:k.privateKey};
}
/** Key and certificate for these addresses, renewed when an address is missing or a month is left. */
export async function serverCertificate(data:string,addresses:string[]){
 const dir=join(data,'certs');await mkdir(dir,{recursive:true,mode:0o700});const ca=await root(dir),ips=[...new Set(['127.0.0.1',...addresses.filter(isPrivate)])];
 let own=await pair(dir,'may-chu');
 if(!own||!own.cert.verify(createPublicKey(ca.key))||Date.parse(own.cert.validTo)<Date.now()+30*DAY||ips.some(ip=>!own!.cert.checkIP(ip))){
  // Apple refuses certificates that are valid for more than 825 days.
  const k=newKey(),der=certificate('Moc Deo Con',k.publicKey,common(ca.cert),ca.key,390,[ext('2.5.29.19',true,seq()),ext('2.5.29.15',true,bits(Buffer.from([0x80]),7)),ext('2.5.29.37',false,seq(oid('1.3.6.1.5.5.7.3.1'))),ext('2.5.29.17',false,seq(tlv(0x82,Buffer.from('localhost')),...ips.map(ip=>tlv(0x87,ipBytes(ip)))))]);
  await store(join(dir,'may-chu.key'),keyText(k.privateKey));await store(join(dir,'may-chu.crt'),pem(der));own={cert:new X509Certificate(der),key:k.privateKey};
 }
 return {key:keyText(own.key),cert:pem(own.cert.raw),root:Buffer.from(ca.cert.raw),name:common(ca.cert),serial:own.cert.serialNumber};
}
