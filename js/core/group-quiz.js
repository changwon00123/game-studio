import {assert} from './model.js?v=2.3.1';
import {GROUP_QUESTIONS,GROUP_EFFECTS,GROUP_REWARD} from '../../data/group-quiz.js?v=2.3.1';
export const GROUP_DURATION=30000;
export const groupQuestion=id=>GROUP_QUESTIONS.find(q=>q.id===id);
export const groupEffect=id=>GROUP_EFFECTS.find(i=>i.id===id);
export const groupBusy=q=>['open','counting','paying'].includes(q?.status);
export const groupRemaining=(q,now=Date.now())=>{const s=typeof q?.startedAt==='number'?q.startedAt:q?.startedAt?.toMillis?.();return Number.isFinite(s)?Math.max(0,s+GROUP_DURATION-now):0};
export function createGroupQuiz(meta,id,questionId,prize,startedAt){
 const question=groupQuestion(questionId);
 assert(meta?.phase==='play'&&!groupBusy(meta.groupQuiz),'다른 도전이나 축제가 진행 중이에요.');
 assert(meta.nextNumber>1,'주민이 입장한 후 시작해 주세요.');
 assert(question&&groupEffect(prize),'없는 문제 또는 오라예요.');
 return {id,questionId,text:question.text,prize,status:'open',startedAt,eligible:meta.nextNumber-1};
}
export const groupEligible=(q,room)=>!!room&&Number.isInteger(room.number)&&room.number>=1&&room.number<=q?.eligible;
export function requireGroupVote(meta,id,room,choice,now=Date.now()){
 const q=meta?.groupQuiz;
 assert(meta?.phase==='play'&&q?.id===id&&q.status==='open'&&groupRemaining(q,now)>0,'단체 퀴즈 시간이 끝났어요.');
 assert(groupEligible(q,room),'다음 단체 퀴즈부터 참여할 수 있어요.');
 assert(choice==='O'||choice==='X','O 또는 X를 선택해 주세요.');
}
export function groupCounts(votes=[]){
 let o=0,x=0;for(const v of votes){if(v?.choice==='O')o++;if(v?.choice==='X')x++}
 return {o,x,participated:o+x};
}
export function decideGroupQuiz(q,votes,now=Date.now()){
 assert(['open','counting'].includes(q?.status)&&groupRemaining(q,now)===0,'아직 단체 퀴즈 시간이 남았어요.');
 const question=groupQuestion(q.questionId);assert(question,'문제를 찾을 수 없어요.');
 const counts=groupCounts(votes);assert(counts.participated<=q.eligible,'잘못된 참여 인원이에요.');
 const required=Math.ceil(q.eligible/2),majority=counts.o===counts.x?'':counts.o>counts.x?'O':'X';
 const reason=counts.participated<required?'quorum':!majority?'tie':majority!==question.answer?'wrong':'correct';
 return {...q,...counts,required,majority,correct:question.answer,explanation:question.explanation,success:reason==='correct',reason,status:reason==='correct'?'paying':'result'};
}
export function rewardGroup(wallet,q){
 assert(q?.success&&q.status==='paying'&&groupEffect(q.prize),'보상 대상이 아니에요.');
 assert(wallet,'주민 포인트 정보를 찾을 수 없어요.');
 return {...wallet,coins:wallet.coins+GROUP_REWARD,owned:wallet.owned.includes(q.prize)?wallet.owned:[...wallet.owned,q.prize],updatedAt:Date.now()};
}
