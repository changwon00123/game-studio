(() => {
 'use strict';
 const A=window.Arcade, meta=n=>document.querySelector(`meta[name="game-${n}"]`)?.content||'';
 const id=meta('id'),title=meta('title'); let ended=false;
 if(!A.profile()){location.replace('../index.html');}
 function gameOver(score){if(ended)return;ended=true;let result;try{result=A.queue(id,score);}catch(e){ended=false;alert(e.message);return;}
 const d=A.el('dialog','result-dialog');d.setAttribute('aria-label','게임 결과');d.addEventListener('cancel',e=>e.preventDefault());const head=A.el('div','center');head.append(A.el('p','result-label','GAME OVER'),A.el('h2','',title),A.el('div','big-score',A.fmt(score)),A.el('p','muted',result.record?'🎉 내 최고 기록 갱신!':`내 최고 기록 ${A.fmt(result.best)}점`));const status=A.el('p','result-status');status.setAttribute('role','status');const ranks=A.el('div','');const retry=A.el('button','secondary','기록 다시 전송 / 랭킹 새로고침');const again=A.el('button','','다시 도전');again.onclick=()=>location.reload();const home=A.el('a','btn secondary','오락실로');home.href='../index.html';const actions=A.el('div','actions');actions.append(again,home);d.append(head,status,ranks,retry,actions);document.body.append(d);d.showModal();
 async function sync(){
   retry.disabled=true;ranks.replaceChildren();
   if(!A.configured){status.className='result-status warn';status.textContent='내 기기에 기록했습니다. 공용 랭킹은 아직 연결되지 않았습니다.';retry.hidden=true;return;}
   status.className='result-status';status.textContent='점수를 전송하는 중…';
   let saveError=null;
   try{await A.flush();status.className='result-status ok';status.textContent='✓ 점수 전송 완료';}
   catch(e){saveError=e;status.className='result-status warn';status.textContent=`점수 전송 실패 [${e.code||'ERROR'}] ${e.message} · 개인 기록은 이 기기에 보관됩니다.`;}
   try{A.renderRanks(ranks,await A.leaderboardAll(id));}
   catch(e){const p=A.profile();A.renderRanks(ranks,{rows:[{rank:null,name:p.name,score:A.best(id),mine:true}],local:true});status.textContent+=` · 랭킹 조회 실패 [${e.code||'ERROR'}] ${e.message}`;ranks.prepend(A.el('p','muted','서버 조회 실패 · 개인 기록만 표시 중'));}
   finally{retry.disabled=false;}
 } retry.onclick=sync;sync();}
 window.PlayRoom={gameOver,player:A.profile,gameId:id};
})();
