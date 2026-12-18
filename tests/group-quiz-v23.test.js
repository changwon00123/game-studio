import test from 'node:test';import assert from 'node:assert/strict';
import {GROUP_QUESTIONS,GROUP_EFFECTS,GROUP_REWARD} from '../data/group-quiz.js';
import {CARD_POOLS,ROUND_QUESTIONS} from '../data/gameplay.js';
import {initialWallet,initialRoom,purchase} from '../js/core/model.js';
import {createGroupQuiz,groupRemaining,groupCounts,groupEligible,requireGroupVote,decideGroupQuiz,rewardGroup} from '../js/core/group-quiz.js';
import {itemIsActive,setItemActive} from '../js/core/gameplay.js?v=2.3.1';
const store=()=>{const m=new Map;return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v))}};
const profile=(shared,identity)=>({getItem:k=>k==='malang-v1-demo'?shared.getItem(k):identity.getItem(k),setItem:(k,v)=>k==='malang-v1-demo'?shared.setItem(k,v):identity.setItem(k,v)});
const withProfile=(backend,storage)=>new Proxy(backend,{get(target,key){return (...args)=>{globalThis.localStorage=storage;return target[key].apply(target,args)}}});
test('40 separate OX questions, six exclusive auras cannot be purchased, normal 189 questions preserved',()=>{
 assert.equal(GROUP_QUESTIONS.length,40);assert.equal(new Set(GROUP_QUESTIONS.map(q=>q.id)).size,40);assert.ok(GROUP_QUESTIONS.every(q=>['O','X'].includes(q.answer)&&q.explanation));
 assert.equal(ROUND_QUESTIONS.length,189);assert.equal(GROUP_EFFECTS.length,6);
 const pool=Object.values(CARD_POOLS).flatMap(x=>Object.values(x)).flat();
 for(const i of GROUP_EFFECTS){assert.ok(!pool.some(x=>x.id===i.id));assert.ok(!initialWallet().owned.includes(i.id));assert.throws(()=>purchase({...initialWallet(),coins:9999},i.id),/단체/)}
});
test('30 seconds exactly, integer eligibility, minimum half participation and tie/wrong/success',()=>{
 const meta={phase:'play',nextNumber:6};
 const q=createGroupQuiz(meta,'a','group-23-01','effect_90',1000);
 assert.equal(q.eligible,5);assert.equal(groupRemaining(q,30999),1);assert.equal(groupRemaining(q,31000),0);
 assert.ok(groupEligible(q,{number:5}));assert.ok(!groupEligible(q,{number:6}));
 requireGroupVote({...meta,groupQuiz:q},'a',{number:5},'X',30999);
 assert.throws(()=>requireGroupVote({...meta,groupQuiz:q},'a',{number:5},'X',31000));
 assert.throws(()=>requireGroupVote({...meta,groupQuiz:q},'a',{number:6},'X',2000));
 const decide=xs=>decideGroupQuiz(q,xs.map(choice=>({choice})),31000);
 assert.throws(()=>decideGroupQuiz(q,[],30999));
 assert.equal(decide(['X','X']).reason,'quorum');
 assert.equal(decide(['O','O','X','X']).reason,'tie');
 assert.equal(decide(['O','O','X']).reason,'wrong');
 const good=decide(['X','X','O']);assert.equal(good.reason,'correct');assert.equal(good.status,'paying');assert.equal(good.required,3);
 let w=rewardGroup(initialWallet(),good);assert.equal(w.coins,350+GROUP_REWARD);assert.ok(w.owned.includes(q.prize));assert.equal(rewardGroup(w,good).owned.filter(i=>i===q.prize).length,1);
 const room=initialRoom('x','말랑',1),equipped=setItemActive(room,w,q.prize,true,'equip');assert.ok(itemIsActive(equipped,q.prize));assert.equal(setItemActive(equipped,w,q.prize,false,'unequip').effect,'');
});
test('classroom simulation: editable vote, teacher-only count listener, late entrant excluded, everyone eligible rewarded once, failure no reward',async()=>{
 globalThis.window={addEventListener(){}};globalThis.sessionStorage=store();
 const shared=store(),players=[];
 for(let i=0;i<6;i++){const s=profile(shared,store());globalThis.localStorage=s;globalThis.sessionStorage=store();players.push(withProfile((await import('../js/core/local.js?group23-'+i)).backend,s))}
 const [A,B,C,D,E,F]=players,c=await A.createClass(),ids=[];
 for(let i=0;i<5;i++)ids.push(await players[i].join(c,'말랑이'+i));
 const real=Date.now;let now=real();Date.now=()=>now;
 try{
  const id=await A.startGroupQuiz(c,'group-23-01','effect_91');await assert.rejects(A.startGroupQuiz(c,'group-23-02','effect_90'));await assert.rejects(A.startVote(c));await assert.rejects(A.finishGroupQuiz(c,id));
  ids.push(await F.join(c,'늦은 주민'));await assert.rejects(F.castGroupVote(c,id,'X'));
  let votes;A.watchGroupVotes(c,id,v=>votes=v);let own;B.watchGroupChoice(c,id,ids[1],v=>own=v);
  await A.castGroupVote(c,id,'O');await B.castGroupVote(c,id,'O');await B.castGroupVote(c,id,'X');await C.castGroupVote(c,id,'X');await D.castGroupVote(c,id,'X');
  assert.deepEqual(own,{choice:'X'});A.watchGroupVotes(c,id,v=>votes=v);assert.deepEqual(groupCounts(votes),{o:1,x:3,participated:4});
  now+=30000;await assert.rejects(E.castGroupVote(c,id,'X'));const result=await A.finishGroupQuiz(c,id);assert.equal(result.status,'result');assert.ok(result.success);
  const read=()=>JSON.parse(shared.getItem('malang-v1-demo'))[c];const first=structuredClone(read().wallets);
  for(const i of ids.slice(0,5)){assert.equal(first[i].coins,850);assert.ok(first[i].owned.includes('effect_91'))}assert.equal(first[ids[5]].coins,350);
  await A.finishGroupQuiz(c,id);assert.deepEqual(read().wallets,first);
  const second=await A.startGroupQuiz(c,'group-23-02','effect_92');await A.castGroupVote(c,second,'X');await B.castGroupVote(c,second,'X');await C.castGroupVote(c,second,'X');now+=30000;assert.equal((await A.finishGroupQuiz(c,second)).reason,'wrong');assert.deepEqual(read().wallets,first);
  const third=await A.startGroupQuiz(c,'group-23-01','effect_91');for(const b of [A,B,C])await b.castGroupVote(c,third,'X');now+=30000;await A.finishGroupQuiz(c,third);
  for(const i of ids.slice(0,5)){assert.equal(read().wallets[i].coins,1350);assert.equal(read().wallets[i].owned.filter(x=>x==='effect_91').length,1)}
  assert.equal(read().wallets[ids[5]].coins,850);
  await A.startVote(c);assert.equal((await A.getClass(c)).phase,'vote');
 }finally{Date.now=real}
});
