'use strict';
const A=window.Arcade, $=id=>document.getElementById(id);
let games=[], ready=false, gameLoadFailed=false, allEpoch=0, view='games';
function openProfile(){ $('nickname').value=A.profile()?.name||''; $('profile-error').textContent=''; if(!$('profile-dialog').open)$('profile-dialog').showModal(); $('nickname').focus(); }
$('edit').onclick=openProfile;
$('profile-dialog').addEventListener('cancel',e=>{if(!A.profile())e.preventDefault();});
$('profile-form').onsubmit=e=>{e.preventDefault();try{A.setName($('nickname').value);$('profile-dialog').close();render();if(view==='ranks')loadAll();else A.flush().catch(()=>{});}catch(err){$('profile-error').textContent=err.message;}};
function render(){
  const p=A.profile();
  $('greeting').textContent=p?`${p.name}님, 어서 오세요!`:'우리 함께 만든 게임!';
  $('edit').textContent=p?'닉네임 변경':'닉네임';
  $('count').textContent=`${games.length}개 게임`;
  $('connection').textContent=A.configured?'공용 랭킹 사용 · 온라인 필요':'개인 기록 모드 · 공용 랭킹 미연결';
  const list=$('games');list.replaceChildren();
  if(!ready){list.append(A.el('p','muted','게임을 불러오는 중…'));return;}
  if(gameLoadFailed){list.append(A.el('p','muted','게임 목록을 불러오지 못했습니다. 배포 상태를 확인해 주세요.'));return;}
  for(const g of games){
    const card=A.el('article','game-card'), cover=A.el('div','cover cover-'+g.id);
    cover.append(A.el('span','',g.icon),A.el('small','cover-tag','ARCADE / '+String(g.order??100).padStart(2,'0')));
    const body=A.el('div','game-body'),score=A.best(g.id);
    body.append(A.el('h3','',g.title),A.el('p','muted',g.description),A.el('p','record',score===null?'아직 기록 없음':`내 최고 기록 ${A.fmt(score)}점`));
    const actions=A.el('div','actions'),play=A.el('a','btn','▶ 게임 시작');play.href=g.path;
    play.onclick=e=>{if(!A.profile()){e.preventDefault();openProfile();}};
    const rank=A.el('button','secondary','🏆 랭킹');
    rank.onclick=()=>{changeView('ranks');const card=$('ranking-'+g.id);if(card)card.scrollIntoView({block:'start'});};
    actions.append(play,rank);body.append(actions);card.append(cover,body);list.append(card);
  }
  if(!games.length)list.append(A.el('p','muted','등록된 게임이 없습니다.'));
}
function localRank(g){const p=A.profile(),score=A.best(g.id);return {rows:score===null||!p?[]:[{rank:null,name:p.name,score,mine:true}],total:score===null?0:1,local:true};}
function rankNotice(msg){const status=$('ranking-status');status.textContent=msg;status.hidden=!msg;}
async function loadAll(){
  const epoch=++allEpoch,root=$('all-ranks'),refresh=$('refresh-all');root.replaceChildren();refresh.disabled=true;
  rankNotice(A.configured?'':'공용 랭킹이 연결되지 않아 이 기기의 개인 기록만 표시합니다.');
  if(!ready||gameLoadFailed||!games.length){
    root.append(A.el('p','rank-empty-panel',!ready?'게임을 불러오는 중…':gameLoadFailed?'게임 목록을 불러오지 못했습니다. 페이지를 다시 열어 주세요.':'등록된 게임이 없습니다.'));
    refresh.disabled=!ready;return;
  }
  const cards=games.map((g,i)=>{
    const card=A.el('article','rank-card');card.id='ranking-'+g.id;
    const heading=A.el('header','rank-card-title');
    const gameIcon=A.el('span','rank-icon',g.icon);gameIcon.setAttribute('aria-hidden','true');
    const title=A.el('div','rank-title-group');title.append(A.el('span','rank-game-number',`GAME ${String(i+1).padStart(2,'0')}`),A.el('h2','',g.title));
    const status=A.el('span','rank-count','조회 중');heading.append(gameIcon,title,status);
    const body=A.el('div','rank-card-body');body.append(A.el('p','rank-loading','랭킹을 불러오는 중…'));
    card.append(heading,body);root.append(card);return {g,status,body};
  });
  try{
    // 쓰기 재전송과 조회를 분리해 한쪽 오류가 다른 쪽을 막지 않게 합니다.
    let results=null;
    if(A.configured)results=await A.leaderboardBatch(games.map(g=>g.id));
    if(epoch!==allEpoch)return;
    for(const {g,status,body} of cards){
      const result=A.configured?results[g.id]:localRank(g);
      A.renderRanks(body,result);
      status.textContent=result.local?'개인 기록':`${result.total??result.rows.length}명`;
      if(result.local&&result.rows.length===0)body.querySelector('.empty-ranks').textContent='아직 개인 기록이 없습니다.';
      if((result.total??result.rows.length)>result.rows.length)body.append(A.el('p','rank-partial',`서버 표시 한도 · ${result.rows.length}명 표시`));
    }
    if(A.configured&&A.pendingCount())rankNotice(`아직 전송되지 않은 내 기록 ${A.pendingCount()}건 · 내 기록 복구 버튼으로 재전송하세요.`);
  }catch(err){
    if(epoch!==allEpoch)return;
    rankNotice(`랭킹 조회 실패 [${err.code||'ERROR'}] ${err.message}`);
    for(const {g,status,body} of cards){status.textContent='조회 실패';A.renderRanks(body,localRank(g));body.prepend(A.el('p','rank-partial','서버 조회 실패 · 아래는 이 기기의 개인 기록입니다.'))} 
  }finally{if(epoch===allEpoch)refresh.disabled=false;}
}

