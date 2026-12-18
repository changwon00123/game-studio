import {assert,tally} from './model.js?v=2.3.1';
export const VOTE_DURATION=60_000;
export const MAX_VOTES=3;
export const voteTargets=vote=>Array.isArray(vote?.targets)?vote.targets:Number.isInteger(vote?.target)?[vote.target]:[];
export const voteLimit=(gallery,own)=>Math.min(MAX_VOTES,gallery.filter(r=>r.number!==own).length);
export function validateTargets(input,own,gallery){
 const targets=Array.isArray(input)?input.slice():[input]; // compatibility for old local API callers
 assert(targets.length>=1&&targets.length<=MAX_VOTES,'집을 1~3개 선택해 주세요.');
 assert(new Set(targets).size===targets.length,'같은 집에는 한 표만 투표할 수 있어요.');
 assert(Number.isInteger(own)&&targets.every(n=>Number.isInteger(n)&&n!==own&&gallery.some(g=>g.number===n)),'투표할 수 없는 작품이에요.');
 return targets;
}
// A ballot's order does not affect its weight. Shared places use competition ranking (1, 1, 3).
export function rankedResults(results=[]){
 const rows=results.slice().sort((a,b)=>b.count-a.count||a.number-b.number);
 let rank=0;
 return rows.map((r,i)=>{if(i===0||r.count!==rows[i-1].count)rank=i+1;return {...r,rank,tied:rows.filter(x=>x.count===r.count).length>1}});
}
export const rankLabel=(r,hasVotes)=>hasVotes?(r.tied?'공동 ':'')+r.rank+'위':'—';

export function votingDeadline(meta){const start=meta?.voteStartedAt;const ms=typeof start==='number'?start:start?.toMillis?.();return Number.isFinite(ms)?ms+VOTE_DURATION:0}
export const voteRemaining=(meta,now=Date.now())=>Math.max(0,votingDeadline(meta)-now);
export function requireVoting(meta,now=Date.now()){assert(meta?.phase==='vote'&&voteRemaining(meta,now)>0,'투표 시간이 끝났어요.')}
export function galleryRoom(r){const {number,theme,skin,hat,wear,effect,furniture}=r;return {number,theme,skin,hat,wear,effect,furniture,title:r.title||`${number}번 집`,intro:r.intro||''}}
export function festivalTally(rooms,gallery,votes){const candidates=new Map(gallery.map(g=>[g.number,g]));return tally(rooms.filter(r=>candidates.has(r.number)).map(r=>({...r,submitted:true,title:candidates.get(r.number).title})),votes.flatMap(v=>[...new Set(voteTargets(v))].filter(n=>Number.isInteger(n)).slice(0,MAX_VOTES).map(target=>({target}))))}
