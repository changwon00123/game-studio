import test from 'node:test';import assert from 'node:assert/strict';
import {makeGroupQuizUI} from '../js/ui/group-quiz.js';
import {createGroupQuiz,decideGroupQuiz} from '../js/core/group-quiz.js';
const g=new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
class Node {
 constructor(tag){this.tag=tag;this.children=[];this.className='';this.text='';this.style={setProperty(k,v){this[k]=v}};this.attributes={};this.handlers={};this.disabled=false;this.classList={add:c=>{this.className+=' '+c},toggle:(c,on)=>{let a=new Set(this.className.split(' '));on?a.add(c):a.delete(c);this.className=[...a].join(' ')}}}
 get textContent(){return this.text+this.children.map(x=>x.textContent).join('')}
 set textContent(v){this.text=String(v);this.children=[]}
 append(...xs){for(const x of xs){x.parent=this;this.children.push(x)}}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this)}
 getContext(){return g}
 setAttribute(k,v){this.attributes[k]=v}
 addEventListener(k,fn){this.handlers[k]=fn}
 querySelectorAll(s){const match=x=>s[0]==='.'?x.className.split(' ').includes(s.slice(1)):x.tag===s;return this.children.flatMap(n=>[...(match(n)?[n]:[]),...n.querySelectorAll(s)])}
 querySelector(s){return this.querySelectorAll(s)[0]}
 click(){if(!this.disabled)return this.handlers.click?.({currentTarget:this})}
}
function harness(){const body=new Node('body'),app=new Node('main');body.append(app);globalThis.document={body,createElement:t=>new Node(t),getElementById:id=>id==='app'?app:null};globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};let store=new Map();globalThis.sessionStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};return {body,app}}
test('teacher full-screen quiz counts animate gauge using only teacher subscription and settles on time',async()=>{
 const {body,app}=harness();let now=Date.now(),meta={phase:'play',nextNumber:5};const q=createGroupQuiz(meta,'testA','group-23-01','effect_90',now);meta.groupQuiz=q;
 let listener,finished=0;const backend={watchGroupVotes:(c,id,cb)=>{listener=cb;cb([]);return()=>{}},finishGroupQuiz:async()=>{finished++}};
 const ui=makeGroupQuizUI({teacher:true,backend,getMeta:()=>meta,getCode:()=> 'test'});
 ui.sync();assert.ok(app.inert);assert.equal(body.querySelector('.group-clock').textContent,'30');
 listener([{choice:'O'},{choice:'X'},{choice:'X'},{choice:'X'}]);
 assert.equal(body.querySelectorAll('.group-choice-label')[0].textContent,'25% · 1표');assert.equal(body.querySelectorAll('.group-fill')[1].style.height,'75%');assert.equal(body.querySelector('.group-note').textContent,'4 / 4명 참여');
 meta.groupQuiz={...q,startedAt:now-31000};ui.sync();assert.equal(finished,1);
 meta.groupQuiz={...decideGroupQuiz(meta.groupQuiz,[{choice:'X'},{choice:'X'}],now),status:'result'};ui.sync();assert.match(body.querySelector('.group-result-title').textContent,/성공/);body.querySelectorAll('button').find(b=>b.textContent==='마을 운영으로 돌아가기').click();
 assert.equal(app.inert,false);ui.sync();assert.equal(body.querySelectorAll('.group-overlay').length,0);
});
test('student quiz: only own choice listener, choice toggling, no live tally, reward equip',async()=>{
 const {body,app}=harness();let now=Date.now(),meta={phase:'play',nextNumber:5};const q=createGroupQuiz(meta,'testB','group-23-01','effect_92',now);meta.groupQuiz=q;let listener,cast=[],equipped;
 const backend={watchGroupChoice:(c,id,user,cb)=>{listener=cb;cb(null);return()=>{}},watchGroupVotes:()=>{throw new Error('student must not read all votes')},castGroupVote:async(c,id,choice)=>{cast.push(choice);listener({choice})}};
 const ui=makeGroupQuizUI({backend,getMeta:()=>meta,getCode:()=> 'test',getUid:()=> 'player',getRoom:()=>({number:1}),onEquip:async id=>{equipped=id}});
 ui.sync();assert.equal(body.querySelectorAll('.group-choice-label')[0].textContent,'맞아요');
 await body.querySelector('.group-o').click();assert.equal(body.querySelector('.group-o').attributes['aria-pressed'],'true');
 await body.querySelector('.group-x').click();assert.deepEqual(cast,['O','X']);assert.equal(body.querySelector('.group-x').attributes['aria-pressed'],'true');assert.ok(!body.querySelector('.group-choice-label').textContent.includes('%'));
 meta.groupQuiz={...decideGroupQuiz({...q,startedAt:now-31000},[{choice:'X'},{choice:'X'}],now),status:'result'};ui.sync();assert.match(body.querySelector('.group-reward').textContent,/500P/);
 await body.querySelectorAll('button').find(b=>b.textContent==='오라 장착하기').click();assert.equal(equipped,'effect_92');assert.equal(app.inert,false);
});
