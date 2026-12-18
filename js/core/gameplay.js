import {CARD_TIERS,CARD_POOLS,ROUND_LEVELS,ROUND_QUESTIONS,NEWS_ORDER} from '../../data/gameplay.js?v=2.3.1';
import {BY_ID,isFurniture} from '../../data/items.js?v=2.3.1';
import {assert,editRoom} from './model.js?v=2.3.1';
export const availableCards=(wallet,type,tier)=>(CARD_POOLS[type]?.[tier]||[]).filter(i=>!wallet.owned.includes(i.id));
export function freeSpot(room,id){if(room.furniture.length>=32)return null;const rug=BY_ID[id]?.art==='rug';const used=room.furniture.filter(f=>(BY_ID[f.id]?.art==='rug')===rug);let best=null,bestScore=-Infinity;for(const y of [2,1,3,0,4])for(const x of [3,4,2,5,1,6,0,7]){if(used.some(f=>f.x===x&&f.y===y))continue;const score=used.length?Math.min(...used.map(f=>Math.hypot((x-f.x)*1.4,y-f.y))):0;if(score>bestScore){best={x,y};bestScore=score}}return best}
export function applyItem(room,wallet,id,key){const item=BY_ID[id];assert(item&&wallet.owned.includes(id),'보유하지 않은 아이템이에요.');if(!isFurniture(id))return editRoom(room,wallet,{type:'equip',id,category:item.category});if(room.furniture.some(f=>f.id===id))return room;let spot=freeSpot(room,id);assert(spot,'방이 가득 찼어요. 물건을 먼저 회수해 주세요.');return editRoom(room,wallet,{type:'place',id,key,...spot})}
// Explicit desired state makes repeated requests idempotent; the wallet is never modified.
export function itemIsActive(room,id){const item=BY_ID[id];return !!item&&(isFurniture(id)?room.furniture.some(f=>f.id===id):room[item.category]===id)}
export function setItemActive(room,wallet,id,active,key){
 const item=BY_ID[id];assert(item&&wallet.owned.includes(id),'보유하지 않은 아이템이에요.');assert(typeof active==='boolean','잘못된 조작이에요.');assert(!room.submitted,'이미 출품했어요.');
 if(active)return itemIsActive(room,id)?room:applyItem(room,wallet,id,key);
 if(!itemIsActive(room,id))return room;
 if(isFurniture(id))return editRoom(room,wallet,{type:'remove',key:room.furniture.find(f=>f.id===id).key});
 const fallback={skin:'skin_0',theme:'theme_0'}[item.category]||'';
 if(id===fallback)return room;
 return editRoom(room,wallet,{type:'equip',id:fallback,category:item.category});
}
export function drawCard(room,wallet,type,tier,random,key){const grade=CARD_TIERS.find(t=>t.id===tier);assert(grade,'없는 상품 등급이에요.');const pool=availableCards(wallet,type,tier);assert(pool.length,'이 등급의 아이템을 모두 모았어요.');assert(wallet.coins>=grade.price,'코인이 부족해요.');assert(Number.isFinite(random)&&random>=0&&random<1,'잘못된 추첨 값이에요.');const item=pool[Math.floor(random*pool.length)];const nextWallet={...wallet,coins:wallet.coins-grade.price,owned:[...wallet.owned,item.id],updatedAt:Date.now()};const nextRoom=applyItem(room,nextWallet,item.id,key);return {item,room:nextRoom,wallet:nextWallet,price:grade.price}}
export const remainingQuestions=(wallet,level)=>ROUND_QUESTIONS.filter(q=>q.level===level&&!wallet.solved.includes(q.id));
// News sets are fixed, and precede every regular round for the selected level.
// Previously rewarded question IDs are never reused; ordinary questions are
// re-paired from the remaining OX and choice pools (including legacy wallets).
function availableNews(remaining){
 return NEWS_ORDER.map(news=>remaining.filter(q=>q.news===news).sort((a,b)=>a.sequence-b.sequence)).filter(set=>set.length===3);
}
export function roundStatus(wallet,level){
 const left=remainingQuestions(wallet,level),news=availableNews(left);
 const ox=left.filter(q=>!q.news&&q.type==='ox'),mc=left.filter(q=>!q.news&&q.type==='choice');
 return {rounds:news.length+Math.min(ox.length,Math.floor(mc.length/2)),nextNews:news[0]?.[0]?.news||null,newsLeft:news.length};
}
function shuffled(list,random){
 const copy=list.slice();for(let i=copy.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]]}return copy;
}
export function selectRound(wallet,level,random=Math.random){
 const left=remainingQuestions(wallet,level),nextNews=availableNews(left)[0];
 if(nextNews)return nextNews;
 const ox=left.filter(q=>!q.news&&q.type==='ox'),mc=left.filter(q=>!q.news&&q.type==='choice');
 if(!ox.length||mc.length<2)return [];
 return [shuffled(ox,random)[0],...shuffled(mc,random).slice(0,2)];
}
export function finishRound(wallet,level,answers,bonus=false){
 const tier=ROUND_LEVELS.find(t=>t.id===level);assert(tier,'없는 난이도예요.');
 assert(Array.isArray(answers)&&answers.length===3&&new Set(answers.map(a=>a.id)).size===3,'세 문제를 모두 풀어 주세요.');
 const qs=answers.map(a=>ROUND_QUESTIONS.find(q=>q.id===a.id&&q.level===level));
 assert(qs.every((q,i)=>q&&Number.isInteger(answers[i].choice)&&answers[i].choice>=0&&answers[i].choice<q.choices.length),'잘못된 문제 또는 답이에요.');
 assert(qs.every(q=>!wallet.solved.includes(q.id)),'이미 보상을 받은 문제예요. 새로운 세 문제에 도전하세요.');
 assert(qs[0].type==='ox'&&qs.slice(1).every(q=>q.type==='choice'),'OX 1문제와 4지선다 2문제를 순서대로 풀어 주세요.');
 const firstNews=availableNews(remainingQuestions(wallet,level))[0];
 assert(firstNews?firstNews.every((q,i)=>q.id===qs[i].id):qs.every(q=>!q.news),'먼저 뉴스 특별 퀴즈를 풀어 주세요.');
 const count=qs.filter((q,i)=>q.answer===answers[i].choice).length;
 const reward=count===3?tier.reward*(bonus?2:1):0;
 return {count,reward,wallet:{...wallet,coins:wallet.coins+reward,solved:reward?[...wallet.solved,...qs.map(q=>q.id)]:wallet.solved,attempts:wallet.attempts+3,updatedAt:Date.now()}};
}
