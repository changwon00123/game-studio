import {createGroupQuiz,requireGroupVote,groupBusy,groupRemaining,decideGroupQuiz,groupEligible,rewardGroup} from './group-quiz.js?v=2.3.1';
import {galleryRoom,festivalTally,requireVoting,voteRemaining,validateTargets} from './voting.js?v=2.3.1';
import {drawCard,finishRound,applyItem,setItemActive} from './gameplay.js?v=2.3.1';
// Demonstration only. Same browser / same origin; student identity persists across tabs.
import {initialClass,initialRoom,initialWallet,makeCode,assert,purchase,answer,editRoom,tally} from './model.js?v=2.3.1';
const key='malang-v1-demo';let listeners=new Set();
const read=()=>JSON.parse(localStorage.getItem(key)||'{}');
const write=data=>{localStorage.setItem(key,JSON.stringify(data));for(const fn of listeners)fn()};
window.addEventListener('storage',e=>{if(e.key===key)for(const fn of listeners)fn()});
const watch=(get,fn)=>{let last;const run=()=>{const value=get(read()),json=JSON.stringify(value);if(json!==last){last=json;fn(value)}};listeners.add(run);run();return()=>listeners.delete(run)};
let uid=localStorage.getItem('malang-demo-uid')||sessionStorage.getItem('malang-demo-uid');
if(uid)localStorage.setItem('malang-demo-uid',uid);
function ensureUid(create=true){
 uid=localStorage.getItem('malang-demo-uid')||uid;
 if(!uid&&create){uid=crypto.randomUUID();localStorage.setItem('malang-demo-uid',uid)}
 return uid||null
}
let teacher='demo-teacher';
function update(code,fn){const all=read(),c=all[code];assert(c,'마을을 찾을 수 없어요.');const result=fn(c);write(all);return result}
const room=(c,u=uid)=>{assert(c.rooms[u],'주민 등록이 필요해요.');return c.rooms[u]};
const playing=c=>assert(c.meta.phase==='play','꾸미기 시간이 끝났어요.');
export const backend={
 async studentAuth(create=true){return ensureUid(create)},async getRoom(c,id=ensureUid(false)){return read()[c]?.rooms[id]??null},async teacherAuth(){return teacher},async logout(){},
 async createClass(){const all=read();let code;do{code=makeCode()}while(all[code]);all[code]={meta:initialClass(teacher,code),rooms:{},wallets:{},votes:{},gallery:{}};write(all);return code},
 async getClass(code){return read()[code]?.meta??null},
 async join(code,name){ensureUid();return update(code,c=>{if(c.rooms[uid])return uid;playing(c);assert(c.meta.nextNumber<=100,'마을이 가득 찼어요.');c.rooms[uid]=initialRoom(uid,name,c.meta.nextNumber++);c.wallets[uid]=initialWallet();return uid})},
 watchClass:(c,f)=>watch(a=>a[c]?.meta??null,f),watchRoom:(c,u,f)=>watch(a=>a[c]?.rooms[u]??null,f),watchWallet:(c,u,f)=>watch(a=>a[c]?.wallets[u]??null,f),watchRooms:(c,f)=>watch(a=>Object.values(a[c]?.rooms??{}),f),watchGallery:(c,f)=>watch(a=>Object.values(a[c]?.gallery??{}),f),watchVote:(c,u,f)=>watch(a=>a[c]?.votes[u]??null,f),
 async edit(code,action){return update(code,c=>{playing(c);c.rooms[uid]=editRoom(room(c),c.wallets[uid],action)})},
 async draw(code,type,tier){return update(code,c=>{playing(c);const result=drawCard(room(c),c.wallets[uid],type,tier,Math.random(),crypto.randomUUID());c.rooms[uid]=result.room;c.wallets[uid]=result.wallet;return result})},
 async apply(code,id){return update(code,c=>{playing(c);return c.rooms[uid]=applyItem(room(c),c.wallets[uid],id,crypto.randomUUID())})},
 async setItemActive(code,id,active){return update(code,c=>{playing(c);return c.rooms[uid]=setItemActive(room(c),c.wallets[uid],id,active,crypto.randomUUID())})},
 async round(code,level,answers){return update(code,c=>{playing(c);const result=finishRound(c.wallets[uid],level,answers,c.meta.bonusUntil>Date.now());c.wallets[uid]=result.wallet;return result})},
 async buy(code,id){return update(code,c=>{playing(c);c.wallets[uid]=purchase(c.wallets[uid],id)})},
 async answer(code,id,choice){return update(code,c=>{playing(c);let r=answer(c.wallets[uid],id,choice,c.meta.bonusUntil>Date.now());c.wallets[uid]=r.wallet;return r})},
 async submit(code,title,intro){return update(code,c=>{assert(c.meta.phase==='exhibit','출품 시간이 아니에요.');Object.assign(room(c),{submitted:true,title,intro,updatedAt:Date.now()})})},
 watchGroupVotes:(c,id,fn)=>watch(a=>Object.values(a[c]?.groupVotes?.[id]??{}),fn),
 watchGroupChoice:(c,id,user,fn)=>watch(a=>a[c]?.groupVotes?.[id]?.[user]??null,fn),
 async startGroupQuiz(c,questionId,prize){return update(c,a=>{const id=crypto.randomUUID();a.meta.groupQuiz=createGroupQuiz(a.meta,id,questionId,prize,Date.now());(a.groupVotes??={})[id]={};return id})},
 async castGroupVote(c,id,choice){return update(c,a=>{requireGroupVote(a.meta,id,room(a),choice);a.groupVotes[id][uid]={choice};return {choice}})},
 async finishGroupQuiz(c,id){return update(c,a=>{let q=a.meta.groupQuiz;if(q?.id!==id||q.status==='result')return q;if(q.status==='open')q=decideGroupQuiz(q,Object.values(a.groupVotes?.[id]??{}));if(q.status==='paying'){const claims=(a.groupClaims??={})[id]??={};for(const r of Object.values(a.rooms).filter(r=>groupEligible(q,r))){if(!claims[r.uid]){a.wallets[r.uid]=rewardGroup(a.wallets[r.uid],q);claims[r.uid]=true}}q={...q,status:'result'}}a.meta.groupQuiz=q;return q})},
 async vote(code,input){return update(code,c=>{requireVoting(c.meta);assert(!c.votes[uid],'이미 투표했어요.');const targets=validateTargets(input,room(c).number,Object.values(c.gallery));c.votes[uid]={targets}})},
 async patchClass(code,patch){return update(code,c=>Object.assign(c.meta,patch))},
 async startVote(code){return update(code,c=>{assert(['play','exhibit'].includes(c.meta.phase)&&!groupBusy(c.meta.groupQuiz),'단체 퀴즈 또는 투표가 진행 중이에요.');const rooms=Object.values(c.rooms);assert(rooms.length>=2,'두 명 이상 입장해야 투표할 수 있어요.');c.gallery=Object.fromEntries(rooms.map(r=>[r.number,galleryRoom(r)]));Object.assign(c.meta,{phase:'vote',voteStartedAt:Date.now(),deadline:0,bonusUntil:0,message:'마음에 드는 집 최대 3곳에 투표해 주세요!',messageId:Date.now()})})},
 async closeVote(code){return update(code,c=>{if(c.meta.phase!=='vote')return;assert(voteRemaining(c.meta)===0,'아직 투표 시간이 남았어요.');Object.assign(c.meta,{phase:'closed',deadline:0})})},
 async publish(code){return update(code,c=>{assert(c.meta.phase==='closed','투표를 마감하세요.');c.meta.results=festivalTally(Object.values(c.rooms),Object.values(c.gallery),Object.values(c.votes));c.meta.phase='results'})},
 async grant(code,u,amount){return update(code,c=>{const w=c.wallets[u];assert(w,'주민이 없어요.');w.coins+=amount;w.updatedAt=Date.now()})}
};
export {galleryRoom};
