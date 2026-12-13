// 구글 스프레드시트의 확장 프로그램 > Apps Script에 붙여넣으세요.
// setup()을 1회 실행하면 연결된 시트 ID와 기록 탭을 설정합니다.
const TAB = 'ArcadeScores';
const HEADER = ['room','game','player_id','nickname_json','best_score','updated_at'];
function setup(){const ss=SpreadsheetApp.getActiveSpreadsheet();if(!ss)throw new Error('스프레드시트에서 Apps Script를 열어 실행하세요.');PropertiesService.getScriptProperties().setProperty('SHEET_ID',ss.getId());let sheet=ss.getSheetByName(TAB);if(!sheet)sheet=ss.insertSheet(TAB);if(sheet.getLastRow()===0){sheet.appendRow(HEADER);sheet.setFrozenRows(1);sheet.getRange("A:D").setNumberFormat("@");}else if(JSON.stringify(sheet.getRange(1,1,1,6).getValues()[0])!==JSON.stringify(HEADER)){throw new Error('기존 탭 헤더가 올바르지 않습니다.');}}
function output(obj){return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);}
function doGet(){return output({ok:true,service:'our-arcade',message:'POST API ready'});}
function validSlug(s){return typeof s==='string'&&/^[a-z0-9][a-z0-9-]{0,63}$/.test(s);}
function validId(s){return typeof s==='string'&&/^[a-zA-Z0-9-]{10,100}$/.test(s);}
function nickname(s){if(typeof s!=='string')throw new Error('닉네임 오류');s=s.trim().replace(/\s+/g,' ');if(!s||Array.from(s).length>16||/[\x00-\x1f\x7f]/.test(s))throw new Error('닉네임 오류');return s;}
function getSheet(){const id=PropertiesService.getScriptProperties().getProperty('SHEET_ID');if(!id)throw new Error('setup()을 먼저 실행하세요.');const sh=SpreadsheetApp.openById(id).getSheetByName(TAB);if(!sh)throw new Error('기록 탭을 찾을 수 없습니다.');return sh;}
function doPost(e){try{const raw=e&&e.postData&&e.postData.contents;if(!raw||raw.length>4096)return output({ok:false,error:'잘못된 요청'});const p=JSON.parse(raw);if(p.action==='ping')return output({ok:true});if(!validSlug(p.room)||!validSlug(p.game)||!validId(p.id))return output({ok:false,error:'잘못된 게임 또는 사용자 ID'});if(p.action!=='submit'&&p.action!=='rank')return output({ok:false,error:'지원하지 않는 요청'});
let name;if(p.action==='submit'){name=nickname(p.name);if(!Number.isSafeInteger(p.score)||p.score<0||p.score>1000000000)return output({ok:false,error:'점수 범위 오류'});}
const lock=LockService.getScriptLock();if(!lock.tryLock(10000))return output({ok:false,error:'기록이 혼잡합니다. 다시 시도하세요.'});try{const sh=getSheet();const last=sh.getLastRow();const data=last>1?sh.getRange(2,1,last-1,6).getValues():[];
if(p.action==='submit'){const i=data.findIndex(r=>r[0]===p.room&&r[1]===p.game&&r[2]===p.id);const score=i<0?p.score:Math.max(Number(data[i][4]),p.score);const row=[p.room,p.game,p.id,JSON.stringify(name),score,new Date()];if(i<0)sh.appendRow(row);else sh.getRange(i+2,1,1,6).setValues([row]);SpreadsheetApp.flush();return output({ok:true,best:score});}
const ranked=data.filter(r=>r[0]===p.room&&r[1]===p.game).sort((a,b)=>Number(b[4])-Number(a[4])||String(a[2]).localeCompare(String(b[2])));let prev=null,rank=0,me=null;const rows=[];ranked.forEach((r,i)=>{const score=Number(r[4]);if(score!==prev){rank=i+1;prev=score;}let n;try{n=JSON.parse(r[3]);}catch{n='플레이어';}const obj={rank,name:String(n),score,mine:r[2]===p.id};if(obj.mine)me=obj;if(i<20)rows.push(obj);});return output({ok:true,rows,me,total:ranked.length});
}finally{lock.releaseLock();}}catch(err){console.error(err);return output({ok:false,error:'처리 실패. 설정 또는 연결을 확인해 주세요.'});}}
