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
async function getRanks(g){return A.configured?A.leaderboardAll(g.id):localRank(g);}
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
  if(A.configured&&!A.profile()){rankNotice('닉네임을 등록하면 전체 랭킹을 확인할 수 있습니다.');refresh.disabled=false;openProfile();return;}
  try{
    if(A.configured)try{await A.flush();}catch{}
    let cursor=0;
    async function worker(){while(cursor<cards.length&&epoch===allEpoch){
      const {g,status,body}=cards[cursor++];
      try{
        const result=await getRanks(g);if(epoch!==allEpoch)return;
        A.renderRanks(body,result);
        status.textContent=result.local?'개인 기록':`${result.total??result.rows.length}명`;
        if(result.local&&result.rows.length===0)body.querySelector('.empty-ranks').textContent='아직 개인 기록이 없습니다.';
        if((result.total??result.rows.length)>result.rows.length)body.append(A.el('p','rank-partial',`서버 표시 한도 · ${result.rows.length}명 표시`));
      }catch{if(epoch===allEpoch){status.textContent='연결 실패';body.replaceChildren(A.el('p','rank-empty-panel','랭킹을 불러오지 못했습니다. 새로고침해 주세요.'));}}
    }}
    await Promise.all([worker(),worker(),worker()]);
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
$('nav-games').onclick=()=>changeView('games');$('nav-ranks').onclick=()=>changeView('ranks');$('refresh-all').onclick=loadAll;
window.addEventListener('popstate',()=>changeView(location.hash==='#ranking'?'ranks':'games',false));
window.addEventListener('hashchange',()=>{const next=location.hash==='#ranking'?'ranks':'games';if(view!==next)changeView(next,false);});
(async()=>{
  if(location.hash==='#ranking')changeView('ranks',false);
  try{const res=await fetch('games.json',{cache:'no-cache'});if(!res.ok)throw Error();games=await res.json();if(!Array.isArray(games))throw Error();}catch{games=[];gameLoadFailed=true;}
  ready=true;render();if(view==='ranks')loadAll();
  if(!A.profile())openProfile();else if(view==='games')A.flush().catch(()=>{});
})();
window.addEventListener('pageshow',e=>{if(e.persisted){render();if(view==='ranks')loadAll();}});
