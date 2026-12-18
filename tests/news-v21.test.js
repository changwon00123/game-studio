import test from 'node:test';
import assert from 'node:assert/strict';
import {ROUND_QUESTIONS,ROUND_LEVELS,NEWS_SOURCES} from '../data/gameplay.js?v=2.3.1';
import {NEWS_QUESTIONS} from '../data/news-questions.js?v=2.3.1';
import {QUESTIONS} from '../data/questions.js';
import {ROUND_EXTRA} from '../data/round-questions-extra.js?v=2.3.1';
import {CHALLENGE_QUESTIONS} from '../data/challenge-questions.js?v=2.3.1';
import {initialWallet} from '../js/core/model.js';
import {selectRound,roundStatus,finishRound} from '../js/core/gameplay.js?v=2.3.1';
import {makeCoinDoors} from '../js/ui/coin-doors.js?v=2.3.1';
const correct=qs=>qs.map(q=>({id:q.id,choice:q.answer}));
test('all 162 legacy IDs retained and 27 source-linked news questions',()=>{
 const old=[...QUESTIONS.filter(q=>['easy','normal'].includes(q.level)),...ROUND_EXTRA,...CHALLENGE_QUESTIONS];
 assert.equal(old.length,162);assert.deepEqual(new Set(ROUND_QUESTIONS.filter(q=>!q.news).map(q=>q.id)),new Set(old.map(q=>q.id)));
 assert.equal(NEWS_QUESTIONS.length,27);assert.equal(new Set(NEWS_QUESTIONS.map(q=>q.id)).size,27);
 for(const d of ROUND_LEVELS){
  const rows=ROUND_QUESTIONS.filter(q=>q.level===d.id);assert.equal(rows.length,63);
  assert.equal(rows.filter(q=>q.type==='ox').length,21);assert.equal(rows.filter(q=>q.type==='choice').length,42);
  for(const news of ['sbs','mbc','expert']){
   const qs=rows.filter(q=>q.news===news);assert.equal(qs.length,3);assert.deepEqual(qs.map(q=>q.type),['ox','choice','choice']);assert.ok(qs.every(q=>q.reference&&NEWS_SOURCES[q.news].url));
  }
 }
});
test('all three news sets are mandatory and first, wrong answers can retry, no replay rewards',()=>{
 for(const {id:level,reward} of ROUND_LEVELS){
  let w=initialWallet();assert.deepEqual(roundStatus(w,level),{rounds:21,nextNews:'sbs',newsLeft:3});
  const first=selectRound(w,level,()=>0);assert.ok(first.every(q=>q.news==='sbs'));
  assert.deepEqual(selectRound(w,level,()=>.999),first);
  const second=NEWS_QUESTIONS.filter(q=>q.level===level&&q.news==='mbc');
  assert.throws(()=>finishRound(w,level,correct(second)),/뉴스/);
  const a=correct(first);a[0].choice=1-a[0].choice;const failed=finishRound(w,level,a);assert.equal(failed.reward,0);assert.deepEqual(failed.wallet.solved,[]);
  w=failed.wallet;assert.deepEqual(selectRound(w,level),first);
  w=finishRound(w,level,correct(first)).wallet;assert.throws(()=>finishRound(w,level,correct(first)),/이미/);
  assert.equal(roundStatus(w,level).nextNews,'mbc');assert.deepEqual(selectRound(w,level),second);
  w=finishRound(w,level,correct(second)).wallet;assert.equal(w.coins,350+reward*2);
  const third=NEWS_QUESTIONS.filter(q=>q.level===level&&q.news==='expert');
  assert.deepEqual(roundStatus(w,level),{rounds:19,nextNews:'expert',newsLeft:1});
  assert.deepEqual(selectRound(w,level),third);
  w=finishRound(w,level,correct(third)).wallet;assert.equal(w.coins,350+reward*3);
  assert.deepEqual(roundStatus(w,level),{rounds:18,nextNews:null,newsLeft:0});
  for(let i=0;i<18;i++){const qs=selectRound(w,level,()=>.7);assert.ok(qs.every(q=>!q.news));assert.deepEqual(qs.map(q=>q.type),['ox','choice','choice']);w=finishRound(w,level,correct(qs)).wallet}
  assert.equal(w.solved.length,63);assert.equal(new Set(w.solved).size,63);assert.equal(roundStatus(w,level).rounds,0);assert.deepEqual(selectRound(w,level),[]);
 }
});
test('existing wallet retains solved IDs, points and ownership and starts with new news',()=>{
 let w=initialWallet();
 const old=ROUND_QUESTIONS.filter(q=>!q.news&&q.level==='easy');
 w={...w,coins:999,owned:[...w.owned,'sofa_0'],solved:old.slice(0,9).map(q=>q.id),attempts:12};
 const saved=structuredClone(w);const news=selectRound(w,'easy');
 assert.ok(news.every(q=>q.news==='sbs'));let r=finishRound(w,'easy',correct(news));
 assert.deepEqual(w,saved);assert.equal(r.wallet.coins,1149);assert.deepEqual(r.wallet.owned,saved.owned);
 assert.deepEqual(r.wallet.solved.slice(0,9),saved.solved);
 r=finishRound(r.wallet,'easy',correct(selectRound(r.wallet,'easy')));
 const next=selectRound(r.wallet,'easy');assert.equal(next.length,3);assert.ok(next.every(q=>!r.wallet.solved.includes(q.id)));
});
test('three-level maximum of 189 solved IDs is within existing 200-ID Firestore rule',()=>{
 let w=initialWallet();
 for(const d of ROUND_LEVELS)for(let i=0;i<21;i++)w=finishRound(w,d.id,correct(selectRound(w,d.id))).wallet;
 assert.equal(w.solved.length,189);assert.equal(w.coins,350+21*ROUND_LEVELS.reduce((s,d)=>s+d.reward,0));assert.equal(w.attempts,189);
});
test('v2.0 residents who finished both news sets receive only the new third set first',()=>{
 for(const {id:level,reward} of ROUND_LEVELS){
  const prior=ROUND_QUESTIONS.filter(q=>q.level===level&&(q.news==='sbs'||q.news==='mbc'));
  assert.deepEqual(prior.map(q=>q.id),['sbs','mbc'].flatMap(n=>[1,2,3].map(i=>'news-v20-'+level+'-'+n+'-'+i)));
  const w={...initialWallet(),coins:1234,solved:prior.map(q=>q.id)};
  const qs=selectRound(w,level);
  assert.ok(qs.every(q=>q.news==='expert'&&q.id.startsWith('news-v21-')));
  assert.throws(()=>finishRound(w,level,correct(prior.slice(0,3))),/이미/);
  const result=finishRound(w,level,correct(qs));
  assert.equal(result.wallet.coins,1234+reward);
  assert.deepEqual(result.wallet.solved.slice(0,6),w.solved);
  assert.equal(roundStatus(result.wallet,level).newsLeft,0);
 }
});
// Minimal DOM harness for rendered structure, input mapping and interaction.
class Node {
 constructor(tag='div'){this.tagName=tag;this.children=[];this.className='';this.textContent='';this.style={setProperty(){}};this.attributes={};this.disabled=false;this.handlers={};this.classList={add:(...xs)=>this.className+=' '+xs.join(' ')}}
 append(...x){this.children.push(...x)}
 setAttribute(k,v){this.attributes[k]=v}
 addEventListener(k,v){this.handlers[k]=v}
 querySelectorAll(selector){let all=[];for(const x of this.children){if(selector==='button'?x.tagName==='button':x.className.split(' ').includes(selector.slice(1)))all.push(x);all.push(...x.querySelectorAll(selector))}return all}
 click(){if(!this.disabled)return this.handlers.click?.({currentTarget:this})}
}
test('student UI: news label, fixed O then X, four shuffled choices and graded round',async()=>{
 const root=new Node();globalThis.document={createElement:tag=>new Node(tag)};
 let wallet=initialWallet(),result,doors;const render=()=>{root.children=[];doors.render(root)};
 doors=makeCoinDoors({getWallet:()=>wallet,finish:async(level,answers)=>{result=finishRound(wallet,level,answers);wallet=result.wallet;return result},onRoom(){},onChange:render});
 render();assert.deepEqual(root.querySelectorAll('.door-news').map(x=>x.textContent),['뉴스 1/3','뉴스 1/3','뉴스 1/3']);root.querySelectorAll('.coin-door')[0].click();await new Promise(r=>setTimeout(r,510));
 assert.equal(root.querySelectorAll('.news-quiz-label')[0].textContent,'뉴스 퀴즈 · SBS · 모두의 AI');
 const ox=root.querySelectorAll('.ox-button');assert.deepEqual(ox.map(x=>x.attributes['aria-label']),['O 맞아요','X 아니에요']);ox[0].click();
 assert.ok(root.querySelectorAll('.ox-button').every(x=>x.disabled));
 const button=text=>root.querySelectorAll('button').find(b=>b.textContent===text);
 button('다음 문제 ›').click();let opts=root.querySelectorAll('.choice');assert.equal(opts.length,4);
 opts.find(b=>b.textContent==='서울 → 부산').click();button('다음 문제 ›').click();
 opts=root.querySelectorAll('.choice');assert.equal(opts.length,4);opts.find(b=>b.textContent==='도서관').click();await button('보상 확인').click();
 assert.equal(result.count,2);assert.equal(result.reward,0);
 assert.equal(root.querySelectorAll('.round-score')[0].textContent,'2 / 3');
 delete globalThis.document;
});
