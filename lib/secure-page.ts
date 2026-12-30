/** Address of the same shop over https, or '' when it is off. */
export async function securePage(path='/'){
 if(location.protocol==='https:')return '';
 try{const {port}=await(await fetch('/api/https',{cache:'no-store',signal:AbortSignal.timeout(3000)})).json();return port?'https://'+location.hostname+':'+port+path:''}catch{return ''}
}
/** True once this device trusts the shop's certificate; until then the browser drops the request. */
export async function isTrusted(url:string){try{await fetch(new URL('/api/https',url),{mode:'no-cors',cache:'no-store',signal:AbortSignal.timeout(2500)});return true}catch{return false}}
/** Phones that trust the certificate always work over https, where the camera is available. The sign-in cookie is shared. */
export async function preferSecure(){
 if(location.protocol==='https:'||/^(localhost|127\.|\[::1)/.test(location.host))return false;
 const url=await securePage(location.pathname+location.search);if(!url||!await isTrusted(url))return false;location.replace(url);return true;
}
