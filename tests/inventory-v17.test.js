import test from 'node:test';import assert from 'node:assert/strict';
import {initialRoom,initialWallet} from '../js/core/model.js';
import {setItemActive,itemIsActive,selectRound,finishRound} from '../js/core/gameplay.js?v=2.3.1';
import {ROUND_QUESTIONS,ROUND_LEVELS} from '../data/gameplay.js?v=2.3.1';
import {BY_ID} from '../data/items.js';
test('inventory check and uncheck furniture and pet without losing ownership or spending points',()=>{
 const wallet=initialWallet();wallet.owned.push('pet_0');const snapshot=JSON.stringify(wallet);let r=initialRoom('u','u',1);
 r=setItemActive(r,wallet,'bed_0',false,'x');assert.equal(itemIsActive(r,'bed_0'),false);
 r=setItemActive(r,wallet,'bed_0',true,'y');assert.equal(itemIsActive(r,'bed_0'),true);
 assert.equal(setItemActive(r,wallet,'bed_0',true,'z'),r);
 r=setItemActive(r,wallet,'pet_0',true,'p');assert.equal(itemIsActive(r,'pet_0'),true);
 r=setItemActive(r,wallet,'pet_0',false,'p');assert.equal(itemIsActive(r,'pet_0'),false);
 assert.equal(JSON.stringify(wallet),snapshot);assert.throws(()=>setItemActive(r,wallet,'sofa_0',true,'z'));
 assert.throws(()=>setItemActive({...r,submitted:true},wallet,'bed_0',false,'z'));
});
test('cosmetic unequip resets to empty accessory or default body/theme; other cosmetics unaffected',()=>{
 const w=initialWallet();w.owned.push('theme_1','wear_0','effect_0','hat_0');let r=initialRoom('u','u',1);
 for(const id of ['skin_1','theme_1','wear_0','effect_0','hat_0']){assert.ok(BY_ID[id]);r=setItemActive(r,w,id,true,'x');assert.ok(itemIsActive(r,id))}
 for(const id of ['skin_1','theme_1','wear_0','effect_0','hat_0']){r=setItemActive(r,w,id,false,'x');assert.ok(!itemIsActive(r,id))}
 assert.equal(r.skin,'skin_0');assert.equal(r.theme,'theme_0');assert.equal(r.hat,'');assert.equal(r.wear,'');assert.equal(r.effect,'');assert.equal(setItemActive(r,w,'skin_0',false,'x'),r);
});
test('189 active questions: distinct prompts and choices, twenty-one complete rounds per level',()=>{
 assert.equal(ROUND_QUESTIONS.length,189);assert.equal(new Set(ROUND_QUESTIONS.map(q=>q.id)).size,189);assert.equal(new Set(ROUND_QUESTIONS.map(q=>q.text)).size,189);
 for(const l of ROUND_LEVELS){let w=initialWallet();const qs=ROUND_QUESTIONS.filter(q=>q.level===l.id);assert.equal(qs.length,63);for(const q of qs){assert.ok(q.explanation&&q.topic&&q.text);assert.ok(q.answer>=0&&q.answer<q.choices.length);assert.equal(new Set(q.choices).size,q.choices.length);assert.equal(q.choices.length,q.type==='ox'?2:4);if(l.id==='hard')assert.ok(q.text.length<=130)}for(let i=0;i<21;i++){let r=selectRound(w,l.id,()=>.5);assert.equal(r.length,3);assert.deepEqual(r.map(q=>q.type),['ox','choice','choice']);let result=finishRound(w,l.id,r.map(q=>({id:q.id,choice:q.answer})));assert.equal(result.reward,l.reward);w=result.wallet}assert.equal(w.solved.length,63);assert.deepEqual(selectRound(w,l.id),[])}
});
test('demo backend inventory updates teacher listener and leaves wallet unchanged',async()=>{
 let m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};globalThis.sessionStorage=globalThis.localStorage;globalThis.window={addEventListener(){}};
 const {backend}=await import('../js/core/local.js?inventory-test');let code=await backend.createClass(),uid=await backend.join(code,'슬라임');let observed,wallet;backend.watchRooms(code,rooms=>observed=rooms[0]);backend.watchWallet(code,uid,w=>wallet=w);let snapshot=JSON.stringify(wallet);
 await backend.setItemActive(code,'bed_0',false);assert.equal(itemIsActive(observed,'bed_0'),false);await backend.setItemActive(code,'bed_0',true);assert.equal(itemIsActive(observed,'bed_0'),true);assert.equal(JSON.stringify(wallet),snapshot);await backend.patchClass(code,{phase:'closed'});await assert.rejects(backend.setItemActive(code,'bed_0',false));
});
