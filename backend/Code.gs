// 우리들의 오락실 랭킹 API v4. 기존 ArcadeScores 탭/기록을 그대로 사용합니다.
const TAB = 'ArcadeScores';
const HEADER = ['room','game','player_id','nickname_json','best_score','updated_at'];
const API_VERSION = '4.0';
function setup(){
  const ss=SpreadsheetApp.getActiveSpreadsheet();
  if(!ss) throw new Error('연결할 스프레드시트에서 Apps Script를 열어 실행하세요.');
  let sh=ss.getSheetByName(TAB); if(!sh) sh=ss.insertSheet(TAB);
  if(!sh.getLastRow()){sh.appendRow(HEADER);sh.setFrozenRows(1);sh.getRange('A:D').setNumberFormat('@');}
  else if(JSON.stringify(sh.getRange(1,1,1,6).getValues()[0])!==JSON.stringify(HEADER)) throw new Error('기존 ArcadeScores 제목 행이 다릅니다. 삭제하지 말고 확인하세요.');
  PropertiesService.getScriptProperties().setProperty('SHEET_ID',ss.getId());
  SpreadsheetApp.flush(); console.log('설정 완료: 기존 기록 유지');
}
function output(obj){return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);}
function fail(code,error){return {ok:false,code,error};}
function validSlug(s){return typeof s==='string'&&/^[a-z0-9][a-z0-9-]{0,63}$/.test(s);}
function validId(s){return typeof s==='string'&&/^[a-zA-Z0-9-]{10,100}$/.test(s);}
function nickname(s){if(typeof s!=='string')return null;s=s.trim().replace(/\s+/g,' ');return s&&Array.from(s).length<=16&&!/[\x00-\x1f\x7f]/.test(s)?s:null;}
function getSheet(){const id=PropertiesService.getScriptProperties().getProperty('SHEET_ID');if(!id)throw new Error('SETUP_REQUIRED');const sh=SpreadsheetApp.openById(id).getSheetByName(TAB);if(!sh)throw new Error('SHEET_MISSING');return sh;}
function readRows(sh){const last=sh.getLastRow();return last>1?sh.getRange(2,1,last-1,6).getValues():[];}
function errorResult(err){
  const msg=String(err&&err.message||err);console.error(err&&err.stack||msg);
  if(msg.includes('SETUP_REQUIRED'))return fail('SETUP_REQUIRED','Apps Script 편집기에서 setup 함수를 실행하세요.');
  if(msg.includes('SHEET_MISSING'))return fail('SHEET_MISSING','ArcadeScores 탭이 없습니다. setup 및 기존 시트를 확인하세요.');
  if(/quota|too many|limit exceeded|too much computer time/i.test(msg))return fail('QUOTA','구글 서비스 사용량 제한 또는 동시 요청 한도에 도달했습니다. Apps Script 실행 기록을 확인하세요.');
  if(/permission|authorization|access denied|not have access/i.test(msg))return fail('AUTH','스프레드시트 접근 권한을 확인하세요.');
  return fail('SERVER','시트 처리 실패. Apps Script 실행 기록을 확인하세요.');
}
function health(){try{const sh=getSheet();if(JSON.stringify(sh.getRange(1,1,1,6).getValues()[0])!==JSON.stringify(HEADER))return fail('HEADER','ArcadeScores 제목 행이 잘못되었습니다.');return {ok:true,service:'our-arcade',version:API_VERSION,sheetReady:true,message:'랭킹 서버 및 시트 읽기 정상'};}catch(e){return errorResult(e);}}
function doGet(){return output(health());}
function validScore(n){return Number.isSafeInteger(n)&&n>=0&&n<=1000000000;}
function buildRank(data,room,game,id,offset,limit){
  // 동일 사용자의 중복 행이 있더라도 랭킹에는 최고 기록만 표시합니다.
  const best=new Map();for(const r of data){if(r[0]!==room||r[1]!==game||!validId(r[2])||!validScore(Number(r[4])))continue;const old=best.get(r[2]);if(!old||Number(r[4])>Number(old[4]))best.set(r[2],r);}
  const ranked=Array.from(best.values()).sort((a,b)=>Number(b[4])-Number(a[4])||String(a[2]).localeCompare(String(b[2])));
  let prev=null,rank=0,me=null;const rows=[];
  ranked.forEach((r,i)=>{const score=Number(r[4]);if(score!==prev){rank=i+1;prev=score;}let n;try{n=JSON.parse(r[3]);}catch{n=String(r[3]||'플레이어');}const obj={rank,name:String(n),score,mine:r[2]===id};if(obj.mine)me=obj;if(i>=offset&&i<offset+limit)rows.push(obj);});
  return {ok:true,rows,me,total:ranked.length,nextOffset:offset+limit<ranked.length?offset+limit:null};
}
function submit(p){
  const name=nickname(p.name);if(!name||!validId(p.id)||!validScore(p.score))return fail('INPUT','닉네임, 사용자 ID 또는 점수가 올바르지 않습니다.');
  const lock=LockService.getScriptLock();if(!lock.tryLock(5000))return fail('BUSY','점수 저장이 혼잡합니다. 자동으로 다시 시도합니다.');
  try{const sh=getSheet(),data=readRows(sh);let idx=-1,highest=-1;for(let i=0;i<data.length;i++){const r=data[i];if(r[0]===p.room&&r[1]===p.game&&r[2]===p.id&&Number(r[4])>highest){idx=i;highest=Number(r[4]);}}
    const score=Math.max(p.score,highest);const encoded=JSON.stringify(name);const row=[p.room,p.game,p.id,encoded,score,new Date()];
    if(idx<0){sh.appendRow(row);SpreadsheetApp.flush();}
    else if(score!==highest||data[idx][3]!==encoded){sh.getRange(idx+2,1,1,6).setValues([row]);SpreadsheetApp.flush();}
    return {ok:true,best:score,version:API_VERSION};
  }finally{lock.releaseLock();}
}
function doPost(e){try{
  const raw=e&&e.postData&&e.postData.contents;if(!raw||raw.length>20000)return output(fail('INPUT','잘못된 요청'));
  let p;try{p=JSON.parse(raw);}catch{return output(fail('INPUT','JSON 요청 오류'));}
  if(!p||typeof p!=='object')return output(fail('INPUT','잘못된 요청'));
  if(p.action==='ping'||p.action==='health')return output(health());
  if(!validSlug(p.room))return output(fail('INPUT','수업 ID 오류'));
  if(p.action==='rankBatch'){
    if(!Array.isArray(p.games)||p.games.length<1||p.games.length>50||!p.games.every(validSlug))return output(fail('INPUT','게임 목록 오류'));
    if(p.id&&!validId(p.id))return output(fail('INPUT','사용자 ID 오류'));
    // 읽기에는 쓰기 잠금을 걸지 않습니다. 전체 게임을 한 번만 읽습니다.
    const data=readRows(getSheet()),results=Object.create(null);for(const game of new Set(p.games))results[game]=buildRank(data,p.room,game,p.id,0,1000);
    return output({ok:true,version:API_VERSION,results});
  }
  if(!validSlug(p.game))return output(fail('INPUT','게임 ID 오류'));
  if(p.action==='submit')return output(submit(p));
  if(p.action==='rank'){
    if(p.id&&!validId(p.id))return output(fail('INPUT','사용자 ID 오류'));
    const offset=Number.isSafeInteger(p.offset)&&p.offset>=0?p.offset:0;
    return output(buildRank(readRows(getSheet()),p.room,p.game,p.id,offset,100));
  }
  return output(fail('UNSUPPORTED','지원하지 않는 요청'));
}catch(err){return output(errorResult(err));}}
