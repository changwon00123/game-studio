(() => {
  'use strict';
  const cfg = window.ARCADE_CONFIG || {};
  const room = cfg.room || 'class-01';
  const prefix = 'our-arcade:v1:' + room + ':';
  const memory = new Map();
  function get(key, fallback) { try { const raw = localStorage.getItem(prefix+key); return raw === null ? (memory.get(key) ?? fallback) : JSON.parse(raw); } catch { return memory.get(key) ?? fallback; } }
  function put(key, value) { memory.set(key,value); try { localStorage.setItem(prefix+key, JSON.stringify(value)); } catch {} }
  function uid() { return globalThis.crypto?.randomUUID?.() || 'p-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2); }
  function profile() { return get('profile',null); }
  function setName(name) { name=String(name).trim().replace(/\s+/g,' '); if (!name || [...name].length>16 || /[\x00-\x1f\x7f]/.test(name)) throw Error('닉네임은 1~16글자로 입력해 주세요.'); const p={id:profile()?.id||uid(),name}; put('profile',p); return p; }
  const configured = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(cfg.endpoint||'');
  function best(game) { const p=profile(); return p ? get('best:'+p.id+':'+game,null) : null; }
  const pendingKey='pending';
  function queue(game,score) { const p=profile(); if(!p) throw Error('닉네임을 먼저 입력하세요.'); if(!/^[a-z0-9][a-z0-9-]{0,63}$/.test(game)||!Number.isSafeInteger(score)||score<0||score>1000000000)throw Error('게임 점수가 올바르지 않습니다.'); const old=best(game); const next=Math.max(old??0,score); put('best:'+p.id+':'+game,next); const pending=get(pendingKey,{}); const k=p.id+':'+game; pending[k]={game,score:Math.max(pending[k]?.score??0,next),id:p.id,name:p.name}; put(pendingKey,pending); return {best:next,record:old===null||score>old,k}; }
  // 읽기/쓰기 오류를 숨기지 않고, 일시적인 통신 오류만 제한적으로 재시도합니다.
  function apiError(message,code,retryable=false){const e=new Error(message);e.code=code;e.retryable=retryable;return e;}
  const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  async function once(action,data={}) {
    if(!configured)throw apiError('공용 랭킹 연결 전입니다.','CONFIG');
    const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),25000);
    try{
      let res;try{res=await fetch(cfg.endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({action,room,...data}),signal:controller.signal,credentials:'omit',redirect:'follow',cache:'no-store'});}
      catch(e){throw apiError(e.name==='AbortError'?'구글 서버 응답 시간 초과':'구글 서버에 연결할 수 없습니다. 인터넷·웹 앱 공개 권한·CORS를 확인하세요.',e.name==='AbortError'?'TIMEOUT':'NETWORK',true);}
      if(!res.ok)throw apiError('서버 응답 오류 (HTTP '+res.status+')','HTTP',res.status===429||res.status>=500);
      let j;try{j=await res.json();}catch{throw apiError('서버가 JSON 대신 다른 화면을 반환했습니다. 웹 앱 공개 권한과 배포 주소를 확인하세요.','RESPONSE');}
      if(!j||!j.ok){const code=j?.code||'API';throw apiError(j?.error||'서버 요청 실패',code,code==='BUSY'||/혼잡/.test(j?.error||''));}
      return j;
    }finally{clearTimeout(timer);}
  }
  async function request(action,data={}){try{return await once(action,data);}catch(e){if(!e.retryable)throw e;await delay(800+Math.random()*1000);return once(action,data);}}
  let flushPromise=null;
  async function flush(){
    if(!configured)return;if(flushPromise)return flushPromise;
    flushPromise=(async()=>{
      let firstError=null;
      for(const [k,item] of Object.entries(get(pendingKey,{}))){
        const p=profile();if(item.id!==p?.id)continue;
        try{
          const sent={...item,name:p.name};await request('submit',sent);
          const current=get(pendingKey,{});if(current[k]&&current[k].score<=item.score&&current[k].name===item.name){delete current[k];put(pendingKey,current);}
        }catch(e){firstError=firstError||e;if(['NETWORK','TIMEOUT','HTTP','QUOTA','AUTH','SETUP_REQUIRED','SHEET_MISSING','RESPONSE'].includes(e.code))break;}
      }
      if(firstError)throw firstError;
    })();try{await flushPromise;}finally{flushPromise=null;}
  }
  function pendingCount(){const p=profile();return Object.values(get(pendingKey,{})).filter(x=>x.id===p?.id).length;}
  function recover(games){let count=0;for(const game of games){const score=best(game);if(Number.isSafeInteger(score)&&score>=0){queue(game,score);count++;}}return count;}
  async function leaderboard(game,offset=0){const p=profile();return request('rank',{game,id:p?.id||'',offset});}
  async function leaderboardAll(game){const first=await leaderboard(game);const rows=[...first.rows];let next=first.nextOffset;while(Number.isSafeInteger(next)&&next>0&&next===rows.length&&next<(first.total??0)){const page=await leaderboard(game,next);if(!page.rows.length)break;rows.push(...page.rows);next=page.nextOffset;}return {...first,rows};}
  async function leaderboardBatch(games){
    const results=Object.create(null),id=profile()?.id||'';
    for(let i=0;i<games.length;i+=50){const chunk=games.slice(i,i+50);try{const j=await request('rankBatch',{games:chunk,game:chunk[0],id});if(!j.results)throw apiError('서버 버전이 다릅니다.','UNSUPPORTED');for(const game of chunk){const r=j.results[game];if(!r||!Array.isArray(r.rows))throw apiError('랭킹 데이터 형식 오류','RESPONSE');results[game]=r.nextOffset?await leaderboardAll(game):r;}}
      catch(e){if(e.code!=='UNSUPPORTED'&&!/지원하지 않는 요청|잘못된 게임 또는 사용자 ID/.test(e.message))throw e;for(const game of chunk)results[game]=await leaderboardAll(game);}}
    return results;
  }
  const fmt = n => Number(n).toLocaleString('ko-KR');
  function el(tag,cls,txt) {const e=document.createElement(tag); if(cls)e.className=cls; if(txt!==undefined)e.textContent=txt; return e;}
  function renderRanks(target,result) {
    target.replaceChildren(); if(!result.rows.length){target.append(el('p','muted empty-ranks','아직 기록이 없습니다. 첫 기록에 도전해 보세요!'));return;}
    const champion=result.local?null:result.rows.find(r=>r.rank===1);
    if(champion){const tied=result.rows.filter(r=>r.rank===1).length;const hero=el('div','champion');const badge=el('div','champion-trophy','🏆');const info=el('div','champion-info');info.append(el('span','champion-label',tied>1?'공동 1위 · CHAMPION':'1위 · CHAMPION'),el('strong','champion-name',champion.name+(tied>1?` 외 ${tied-1}명`:'')));hero.append(badge,info,el('strong','champion-score',fmt(champion.score)+'점'));target.append(hero);}
    const table=el('table','rank-table'),head=el('thead'),hr=el('tr');for(const t of ['순위','닉네임','점수']){const th=el('th','',t);th.scope='col';hr.append(th);}head.append(hr);table.append(head);const body=el('tbody');
    for(const r of result.rows){const rank=r.rank;const row=el('tr',(rank>=1&&rank<=3?'top-rank rank-'+rank:'')+(r.mine?' mine':''));const pos=el('td','rank-position'),name=el('td','rank-name'),points=el('td','rank-score',fmt(r.score)+'점');pos.append(el('span','rank-badge',rank===null?'—':`${rank}위`));if(rank>=1&&rank<=3)pos.prepend(el('span','medal',['','🥇','🥈','🥉'][rank]));name.append(document.createTextNode(r.name));if(r.mine)name.append(el('span','you-tag','나'));row.append(pos,name,points);body.append(row);}table.append(body);target.append(table);
    if(result.me&&!result.rows.some(r=>r.mine))target.append(el('p','mine-note',`내 순위 ${result.me.rank}위 · ${fmt(result.me.score)}점`));
  }
  window.Arcade={configured,room,profile,setName,best,queue,flush,leaderboard,leaderboardAll,leaderboardBatch,pendingCount,recover,fmt,el,renderRanks,request};
  window.addEventListener('online',()=>flush().catch(()=>{}));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&pendingCount())flush().catch(()=>{});});
})();
