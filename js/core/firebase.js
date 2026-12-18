import {createGroupQuiz,requireGroupVote,groupBusy,groupRemaining,decideGroupQuiz,groupEligible,rewardGroup} from './group-quiz.js?v=2.3.1';
import {galleryRoom,festivalTally,requireVoting,voteRemaining,validateTargets,MAX_VOTES} from './voting.js?v=2.3.1';
import {drawCard,finishRound,applyItem,setItemActive} from './gameplay.js?v=2.3.1';
import {firebaseConfig} from '../config.js?v=2.3.1';
import {initialClass,initialRoom,initialWallet,makeCode,assert,purchase,answer,editRoom,tally} from './model.js?v=2.3.1';
const CDN='https://www.gstatic.com/firebasejs/12.11.0/';
const [{initializeApp},a,f]=await Promise.all([import(CDN+'firebase-app.js'),import(CDN+'firebase-auth.js'),import(CDN+'firebase-firestore.js')]);
const teacher=new URL(import.meta.url).searchParams.get('role')==='teacher';
// The default app keeps the existing student UID, including a v1.8 session
// that is still available during migration. The separate teacher app cannot
// replace the student's anonymous login, even in the same browser.
const app=teacher?initializeApp(firebaseConfig,'malang-teacher'):initializeApp(firebaseConfig);
const auth=a.getAuth(app),db=f.getFirestore(app);
await auth.authStateReady();
await a.setPersistence(auth,teacher?a.browserSessionPersistence:a.browserLocalPersistence);
const u=()=>{assert(auth.currentUser,'먼저 로그인해 주세요.');return auth.currentUser.uid};
const cRef=c=>f.doc(db,'villages',c),rRef=(c,id=u())=>f.doc(db,'villages',c,'rooms',id),wRef=(c,id=u())=>f.doc(db,'villages',c,'wallets',id),vRef=(c,id=u())=>f.doc(db,'villages',c,'votes',id),gRef=(c,id)=>f.doc(db,'villages',c,'gallery',String(id)),col=(c,name)=>f.collection(db,'villages',c,name);
const groupBallots=(c,id)=>f.collection(db,'villages',c,'groupQuizzes',id,'ballots');
const groupBallot=(c,id,user=u())=>f.doc(groupBallots(c,id),user);
const groupClaim=(c,id,user)=>f.doc(db,'villages',c,'groupQuizzes',id,'claims',user);
const data=s=>s.exists()?s.data({serverTimestamps:'estimate'}):null;
const docWatch=(ref,fn,err)=>f.onSnapshot(ref,s=>fn(data(s)),err||console.error);
const colWatch=(ref,fn,err)=>f.onSnapshot(ref,s=>fn(s.docs.map(d=>d.data())),err||console.error);
const tx=fn=>f.runTransaction(db,fn);const playing=c=>assert(c?.phase==='play','꾸미기 시간이 끝났어요.');
export const backend={
 async studentAuth(create=true){
  if(auth.currentUser?.isAnonymous)return u();
  if(!create)return null;
  if(auth.currentUser)await a.signOut(auth);
  await a.signInAnonymously(auth);return u()
 },
 // Read only this authenticated resident's document. Never recover by nickname
 // or create a second anonymous identity while attempting to reconnect.
 async getRoom(c,id=u()){return data(await f.getDocFromServer(rRef(c,id)))}, 
 async teacherAuth(email,password){if(!email||!password){if(auth.currentUser&&!auth.currentUser.isAnonymous)return u();throw new Error('이메일과 비밀번호를 입력하세요.')}await a.signInWithEmailAndPassword(auth,email,password);return u()},
 async logout(){await a.signOut(auth)},
 async createClass(){for(let i=0;i<4;i++){let code=makeCode();try{await tx(async t=>{let s=await t.get(cRef(code));assert(!s.exists(),'CODE_COLLISION');t.set(cRef(code),initialClass(u(),code))});return code}catch(e){if(e.message!=='CODE_COLLISION')throw e}}throw new Error('마을 코드 생성 실패')},
 async getClass(c){return data(await f.getDoc(cRef(c)))},
 async join(c,name){const id=u();return tx(async t=>{const [cs,rs]=await Promise.all([t.get(cRef(c)),t.get(rRef(c,id))]);let meta=data(cs);assert(meta,'마을을 찾을 수 없어요.');if(rs.exists())return id;playing(meta);assert(meta.nextNumber<=100,'마을이 가득 찼어요.');t.set(rRef(c,id),initialRoom(id,name,meta.nextNumber));t.set(wRef(c,id),initialWallet());t.update(cRef(c),{nextNumber:meta.nextNumber+1});return id})},
 watchClass:(c,fn,err)=>docWatch(cRef(c),fn,err),watchRoom:(c,id,fn,err)=>docWatch(rRef(c,id),fn,err),watchWallet:(c,id,fn,err)=>docWatch(wRef(c,id),fn,err),watchRooms:(c,fn,err)=>colWatch(col(c,'rooms'),fn,err),watchGallery:(c,fn,err)=>colWatch(col(c,'gallery'),fn,err),watchVote:(c,id,fn,err)=>docWatch(vRef(c,id),fn,err),
 async edit(c,action){return tx(async t=>{const [cs,rs,ws]=await Promise.all([t.get(cRef(c)),t.get(rRef(c)),t.get(wRef(c))]);playing(data(cs));t.set(rRef(c),editRoom(data(rs),data(ws),action))})},
 async draw(c,type,tier){const random=crypto.getRandomValues(new Uint32Array(1))[0]/4294967296,key=crypto.randomUUID();return tx(async t=>{const [cs,rs,ws]=await Promise.all([t.get(cRef(c)),t.get(rRef(c)),t.get(wRef(c))]);playing(data(cs));const result=drawCard(data(rs),data(ws),type,tier,random,key);t.set(rRef(c),result.room);t.set(wRef(c),result.wallet);return result})},
 async apply(c,id){const key=crypto.randomUUID();return tx(async t=>{const [cs,rs,ws]=await Promise.all([t.get(cRef(c)),t.get(rRef(c)),t.get(wRef(c))]);playing(data(cs));const result=applyItem(data(rs),data(ws),id,key);t.set(rRef(c),result);return result})},
 async setItemActive(c,id,active){const key=crypto.randomUUID();return tx(async t=>{const [cs,rs,ws]=await Promise.all([t.get(cRef(c)),t.get(rRef(c)),t.get(wRef(c))]);playing(data(cs));const result=setItemActive(data(rs),data(ws),id,active,key);t.set(rRef(c),result);return result})},
 async round(c,level,answers){return tx(async t=>{const [cs,ws]=await Promise.all([t.get(cRef(c)),t.get(wRef(c))]);let meta=data(cs);playing(meta);const result=finishRound(data(ws),level,answers,meta.bonusUntil>Date.now());t.set(wRef(c),result.wallet);return result})},
 async buy(c,id){return tx(async t=>{const [cs,ws]=await Promise.all([t.get(cRef(c)),t.get(wRef(c))]);playing(data(cs));t.set(wRef(c),purchase(data(ws),id))})},
 async answer(c,id,choice){return tx(async t=>{const [cs,ws]=await Promise.all([t.get(cRef(c)),t.get(wRef(c))]);let meta=data(cs);playing(meta);const result=answer(data(ws),id,choice,meta.bonusUntil>Date.now());t.set(wRef(c),result.wallet);return result})},
 async submit(c,title,intro){return tx(async t=>{const [cs,rs]=await Promise.all([t.get(cRef(c)),t.get(rRef(c))]);assert(data(cs)?.phase==='exhibit','출품 시간이 아니에요.');assert(!data(rs)?.submitted,'이미 출품했어요.');t.update(rRef(c),{title,intro,submitted:true,updatedAt:Date.now()})})},
 watchGroupVotes:(c,id,fn,err)=>colWatch(groupBallots(c,id),fn,err),
 watchGroupChoice:(c,id,user,fn,err)=>docWatch(groupBallot(c,id,user),fn,err),
 async startGroupQuiz(c,questionId,prize){const id=crypto.randomUUID();return tx(async t=>{const meta=data(await t.get(cRef(c)));const q=createGroupQuiz(meta,id,questionId,prize,f.serverTimestamp());t.update(cRef(c),{groupQuiz:q});return id})},
 async castGroupVote(c,id,choice){return tx(async t=>{const [cs,rs]=await Promise.all([t.get(cRef(c)),t.get(rRef(c))]);requireGroupVote(data(cs),id,data(rs),choice);t.set(groupBallot(c,id),{choice});return {choice}})},
 async finishGroupQuiz(c,id){
  // Fetch after expiry, then freeze the decision. Security rules reject late ballots.
  let q=data(await f.getDocFromServer(cRef(c)))?.groupQuiz;
  if(q?.id!==id||q.status==='result')return q;
  if(q.status==='open'){
   if(groupRemaining(q)>0)throw new Error('아직 단체 퀴즈 시간이 남았어요.');
   // First close the ballot window on the server. No late write can race the tally query.
   q=await tx(async t=>{const current=data(await t.get(cRef(c)))?.groupQuiz;if(current?.id!==id||current.status!=='open')return current;assert(groupRemaining(current)===0,'아직 단체 퀴즈 시간이 남았어요.');const next={...current,status:'counting'};t.update(cRef(c),{groupQuiz:next});return next});
  }
  if(q?.id===id&&q.status==='counting'){
   const votes=(await f.getDocsFromServer(groupBallots(c,id))).docs.map(d=>d.data());
   q=await tx(async t=>{const current=data(await t.get(cRef(c)))?.groupQuiz;if(current?.id!==id||current.status!=='counting')return current;const next=decideGroupQuiz(current,votes);t.update(cRef(c),{groupQuiz:next});return next});
  }
  if(q?.id!==id||q.status!=='paying')return q;
  // Wallet and per-round receipt are committed together; retries cannot pay twice.
  const residents=(await f.getDocsFromServer(col(c,'rooms'))).docs.map(d=>d.data()).filter(r=>groupEligible(q,r));
  assert(residents.length===q.eligible,'주민 명단을 다시 불러오는 중이에요.');
  for(const r of residents){
   await tx(async t=>{const claim=groupClaim(c,id,r.uid),wallet=wRef(c,r.uid);
    const [cs,receipt,ws]=await Promise.all([t.get(cRef(c)),t.get(claim),t.get(wallet)]);
    const current=data(cs)?.groupQuiz;if(receipt.exists())return;
    assert(current?.id===id&&current.status==='paying'&&current.success,'보상 상태를 다시 확인해 주세요.');
    t.set(wallet,rewardGroup(data(ws),current));t.set(claim,{prize:current.prize});
   });
  }
  return tx(async t=>{const current=data(await t.get(cRef(c)))?.groupQuiz;if(current?.id!==id||current.status!=='paying')return current;const next={...current,status:'result'};t.update(cRef(c),{groupQuiz:next});return next});
 },
 async vote(c,input){const requested=Array.isArray(input)?input.slice():[input];assert(requested.length>=1&&requested.length<=MAX_VOTES&&requested.every(Number.isInteger)&&new Set(requested).size===requested.length,'집을 서로 다르게 1~3개 선택해 주세요.');
  return tx(async t=>{const [cs,rs,vs,...gs]=await Promise.all([t.get(cRef(c)),t.get(rRef(c)),t.get(vRef(c)),...requested.map(n=>t.get(gRef(c,n)))]);requireVoting(data(cs));assert(!vs.exists(),'이미 투표했어요.');const targets=validateTargets(requested,data(rs)?.number,gs.filter(g=>g.exists()).map(data));t.set(vRef(c),{targets})})},
 async patchClass(c,patch){await f.updateDoc(cRef(c),patch)},
 async startVote(c){
  // Read every room in the transaction. Concurrent edits or joins force a retry, so all entries are frozen together.
  for(let attempt=0;attempt<4;attempt++){
   const refs=(await f.getDocs(col(c,'rooms'))).docs.map(d=>d.ref);
   try{return await tx(async t=>{
    const meta=data(await t.get(cRef(c)));assert(['play','exhibit'].includes(meta?.phase)&&!groupBusy(meta.groupQuiz),'단체 퀴즈 또는 투표가 진행 중이에요.');
    assert(refs.length===meta.nextNumber-1,'VOTE_JOIN_RACE');
    assert(refs.length>=2,'두 명 이상 입장해야 투표할 수 있어요.');
    const rooms=await Promise.all(refs.map(async ref=>data(await t.get(ref))));
    assert(rooms.every(Boolean),'VOTE_JOIN_RACE');
    for(const r of rooms)t.set(gRef(c,r.number),galleryRoom(r));
    t.update(cRef(c),{phase:'vote',voteStartedAt:f.serverTimestamp(),deadline:0,bonusUntil:0,message:'마음에 드는 집 최대 3곳에 투표해 주세요!',messageId:Date.now()});
   })}catch(e){if(e.message!=='VOTE_JOIN_RACE')throw e}
  }throw new Error('주민 입장 중이에요. 잠시 후 다시 시작해 주세요.');
 },
 async closeVote(c){return tx(async t=>{const meta=data(await t.get(cRef(c)));if(meta?.phase!=='vote')return;assert(voteRemaining(meta)===0,'아직 투표 시간이 남았어요.');t.update(cRef(c),{phase:'closed',deadline:0})})},
 async publish(c){const meta=await this.getClass(c);assert(meta.phase==='closed','투표를 마감하세요.');const [rooms,gallery,votes]=await Promise.all([f.getDocs(col(c,'rooms')),f.getDocs(col(c,'gallery')),f.getDocs(col(c,'votes'))]);await f.updateDoc(cRef(c),{phase:'results',results:festivalTally(rooms.docs.map(d=>d.data()),gallery.docs.map(d=>d.data()),votes.docs.map(d=>d.data()))})},
 async grant(c,id,amount){return tx(async t=>{let r=wRef(c,id),w=data(await t.get(r));assert(w,'주민이 없어요.');t.update(r,{coins:w.coins+amount,updatedAt:Date.now()})})}
};
