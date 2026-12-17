import test from 'node:test';import assert from 'node:assert/strict';
import {entryVillage,lastVillage,rememberVillage,findResident} from '../js/core/resume.js';
const storage=()=>{let m=new Map;return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}};
test('QR takes precedence; bare URL resumes last village; new village form does not erase it',()=>{
 const s=storage();assert.equal(entryVillage(new URLSearchParams(),s),'');
 rememberVillage('ABCDEFG',s);assert.equal(lastVillage(s),'ABCDEFG');
 assert.equal(entryVillage(new URLSearchParams('v=2345678'),s),'2345678');
 assert.equal(entryVillage(new URLSearchParams('change=1'),s),'');
 assert.equal(entryVillage(new URLSearchParams(),s),'ABCDEFG');
 assert.equal(lastVillage({getItem(){throw Error('blocked')}}),'');
});
test('resume checks only existing authentication and existing room; network errors propagate',async()=>{
 let calls=[];const resident={uid:'original',name:'말랑',number:1};
 const b={async studentAuth(create){calls.push(create);return 'original'},async getRoom(c,u){calls.push(c,u);return resident},async join(){throw Error('must not join')}};
 assert.equal(await findResident(b,'ABCDEFG'),resident);assert.deepEqual(calls,[false,'ABCDEFG','original']);
 assert.equal(await findResident({studentAuth:async()=>null,getRoom(){throw Error('must not read')}},'ABCDEFG'),null);
 assert.equal(await findResident({...b,getRoom:async()=>null},'ABCDEFG'),null);
 await assert.rejects(findResident({...b,getRoom:async()=>{throw Error('network')}},'ABCDEFG'),/network/);
});
test('close tab/reopen, keep UID, room, wallet, no duplicate resident, resume even after phase changes',async()=>{
 globalThis.localStorage=storage();globalThis.sessionStorage=storage();globalThis.window={addEventListener(){}};
 const a=(await import('../js/core/local.js?resume-before')).backend;
 assert.equal(await a.studentAuth(false),null);
 const code=await a.createClass();const uid=await a.join(code,'딸기말랑');
 await a.draw(code,'skin','common');await a.edit(code,{type:'remove',key:'starter1'});
 await a.grant(code,uid,100);
 let w;let stop=a.watchWallet(code,uid,x=>w=x);stop();
 const savedWallet=structuredClone(w),savedRoom=await a.getRoom(code,uid);
 rememberVillage(code);
 globalThis.sessionStorage=storage(); // new tab: empty sessionStorage, retained localStorage
 const b=(await import('../js/core/local.js?resume-after')).backend;
 assert.equal(await b.studentAuth(false),uid);assert.equal(lastVillage(),code);
 assert.deepEqual(await findResident(b,code),savedRoom);
 assert.equal(await b.join(code,'다른 닉네임'),uid);
 stop=b.watchWallet(code,uid,x=>w=x);stop();assert.deepEqual(w,savedWallet);
 assert.equal((await b.getClass(code)).nextNumber,2);
 await b.patchClass(code,{phase:'closed'});
 assert.deepEqual(await findResident(b,code),savedRoom);
 assert.equal(await b.join(code,'변경 안 됨'),uid);
});
test('legacy demo identity in currently open v1.8 tab migrates to local storage',async()=>{
 globalThis.localStorage=storage();globalThis.sessionStorage=storage();globalThis.window={addEventListener(){}};
 sessionStorage.setItem('malang-demo-uid','legacy-original');
 const a=(await import('../js/core/local.js?legacy')).backend;
 assert.equal(await a.studentAuth(false),'legacy-original');
 assert.equal(localStorage.getItem('malang-demo-uid'),'legacy-original');
 globalThis.sessionStorage=storage();
 const b=(await import('../js/core/local.js?legacy-reopen')).backend;
 assert.equal(await b.studentAuth(false),'legacy-original');
});
