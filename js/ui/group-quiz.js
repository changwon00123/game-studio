import {GROUP_QUESTIONS,GROUP_EFFECTS,GROUP_REWARD} from '../../data/group-quiz.js?v=2.3.1';
import {groupBusy,groupRemaining,groupEligible,groupCounts,groupEffect} from '../core/group-quiz.js?v=2.3.1';
import {itemArt} from '../render/items.js?v=2.3.1';
import {el,button,itemPreview,error} from './common.js?v=2.3.1';

export function makeGroupQuizUI({teacher=false,backend,getCode,getMeta,getRoom=()=>null,getUid=()=>null,onEquip=async()=>{}}){
 let overlay=null,picker=null,rootId='',roundId='',stopWatch=()=>{},myChoice='',choiceLoaded=false,votes=[],pending=false,closing=false,nextAttempt=0,signature='',dismissed='',refs={},frame=0;
 const key=id=>'malang-group-dismissed-'+getCode()+'-'+(teacher?'teacher':'student')+'-'+id;
 const dismissedHere=id=>{try{return dismissed===id||sessionStorage.getItem(key(id))==='1'}catch{return dismissed===id}};
 function remember(id){dismissed=id;try{sessionStorage.setItem(key(id),'1')}catch{}}
 function syncInert(){const app=document.getElementById('app');if(app)app.inert=!!(overlay||picker)}
 function removePanel(){if(overlay){overlay.remove();overlay=null}cancelAnimationFrame(frame);frame=0;signature='';refs={};syncInert()}
 function removePicker(){if(picker){picker.remove();picker=null}syncInert()}
 function reset(){stopWatch();stopWatch=()=>{};roundId='';rootId='';myChoice='';choiceLoaded=false;votes=[];pending=false;closing=false;nextAttempt=0;dismissed='';removePanel();removePicker()}
 const current=()=>getMeta()?.groupQuiz;
 function dismiss(){const q=current();if(q?.status==='result')remember(q.id);removePanel()}
 function subscribe(q){
  stopWatch();stopWatch=()=>{};roundId=q.id;rootId=getCode();myChoice='';choiceLoaded=false;votes=[];pending=false;signature='';nextAttempt=0;
  if(q.status!=='open')return;
  try{
   if(teacher)stopWatch=backend.watchGroupVotes(rootId,q.id,list=>{if(roundId===q.id){votes=list;update() }},error);
   else if(getUid()&&groupEligible(q,getRoom()))stopWatch=backend.watchGroupChoice(rootId,q.id,getUid(),vote=>{if(roundId!==q.id)return;myChoice=vote?.choice||'';choiceLoaded=true;sync()},error);
  }catch(e){error(e)}
 }
 async function cast(choice){
  const q=current();if(teacher||pending||!choiceLoaded||!groupEligible(q,getRoom())||q.status!=='open'||groupRemaining(q)<=0||myChoice===choice)return;
  const id=q.id;pending=true;sync();
  try{await backend.castGroupVote(getCode(),id,choice);if(roundId===id)myChoice=choice}
  catch(e){error(e);if(overlay&&refs.note)refs.note.textContent='전송하지 못했어요. 다시 눌러 주세요.'}
  finally{if(roundId===id){pending=false;sync()}}
 }
 function animatePrize(canvas,item){
  const g=canvas.getContext('2d');let last=-1000;
  function draw(t){if(!overlay||!canvas.isConnected)return;if(t-last>40){g.clearRect(0,0,canvas.width,canvas.height);itemArt(g,item,36,61,t,false,.86);last=t}frame=requestAnimationFrame(draw)}
  frame=requestAnimationFrame(draw)
 }
 function showStars(parent){
  const layer=el('div','group-stars');layer.setAttribute('aria-hidden','true');
  for(let i=0;i<30;i++){const s=el('i');s.style.setProperty('--x',((i*37)%100)+'%');s.style.setProperty('--y',((i*67)%100)+'%');s.style.setProperty('--delay',(-i*.17)+'s');s.style.setProperty('--size',(3+i%5*2)+'px');s.style.setProperty('--star',['#f6d98e','#c9f4ff','#d5a6ff','#ffffff'][i%4]);layer.append(s)}parent.append(layer);
 }
 function paint(q){
  removePanel();overlay=el('div','group-overlay'+(teacher?' group-teacher':' group-student')+(q.status==='result'&&q.success?' group-win':''));overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','말랑마을 단체 퀴즈');
  const panel=el('section','group-panel');showStars(overlay);
  const top=el('div','group-top');top.append(el('div','group-title','✦ 단체 퀴즈 ✦'));
  if(q.status==='open'){refs.clock=el('div','group-clock','30');top.append(refs.clock);refs.timebar=el('i');const track=el('div','group-time-track');track.append(refs.timebar);panel.append(top,track)}
  else panel.append(top);
  panel.append(el('h2','group-question',q.text));
  if(q.status==='open'){
   const choices=el('div','group-choices'),eligible=teacher||groupEligible(q,getRoom());
   refs.buttons={};refs.fills={};refs.labels={};
   for(const a of ['O','X']){
    const b=button('',()=>cast(a),'group-choice group-'+a.toLowerCase());b.setAttribute('aria-label',a+(a==='O'?' 맞아요':' 아니에요'));b.setAttribute('aria-pressed',String(myChoice===a));const fill=el('span','group-fill');const mark=el('strong','group-symbol',a);b.append(fill,mark);const label=el('span','group-choice-label',teacher?'0%':a==='O'?'맞아요':'아니에요');b.append(label);refs.buttons[a]=b;refs.fills[a]=fill;refs.labels[a]=label;
    if(!teacher&&myChoice===a){b.classList.add('selected');b.append(el('span','group-picked','✓ 선택'))}
    if(teacher){b.setAttribute('aria-disabled','true');b.tabIndex=-1}
    else b.disabled=!eligible||!choiceLoaded||pending;
    choices.append(b);
   }
   panel.append(choices);refs.note=el('p','group-note',teacher?'집계 중…':!eligible?'다음 도전부터 참여할 수 있어요.':pending?'투표 전송 중…':myChoice?myChoice+' 선택 · 마감 전 바꿀 수 있어요.':choiceLoaded?'O 또는 X를 선택하세요.':'투표 정보를 확인하는 중…');panel.append(refs.note);
   const prize=groupEffect(q.prize);const hint=el('div','group-prize-hint');if(prize)hint.append(itemPreview(prize),el('span','','성공 보상  +'+GROUP_REWARD+'P · '+prize.name));panel.append(hint);
  }else if(q.status==='counting'){
   panel.append(el('div','group-result-icon','✦'),el('h2','group-result-title','투표 마감!'),el('p','group-note','마을의 답을 집계하고 있어요.'));
   if(teacher)panel.append(button('다시 확인',()=>settle(q,true),'primary'));
  }else if(q.status==='paying'){
   panel.append(el('div','group-result-icon','✦'),el('h2','group-result-title','정답! 보상 지급 중'),el('p','group-note','모든 주민의 보상을 안전하게 저장하고 있어요.'));
   if(teacher)panel.append(button('다시 확인',()=>settle(q,true),'primary'));
  }else if(q.status==='result'){
   const eligible=teacher||groupEligible(q,getRoom());
   const result=el('div','group-result '+(q.success?'success':'fail'));
   result.append(el('div','group-result-icon',q.success?'✦':'!'),el('h2','group-result-title',q.success?'우리 모두 성공!':'아쉬워요!'));
   result.append(el('p','group-answer','정답 '+q.correct+' · 마을 선택 '+(q.majority||'동점')),el('p','group-explanation',q.explanation));
   if(teacher||!q.success){let reason=q.reason==='quorum'?'참여 인원이 부족했어요.':q.reason==='tie'?'O와 X가 동점이에요.':q.reason==='wrong'?'마을의 답이 틀렸어요.':'모든 참여 대상 주민에게 지급 완료';result.append(el('p','group-note',reason+' · O '+q.o+'표 / X '+q.x+'표 ('+q.participated+'/'+q.eligible+'명)'))}
   if(q.success&&eligible){
    const prize=groupEffect(q.prize),reward=el('div','group-reward');let canvas;
    if(prize){canvas=itemPreview(prize);reward.append(canvas,el('strong','','+'+GROUP_REWARD+'P'),el('span','group-exclusive',prize.name+' · 단체 레어'))}
    result.append(reward);if(canvas&&prize)animatePrize(canvas,prize);
    if(!teacher&&prize){const equip=button('오라 장착하기',async()=>{if(equip.disabled)return;equip.disabled=true;try{await onEquip(prize.id);dismiss()}catch(e){error(e);equip.disabled=false}},'primary group-dismiss');result.append(equip)}
   }else if(q.success&&!eligible)result.append(el('p','group-note','다음 도전부터 보상을 받을 수 있어요.'));
   result.append(button(teacher?'마을 운영으로 돌아가기':'돌아가기',dismiss,'group-dismiss '+(q.success&&eligible&&!teacher?'':'primary')));
   panel.append(result);
  }
  overlay.append(panel);document.body.append(overlay);syncInert();update();
 }
 function update(){
  const q=current();if(!overlay||q?.status!=='open'||!refs.clock)return;
  const left=groupRemaining(q);refs.clock.textContent=String(Math.ceil(left/1000)).padStart(2,'0');refs.clock.classList.toggle('urgent',left<=5000);refs.timebar.style.width=(left/30000*100)+'%';
  if(teacher){const c=groupCounts(votes);for(const a of ['O','X']){const amount=a==='O'?c.o:c.x,percent=c.participated?Math.round(amount/c.participated*100):0;refs.fills[a].style.height=percent+'%';refs.labels[a].textContent=percent+'% · '+amount+'표'}refs.note.textContent=left?c.participated+' / '+q.eligible+'명 참여': '시간 종료 · 최종 결과 집계 중…'}
  else if(!left){for(const b of Object.values(refs.buttons))b.disabled=true;refs.note.textContent='시간 종료 · 결과를 기다려 주세요.'}
 }
 async function settle(q,force=false){
  if(!teacher||closing||(!force&&Date.now()<nextAttempt))return;
  if(q.status==='open'&&groupRemaining(q)>0)return;
  closing=true;nextAttempt=Date.now()+3000;const c=getCode();
  try{await backend.finishGroupQuiz(c,q.id)}catch(e){console.warn('단체 퀴즈 집계 재시도',e);if(refs.note)refs.note.textContent='결과 저장을 다시 시도하고 있어요.';if(q.status==='paying')error(e)}
  finally{closing=false}
 }
 function sync(){
  const m=getMeta(),q=m?.groupQuiz;
  if(!q||m.phase!=='play'||(!teacher&&!getRoom())){if(overlay)removePanel();if(roundId){stopWatch();stopWatch=()=>{};roundId='';rootId=''}return}
  if(q.id!==roundId||rootId!==getCode()){if(picker)removePicker();subscribe(q)}
  if(q.status!=='open'){stopWatch();stopWatch=()=>{}}
  if(q.status==='result'&&dismissedHere(q.id)){if(overlay)removePanel();return}
  const next=[q.id,q.status,myChoice,choiceLoaded,pending,teacher||groupEligible(q,getRoom())].join('|');
  if(signature!==next||!overlay){paint(q);signature=next}
  else update();
  if(teacher&&groupBusy(q))settle(q);
 }
 function openPicker(){
  if(!teacher||groupBusy(current())||getMeta()?.phase!=='play'||picker)return;
  picker=el('div','group-overlay group-teacher');picker.setAttribute('role','dialog');picker.setAttribute('aria-modal','true');picker.setAttribute('aria-label','단체 퀴즈 준비');
  const panel=el('section','group-panel group-picker'),question=el('select','group-select'),prize=el('select','group-select');
  question.setAttribute('aria-label','단체 퀴즈 문제');prize.setAttribute('aria-label','한정 오라 보상');
  for(const q of GROUP_QUESTIONS){const opt=el('option','',q.text);opt.value=q.id;question.append(opt)}
  for(const i of GROUP_EFFECTS){const opt=el('option','',i.name);opt.value=i.id;prize.append(opt)}
  function randomize(){const qs=GROUP_QUESTIONS.filter(x=>x.id!==current()?.questionId);question.value=qs[Math.floor(Math.random()*qs.length)].id;prize.value=GROUP_EFFECTS[Math.floor(Math.random()*GROUP_EFFECTS.length)].id}
  randomize();
  panel.append(el('h2','group-result-title','단체 퀴즈 준비'),el('p','group-note','문제 선택 · 30초 · 500P + 한정 오라'),question,prize);
  const start=button('모든 주민에게 시작!',async()=>{if(start.disabled)return;start.disabled=true;try{await backend.startGroupQuiz(getCode(),question.value,prize.value);removePicker();sync()}catch(e){error(e);start.disabled=false}},'primary group-dismiss');
  panel.append(button('랜덤 선택',randomize),start,button('취소',removePicker,'group-dismiss'));picker.append(panel);document.body.append(picker);syncInert()
 }
 return {sync,reset,openPicker};
}