function changeView(next,writeHash=true){
  view=next;const ranks=next==='ranks';
  $('arcade-shell').classList.toggle('ranking-mode',ranks);
  $('game-section').hidden=ranks;$('welcome-section').hidden=ranks;$('arcade-footer').hidden=ranks;$('edit').hidden=ranks;
  $('ranking-section').hidden=!ranks;
  $('nav-games').setAttribute('aria-pressed',String(!ranks));$('nav-ranks').setAttribute('aria-pressed',String(ranks));
  if(writeHash){const h=ranks?'#ranking':'';if(location.hash!==h)history.pushState(null,'',location.pathname+location.search+h);}
  window.scrollTo(0,0);
  if(ranks)loadAll();else{allEpoch++;render();}
}
$('nav-games').onclick=()=>changeView('games');$('nav-ranks').onclick=()=>changeView('ranks');$('refresh-all').onclick=async()=>{if(A.configured&&A.pendingCount())try{await A.flush();}catch{}if(view==='ranks')loadAll();};
const recoverButton=$('recover-records');recoverButton.onclick=async()=>{
  if(!A.configured){rankNotice('공용 랭킹 연결 전입니다.');return;}if(!A.profile()){openProfile();return;}
  if(!ready||gameLoadFailed){rankNotice('게임 목록을 먼저 불러와 주세요.');return;}
  if(!confirm('이 기기에 저장된 각 게임의 최고 기록을 서버로 다시 전송할까요?'))return;
  recoverButton.disabled=true;const n=A.recover(games.map(g=>g.id));
  if(!n&&!A.pendingCount()){rankNotice('이 기기에 복구할 기록이 없습니다.');recoverButton.disabled=false;return;}
  rankNotice('개인 기록을 서버로 다시 전송하는 중…');
  try{await A.flush();if(view==='ranks'){await loadAll();rankNotice('내 기록 재전송 완료. 다른 학생은 자신의 기기에서 복구할 수 있습니다.');}}
  catch(e){if(view==='ranks')rankNotice(`기록 복구 실패 [${e.code||'ERROR'}] ${e.message} · 개인 기록은 보관됩니다.`);}
  finally{recoverButton.disabled=false;}
};
window.addEventListener('popstate',()=>changeView(location.hash==='#ranking'?'ranks':'games',false));
window.addEventListener('hashchange',()=>{const next=location.hash==='#ranking'?'ranks':'games';if(view!==next)changeView(next,false);});
(async()=>{
  if(location.hash==='#ranking')changeView('ranks',false);
  try{const res=await fetch('games.json',{cache:'no-cache'});if(!res.ok)throw Error();games=await res.json();if(!Array.isArray(games))throw Error();}catch{games=[];gameLoadFailed=true;}
  ready=true;render();if(view==='ranks')loadAll();
  if(!A.profile())openProfile();else if(A.pendingCount())A.flush().then(()=>{if(view==='ranks')loadAll();}).catch(()=>{});
})();
window.addEventListener('pageshow',e=>{if(e.persisted){render();if(view==='ranks')loadAll();}});
