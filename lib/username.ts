/** Sign-in names are lower case ASCII without spaces, whatever a phone keyboard or a Vietnamese IME makes of them. */
export const loginName=(value:unknown)=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase().replace(/[^a-z0-9_.-]/g,'').slice(0,30);
