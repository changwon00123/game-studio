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
  async function request(action,data={}) { if(!configured)throw Error('공용 랭킹 연결 전입니다.'); const controller=new AbortController(); const timer=setTimeout(()=>controller.abort(),12000); try { const res=await fetch(cfg.endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({action,room,...data}),signal:controller.signal,credentials:'omit',redirect:'follow'}); if(!res.ok)throw Error('서버 응답 오류'); const j=await res.json(); if(!j.ok)throw Error(j.error||'기록 요청 실패'); return j; } finally {clearTimeout(timer);} }
  let flushPromise=null;
  async function flush() { if(!configured)return; if(flushPromise)return flushPromise; flushPromise=(async()=>{for(const [k,item] of Object.entries(get(pendingKey,{}))) { const p=profile(); if(item.id!==p?.id)continue; const sent={...item,name:p.name}; await request('submit',sent); const current=get(pendingKey,{}); if(current[k] && current[k].score<=item.score){delete current[k];put(pendingKey,current);} }})(); try{await flushPromise;}finally{flushPromise=null;} }
  async function leaderboard(game) { const p=profile(); return request('rank',{game,id:p?.id||''}); }
  const fmt = n => Number(n).toLocaleString('ko-KR');
  function el(tag,cls,txt) {const e=document.createElement(tag); if(cls)e.className=cls; if(txt!==undefined)e.textContent=txt; return e;}
  function renderRanks(target,result) {target.replaceChildren(); if(!result.rows.length){target.append(el('p','muted','아직 기록이 없습니다. 첫 기록에 도전해 보세요!'));return;} const p=profile(); for(const r of result.rows){const row=el('div','rank-row'+(r.mine?' mine':''));row.append(el('span','place',r.rank===1?'🏆':String(r.rank)),el('span','rank-name',r.name+(r.mine?' (나)':'')),el('strong','rank-score',fmt(r.score)+'점'));target.append(row);} if(result.me&&!result.rows.some(r=>r.mine))target.append(el('p','mine-note',`내 순위 ${result.me.rank}위 · ${fmt(result.me.score)}점`));}
  window.Arcade={configured,room,profile,setName,best,queue,flush,leaderboard,fmt,el,renderRanks,request};
  window.addEventListener('online',()=>flush().catch(()=>{}));
})();
