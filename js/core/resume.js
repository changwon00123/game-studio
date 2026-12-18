import {cleanCode} from './model.js?v=2.3.1';
const LAST_KEY='malang-last-village';
export function lastVillage(storage){
 try{return cleanCode((storage??globalThis.localStorage).getItem(LAST_KEY)||'')}catch{return ''}
}
export function rememberVillage(code,storage){
 try{(storage??globalThis.localStorage).setItem(LAST_KEY,cleanCode(code))}catch{/* QR re-entry can still restore Firebase auth. */}
}
export function entryVillage(query,storage){
 // A new QR code wins over the previously visited village. The change link
 // explicitly opens registration without erasing the resident's identity.
 if(query.get('change')==='1')return '';
 return query.has('v')?cleanCode(query.get('v')||''):lastVillage(storage)
}
export async function findResident(backend,code){
 const uid=await backend.studentAuth(false);
 if(!uid)return null;
 return await backend.getRoom(code,uid)
}
