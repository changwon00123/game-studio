import test from 'node:test';import assert from 'node:assert/strict';
import {votingDeadline,voteRemaining,requireVoting,festivalTally,galleryRoom} from '../js/core/voting.js';
import {initialRoom} from '../js/core/model.js';
const store=()=>{const m=new Map;return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v))}};
const profile=(shared,identity)=>({getItem:k=>k==='malang-v1-demo'?shared.getItem(k):identity.getItem(k),setItem:(k,v)=>k==='malang-v1-demo'?shared.setItem(k,v):identity.setItem(k,v)});
const withProfile=(backend,storage)=>new Proxy(backend,{get(target,key){const fn=target[key];return (...args)=>{globalThis.localStorage=storage;return fn.apply(target,args)}}});
test('one minute window, Timestamp conversion and exact expiry',()=>{let m={phase:'vote',voteStartedAt:{toMillis:()=>1000}};assert.equal(votingDeadline(m),61000);assert.equal(voteRemaining(m,60999),1);requireVoting(m,60999);assert.throws(()=>requireVoting(m,61000));assert.throws(()=>requireVoting({phase:'closed',voteStartedAt:1000},2000))});
test('all frozen candidates count, even without manual submission; names omitted in gallery',()=>{let rooms=[initialRoom('a','A',1),initialRoom('b','B',2),initialRoom('c','C',3)],gallery=rooms.slice(0,2).map(galleryRoom);assert.equal(gallery[0].name,undefined);assert.equal(gallery[0].uid,undefined);assert.deepEqual(festivalTally(rooms,gallery,[{target:2},{target:3}]).map(r=>[r.number,r.count]),[[2,1],[1,0]])});
test('direct start, all rooms, no self or duplicate vote, expiry, frozen edit, results',async()=>{globalThis.localStorage=store();globalThis.sessionStorage=store();globalThis.window={addEventListener(){}};const shared=store(),sa=profile(shared,store()),sb=profile(shared,store());globalThis.localStorage=sa;const A=withProfile((await import('../js/core/local.js?test14a')).backend,sa);globalThis.localStorage=sb;globalThis.sessionStorage=store();const B=withProfile((await import('../js/core/local.js?test14b')).backend,sb);const c=await A.createClass();await A.join(c,'A');await assert.rejects(A.startVote(c));await B.join(c,'B');let g;A.watchGallery(c,x=>g=x);const real=Date.now;let now=real();Date.now=()=>now;try{await A.startVote(c);assert.equal(g.length,2);assert.equal((await A.getClass(c)).phase,'vote');await assert.rejects(A.edit(c,{type:'remove',key:'starter1'}));await assert.rejects(A.vote(c,1));await assert.rejects(A.closeVote(c));await A.vote(c,2);await assert.rejects(A.vote(c,2));now+=60000;await assert.rejects(B.vote(c,1));await A.closeVote(c);await A.publish(c);assert.deepEqual((await A.getClass(c)).results.map(r=>[r.number,r.count]),[[2,1],[1,0]])}finally{Date.now=real}});

test('multi-choice ballot validation, legacy record compatibility and tied ranks',async()=>{
 const {validateTargets,voteTargets,voteLimit,rankedResults,rankLabel}=await import('../js/core/voting.js');
 const rooms=Array.from({length:5},(_,i)=>initialRoom('u'+i,'집'+(i+1),i+1)),gallery=rooms.map(galleryRoom);
 assert.equal(voteLimit(gallery,1),3);assert.equal(voteLimit(gallery.slice(0,2),1),1);
 assert.deepEqual(validateTargets([2,3,4],1,gallery),[2,3,4]);
 for(const bad of [[],[2,3,4,5],[2,2],[1,2],[6],['2'],[2.5]])assert.throws(()=>validateTargets(bad,1,gallery));
 assert.deepEqual(voteTargets({target:2}),[2]);assert.deepEqual(voteTargets({targets:[2,3,4]}),[2,3,4]);
 const rows=rankedResults(festivalTally(rooms,gallery,[{targets:[2,3,4]},{targets:[2,3,5]},{target:4}]));
 assert.deepEqual(rows.map(r=>[r.number,r.count,r.rank]),[[2,2,1],[3,2,1],[4,2,1],[5,1,4],[1,0,5]]);
 assert.equal(rankLabel(rows[0],true),'공동 1위');assert.equal(rankLabel(rows[3],true),'4위');assert.equal(rankLabel(rows[0],false),'—');
});
test('five residents, three distinct houses per ballot, max limit, persistence, complete results',async()=>{
 globalThis.window={addEventListener(){}};globalThis.sessionStorage=store();
 const shared=store(),players=[];
 for(let i=0;i<5;i++){let s=profile(shared,store());globalThis.localStorage=s;globalThis.sessionStorage=store();const b=withProfile((await import('../js/core/local.js?vote22-'+i)).backend,s);players.push(b)}
 const [A,B,C,D,E]=players,c=await A.createClass();const ids=[];for(let i=0;i<5;i++)ids.push(await players[i].join(c,'주민'+i));
 const real=Date.now;let now=real();Date.now=()=>now;
 try{
  await A.startVote(c);for(const bad of [[],[2,3,4,5],[2,2],[1,2,3],[2,3,9]])await assert.rejects(A.vote(c,bad));
  await A.vote(c,[2,3,4]);let saved;A.watchVote(c,ids[0],v=>saved=v);assert.deepEqual(saved,{targets:[2,3,4]});
  await assert.rejects(A.vote(c,[5]));await B.vote(c,[1,3,4]);await C.vote(c,[1,2,4]);await D.vote(c,[1,2,3]);await E.vote(c,[1]);
  now+=60000;await assert.rejects(A.vote(c,[5]));await A.closeVote(c);await A.publish(c);
  const {rankedResults}=await import('../js/core/voting.js');const rows=rankedResults((await A.getClass(c)).results);
  assert.deepEqual(rows.map(r=>[r.number,r.count,r.rank]),[[1,4,1],[2,3,2],[3,3,2],[4,3,2],[5,0,5]]);
  assert.equal(rows.reduce((n,r)=>n+r.count,0),13);
 }finally{Date.now=real}
});
