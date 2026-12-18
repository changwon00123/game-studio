import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {voteRemaining,voteTargets,voteLimit,rankedResults,rankLabel} from '../js/core/voting.js';
import {initialRoom} from '../js/core/model.js';

class Node {
 constructor(tag,cls='',text=''){this.tagName=tag;this.className=cls;this.text=text;this.children=[];this.dataset={};this.attributes={};this.style={setProperty(){}};this.disabled=false;this.classList={toggle:(name,on)=>{const names=new Set(this.className.split(' ').filter(Boolean));on?names.add(name):names.delete(name);this.className=[...names].join(' ')}}}
 get textContent(){return this.text+this.children.map(n=>n.textContent).join('')}
 set textContent(v){this.text=String(v);this.children=[]}
 append(...items){this.children.push(...items)}
 replaceChildren(...items){this.text='';this.children=items}
 setAttribute(k,v){this.attributes[k]=String(v)}
 querySelectorAll(selector){const match=n=>selector[0]==='#'?n.id===selector.slice(1):selector[0]==='.'?n.className.split(' ').includes(selector.slice(1)):n.tagName===selector;return this.children.flatMap(n=>[...(match(n)?[n]:[]),...n.querySelectorAll(selector)])}
 querySelector(s){return this.querySelectorAll(s)[0]||null}
 click(){if(!this.disabled)return this.action?.({currentTarget:this})}
}
const el=(tag,cls,text)=>new Node(tag,cls,text??'');
const button=(text,action,cls)=>Object.assign(el('button',cls,text),{action});
const thumbnail=()=>el('canvas','thumb');
const makeRooms=()=>Array.from({length:10},(_,i)=>initialRoom('id'+i,'말랑이'+(i+1),i+1));
const sources={
 student:readFileSync(new URL('../js/student.js',import.meta.url),'utf8'),
 admin:readFileSync(new URL('../js/admin.js',import.meta.url),'utf8')
};
test('student view: 3 selections, self/limit guard, toggle before submit, receipt and legacy ballot',async()=>{
 const root=el('main'),gallery=makeRooms(),room=gallery[0],meta={phase:'vote',voteStartedAt:Date.now()};
 let submitted;const backend={vote:async(c,ts)=>{submitted=ts.slice()}};
 const context=vm.createContext({el,button,thumbnail,backend,room,meta,shuffled:gallery,myVote:null,voteChoices:[],votePending:false,voteLoaded:true,code:'TEST123',voteRemaining,voteTargets,voteLimit,queueMicrotask,$:s=>root.querySelector(s),document:{querySelectorAll:s=>root.querySelectorAll(s)},error:e=>{throw e}});
 vm.runInContext(sources.student.slice(sources.student.indexOf('function ballot(){'),sources.student.indexOf('await start();')),context);
 context.render=()=>{root.replaceChildren(context.ballot());context.syncBallotSelection()};
 context.render();const homes=root.querySelectorAll('.vote-number');
 assert.equal(homes.length,10);assert.ok(homes[0].disabled);
 for(const b of homes.slice(1,4))b.click();
 assert.ok(homes[4].disabled);assert.equal(root.querySelector('#ballotMeter').textContent,'✓✓✓3 / 3 선택');
 homes[3].click();assert.equal(homes[4].disabled,false);homes[4].click();
 assert.equal(root.querySelector('#ballotSend').textContent,'선택한 3곳에 투표하기');
 await root.querySelector('#ballotSend').click();assert.deepEqual(submitted,[2,3,5]);assert.equal(root.querySelectorAll('.ballot-done-card').length,3);
 context.myVote={target:4};context.render();assert.equal(root.querySelectorAll('.ballot-done-card').length,1);assert.match(root.querySelector('#ballotNote').textContent,/4번/);
});
test('teacher result view: all ten rankings order, ties, zero counts, frozen rooms, next and back',()=>{
 const root=el('section'),gallery=makeRooms(),results=gallery.map((r,i)=>({...r,title:r.number+'번 집',count:[0,7,7,4,3,2,1,0,0,0][i]}));
 let animated,stops=0;const context=vm.createContext({el,button,thumbnail,meta:{results},gallery,rankedResults,rankLabel,resultFocus:null,$:()=>null,runRoom:(canvas,getRoom)=>{animated=getRoom();return()=>{stops++}},stop:()=>{}});
 vm.runInContext(sources.admin.slice(sources.admin.indexOf('function drawRanking(p){'),sources.admin.indexOf("document.addEventListener('keydown'")),context);
 context.drawFestival=()=>{context.stop();root.replaceChildren();context.drawRanking(root)};context.drawFestival();
 const cards=root.querySelectorAll('.rank-card');assert.equal(cards.length,10);
 assert.match(cards[0].textContent,/공동 1위7표말랑이2/);assert.match(cards[1].textContent,/공동 1위7표말랑이3/);assert.match(cards[2].textContent,/3위4표/);
 cards[0].click();assert.equal(animated.number,2);assert.ok(root.querySelector('.ranking-room'));
 root.querySelectorAll('button').find(b=>b.textContent==='다음 순위 ▶').click();assert.equal(animated.number,3);assert.equal(stops,1);
 root.querySelectorAll('button').find(b=>b.textContent==='순위표로 돌아가기').click();assert.equal(root.querySelectorAll('.rank-card').length,10);assert.equal(stops,2);
});
